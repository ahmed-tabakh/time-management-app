from datetime import date, timedelta
from unittest.mock import patch

from django.contrib.auth.models import User
from django.core.cache import cache
from django.db.models import Sum
from django.test import override_settings
from django.urls import reverse
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import PomodoroSession, ScheduledTask, Task

PASSWORD = "Str0ngPassw0rd!23"


class BaseApiTestCase(APITestCase):
    """Shared helpers and per-test throttle reset."""

    def setUp(self):
        super().setUp()
        # Throttle counters live in the cache and would otherwise leak between tests.
        cache.clear()

    def create_user(self, username="alice", email=None, password=PASSWORD):
        return User.objects.create_user(
            username=username,
            email=email or f"{username}@example.com",
            password=password,
        )

    def create_task(self, user, title="A task", **overrides):
        defaults = {
            "description": "",
            "frequency": "ONE_TIME",
            "repetitions": 1,
            "priority": "MEDIUM",
            "eisenhower_quadrant": "UNCLASSIFIED",
        }
        defaults.update(overrides)
        return Task.objects.create(user=user, title=title, **defaults)

    def create_scheduled(
        self,
        user,
        task,
        scheduled_date=None,
        instance_number=None,
        is_completed=False,
    ):
        return ScheduledTask.objects.create(
            user=user,
            task=task,
            scheduled_date=scheduled_date or date.today(),
            instance_number=instance_number,
            is_completed=is_completed,
        )


class AuthFlowTests(BaseApiTestCase):
    def test_register_creates_user(self):
        payload = {
            "username": "newuser",
            "email": "newuser@example.com",
            "password": PASSWORD,
            "password2": PASSWORD,
            "first_name": "New",
            "last_name": "User",
        }
        response = self.client.post(reverse("register"), payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(username="newuser")
        self.assertEqual(user.email, "newuser@example.com")
        self.assertTrue(user.check_password(PASSWORD))
        self.assertNotIn("password", response.data)

    def test_register_rejects_duplicate_email(self):
        self.create_user(email="taken@example.com")
        payload = {
            "username": "other",
            "email": "taken@example.com",
            "password": PASSWORD,
            "password2": PASSWORD,
        }
        response = self.client.post(reverse("register"), payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def test_login_returns_token_pair(self):
        user = self.create_user()
        response = self.client.post(
            reverse("token_obtain_pair"),
            {"username": user.username, "password": PASSWORD},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_login_with_wrong_password_is_rejected(self):
        user = self.create_user()
        response = self.client.post(
            reverse("token_obtain_pair"),
            {"username": user.username, "password": "wrong-password"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_refresh_rotates_and_blacklists_old_token(self):
        user = self.create_user()
        login = self.client.post(
            reverse("token_obtain_pair"),
            {"username": user.username, "password": PASSWORD},
            format="json",
        )
        old_refresh = login.data["refresh"]

        first_refresh = self.client.post(
            reverse("token_refresh"), {"refresh": old_refresh}, format="json"
        )
        self.assertEqual(first_refresh.status_code, status.HTTP_200_OK)
        self.assertIn("access", first_refresh.data)
        self.assertIn("refresh", first_refresh.data)
        self.assertNotEqual(first_refresh.data["refresh"], old_refresh)

        # The rotated (old) token must no longer work.
        reused = self.client.post(
            reverse("token_refresh"), {"refresh": old_refresh}, format="json"
        )
        self.assertEqual(reused.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_profile_requires_authentication(self):
        response = self.client.get(reverse("user_profile"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


@override_settings(GOOGLE_CLIENT_ID="test-google-client-id")
class GoogleAuthTests(BaseApiTestCase):
    def setUp(self):
        super().setUp()
        self.url = reverse("google-auth")

    def _token_info(self, **overrides):
        info = {
            "email": "google-user@example.com",
            "email_verified": True,
            "given_name": "Google",
            "family_name": "User",
        }
        info.update(overrides)
        return info

    @patch("api.views.id_token.verify_oauth2_token")
    def test_creates_user_and_returns_usable_tokens(self, verify):
        verify.return_value = self._token_info()

        response = self.client.post(self.url, {"credential": "fake-token"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        user = User.objects.get(email="google-user@example.com")
        self.assertEqual(user.first_name, "Google")
        self.assertFalse(user.has_usable_password())

        profile = self.client.get(
            reverse("user_profile"),
            HTTP_AUTHORIZATION=f"Bearer {response.data['access']}",
        )
        self.assertEqual(profile.status_code, status.HTTP_200_OK)
        self.assertEqual(profile.data["username"], user.username)

    @patch("api.views.id_token.verify_oauth2_token")
    def test_existing_email_lookup_is_case_insensitive(self, verify):
        existing = self.create_user(
            username="existing", email="Existing@Example.com"
        )
        verify.return_value = self._token_info(email="existing@example.com")

        response = self.client.post(self.url, {"credential": "fake-token"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user"]["id"], existing.id)
        self.assertEqual(
            User.objects.filter(email__iexact="existing@example.com").count(), 1
        )

    @patch("api.views.id_token.verify_oauth2_token")
    def test_username_collision_gets_suffix(self, verify):
        self.create_user(username="google", email="someone-else@example.com")
        verify.return_value = self._token_info(email="google@gmail.com")

        response = self.client.post(self.url, {"credential": "fake-token"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["user"]["username"], "google1")

    @patch("api.views.id_token.verify_oauth2_token")
    def test_unverified_email_is_rejected(self, verify):
        verify.return_value = self._token_info(email_verified=False)

        response = self.client.post(self.url, {"credential": "fake-token"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("error", response.data)
        self.assertFalse(
            User.objects.filter(email="google-user@example.com").exists()
        )

    def test_missing_credential_is_rejected(self):
        response = self.client.post(self.url, {}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    @patch("api.views.id_token.verify_oauth2_token")
    def test_invalid_token_is_rejected(self, verify):
        verify.side_effect = ValueError("bad token")

        response = self.client.post(self.url, {"credential": "bad"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("error", response.data)

    @override_settings(GOOGLE_CLIENT_ID="")
    def test_returns_501_when_client_id_not_configured(self):
        response = self.client.post(self.url, {"credential": "fake-token"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_501_NOT_IMPLEMENTED)


class TaskCrudTests(BaseApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = self.create_user()
        self.other = self.create_user(username="bob", email="bob@example.com")
        self.client.force_authenticate(user=self.user)

    def test_create_task_assigns_owner(self):
        response = self.client.post(
            reverse("task-list-create"),
            {
                "title": "Write tests",
                "description": "Cover the API",
                "frequency": "ONE_TIME",
                "priority": "HIGH",
                "eisenhower_quadrant": "DO_FIRST",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        task = Task.objects.get(id=response.data["id"])
        self.assertEqual(task.user, self.user)
        self.assertEqual(response.data["user"], self.user.username)

    def test_list_only_returns_own_tasks(self):
        mine = self.create_task(self.user, title="Mine")
        self.create_task(self.other, title="Theirs")

        response = self.client.get(reverse("task-list-create"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["id"] for item in response.data], [mine.id])

    def test_update_and_delete_own_task(self):
        task = self.create_task(self.user)
        detail_url = reverse("task-detail", args=[task.id])

        updated = self.client.patch(detail_url, {"title": "Renamed"}, format="json")
        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        task.refresh_from_db()
        self.assertEqual(task.title, "Renamed")

        deleted = self.client.delete(detail_url)
        self.assertEqual(deleted.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Task.objects.filter(id=task.id).exists())

    def test_cannot_access_another_users_task(self):
        other_task = self.create_task(self.other, title="Private")
        detail_url = reverse("task-detail", args=[other_task.id])

        self.assertEqual(
            self.client.get(detail_url).status_code, status.HTTP_404_NOT_FOUND
        )
        self.assertEqual(
            self.client.patch(
                detail_url, {"title": "Hijacked"}, format="json"
            ).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.delete(detail_url).status_code, status.HTTP_404_NOT_FOUND
        )
        other_task.refresh_from_db()
        self.assertEqual(other_task.title, "Private")


class ScheduledTaskIdorTests(BaseApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = self.create_user()
        self.other = self.create_user(username="bob", email="bob@example.com")
        self.task = self.create_task(self.user)
        self.second_task = self.create_task(self.user, title="Second")
        self.other_task = self.create_task(self.other, title="Bob task")
        self.scheduled = self.create_scheduled(self.user, self.task, instance_number=1)
        self.other_scheduled = self.create_scheduled(
            self.other, self.other_task, instance_number=1
        )
        self.client.force_authenticate(user=self.user)

    def test_cannot_schedule_another_users_task(self):
        response = self.client.post(
            reverse("scheduled-task-list-create"),
            {
                "task": self.other_task.id,
                "scheduled_date": date.today().isoformat(),
                "instance_number": 1,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(
            ScheduledTask.objects.filter(
                user=self.user, task=self.other_task
            ).exists()
        )

    def test_cannot_read_update_or_delete_another_users_instance(self):
        detail_url = reverse("scheduled-task-detail", args=[self.other_scheduled.id])

        self.assertEqual(
            self.client.get(detail_url).status_code, status.HTTP_404_NOT_FOUND
        )
        self.assertEqual(
            self.client.patch(
                detail_url, {"is_completed": True}, format="json"
            ).status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertEqual(
            self.client.delete(detail_url).status_code, status.HTTP_404_NOT_FOUND
        )
        self.other_scheduled.refresh_from_db()
        self.assertFalse(self.other_scheduled.is_completed)

    def test_patch_completion_and_date(self):
        detail_url = reverse("scheduled-task-detail", args=[self.scheduled.id])

        completed = self.client.patch(
            detail_url, {"is_completed": True}, format="json"
        )
        self.assertEqual(completed.status_code, status.HTTP_200_OK)
        self.scheduled.refresh_from_db()
        self.assertTrue(self.scheduled.is_completed)

        new_date = date.today() + timedelta(days=2)
        moved = self.client.patch(
            detail_url, {"scheduled_date": new_date.isoformat()}, format="json"
        )
        self.assertEqual(moved.status_code, status.HTTP_200_OK)
        self.scheduled.refresh_from_db()
        self.assertEqual(self.scheduled.scheduled_date, new_date)

    def test_full_put_with_unchanged_task_succeeds(self):
        """The calendar sends the full object back on drag-and-drop."""
        detail_url = reverse("scheduled-task-detail", args=[self.scheduled.id])
        new_date = date.today() + timedelta(days=3)

        response = self.client.put(
            detail_url,
            {
                "task": self.task.id,
                "scheduled_date": new_date.isoformat(),
                "instance_number": self.scheduled.instance_number,
                "is_completed": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.scheduled.refresh_from_db()
        self.assertEqual(self.scheduled.scheduled_date, new_date)
        self.assertTrue(self.scheduled.is_completed)

    def test_cannot_swap_task(self):
        detail_url = reverse("scheduled-task-detail", args=[self.scheduled.id])

        response = self.client.patch(
            detail_url, {"task": self.second_task.id}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.scheduled.refresh_from_db()
        self.assertEqual(self.scheduled.task, self.task)

    def test_cannot_use_another_users_task_in_update(self):
        detail_url = reverse("scheduled-task-detail", args=[self.scheduled.id])

        response = self.client.patch(
            detail_url, {"task": self.other_task.id}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cannot_change_instance_number(self):
        detail_url = reverse("scheduled-task-detail", args=[self.scheduled.id])

        response = self.client.patch(
            detail_url, {"instance_number": 99}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class PomodoroTests(BaseApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = self.create_user()
        self.other = self.create_user(username="bob", email="bob@example.com")
        self.task = self.create_task(self.user)
        self.other_task = self.create_task(self.other, title="Bob task")
        self.scheduled = self.create_scheduled(self.user, self.task, instance_number=1)
        self.other_scheduled = self.create_scheduled(
            self.other, self.other_task, instance_number=1
        )
        self.client.force_authenticate(user=self.user)

    def test_create_general_session(self):
        response = self.client.post(
            reverse("pomodoro-list-create"), {"duration_minutes": 25}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        session = PomodoroSession.objects.get(id=response.data["id"])
        self.assertEqual(session.user, self.user)

    def test_create_session_linked_to_own_task_and_schedule(self):
        response = self.client.post(
            reverse("pomodoro-list-create"),
            {
                "duration_minutes": 50,
                "task": self.task.id,
                "scheduled_task": self.scheduled.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        session = PomodoroSession.objects.get(id=response.data["id"])
        self.assertEqual(session.task, self.task)
        self.assertEqual(session.scheduled_task, self.scheduled)

    def test_cannot_link_another_users_task(self):
        response = self.client.post(
            reverse("pomodoro-list-create"),
            {"duration_minutes": 25, "task": self.other_task.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cannot_link_another_users_scheduled_task(self):
        response = self.client.post(
            reverse("pomodoro-list-create"),
            {"duration_minutes": 25, "scheduled_task": self.other_scheduled.id},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(
            PomodoroSession.objects.filter(
                scheduled_task=self.other_scheduled
            ).exists()
        )

    def test_duration_bounds(self):
        url = reverse("pomodoro-list-create")
        for duration in (0, 481):
            response = self.client.post(
                url, {"duration_minutes": duration}, format="json"
            )
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        accepted = self.client.post(
            url, {"duration_minutes": 480}, format="json"
        )
        self.assertEqual(accepted.status_code, status.HTTP_201_CREATED)

    def test_list_only_returns_own_sessions(self):
        mine = PomodoroSession.objects.create(user=self.user, duration_minutes=25)
        PomodoroSession.objects.create(user=self.other, duration_minutes=50)

        response = self.client.get(reverse("pomodoro-list-create"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["id"] for item in response.data], [mine.id])


class ScheduleSaveTests(BaseApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = self.create_user()
        self.other = self.create_user(username="bob", email="bob@example.com")
        self.task_a = self.create_task(self.user, title="One-time")
        self.task_b = self.create_task(self.user, title="Recurring")
        self.other_task = self.create_task(self.other, title="Bob task")
        self.client.force_authenticate(user=self.user)

    def _save(self, schedule_data):
        return self.client.post(
            reverse("schedule-save"),
            {"schedule_data": schedule_data},
            format="json",
        )

    def test_save_preserves_completed_history_and_replaces_pending(self):
        target = date.today()
        completed = self.create_scheduled(
            self.user, self.task_a, target, instance_number=None, is_completed=True
        )
        pending = self.create_scheduled(
            self.user, self.task_b, target, instance_number=1, is_completed=False
        )
        out_of_range_completed = self.create_scheduled(
            self.user,
            self.task_a,
            target - timedelta(days=14),
            instance_number=None,
            is_completed=True,
        )
        out_of_range_pending = self.create_scheduled(
            self.user,
            self.task_b,
            target + timedelta(days=14),
            instance_number=1,
            is_completed=False,
        )

        response = self._save(
            {
                target.isoformat(): [
                    {"originalId": self.task_a.id, "instanceNumber": None},
                    {"originalId": self.task_b.id, "instanceNumber": 1},
                ]
            }
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        completed.refresh_from_db()
        self.assertTrue(completed.is_completed)
        self.assertEqual(
            ScheduledTask.objects.filter(
                user=self.user, task=self.task_a, scheduled_date=target
            ).count(),
            1,
        )

        recreated = ScheduledTask.objects.get(
            user=self.user,
            task=self.task_b,
            scheduled_date=target,
            instance_number=1,
        )
        self.assertFalse(recreated.is_completed)
        self.assertNotEqual(recreated.id, pending.id)
        self.assertEqual(
            ScheduledTask.objects.filter(
                user=self.user, task=self.task_b, scheduled_date=target, instance_number=1
            ).count(),
            1,
        )
        self.assertTrue(
            ScheduledTask.objects.filter(id=out_of_range_completed.id).exists()
        )
        self.assertTrue(
            ScheduledTask.objects.filter(id=out_of_range_pending.id).exists()
        )

    def test_resaving_does_not_reset_a_newly_completed_instance(self):
        target = date.today()
        instance = self.create_scheduled(
            self.user, self.task_b, target, instance_number=1, is_completed=True
        )

        response = self._save(
            {
                target.isoformat(): [
                    {"originalId": self.task_b.id, "instanceNumber": 1},
                ]
            }
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        instance.refresh_from_db()
        self.assertTrue(instance.is_completed)

    def test_duplicate_none_instance_number_is_deduplicated(self):
        target = date.today() + timedelta(days=1)
        task_c = self.create_task(self.user, title="Another one-time")

        response = self._save(
            {
                target.isoformat(): [
                    {"originalId": task_c.id, "instanceNumber": None},
                    {"originalId": task_c.id, "instanceNumber": None},
                ]
            }
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            ScheduledTask.objects.filter(
                user=self.user, task=task_c, scheduled_date=target
            ).count(),
            1,
        )

    def test_cannot_schedule_another_users_task(self):
        target = date.today()
        response = self._save(
            {
                target.isoformat(): [
                    {"originalId": self.other_task.id, "instanceNumber": None},
                ]
            }
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(
            ScheduledTask.objects.filter(
                user=self.user, task=self.other_task
            ).exists()
        )

    def test_invalid_date_is_rejected(self):
        response = self._save(
            {"not-a-date": [{"originalId": self.task_a.id, "instanceNumber": None}]}
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class AnalyticsTests(BaseApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = self.create_user()
        self.other = self.create_user(username="bob", email="bob@example.com")
        self.client.force_authenticate(user=self.user)
        self.today = date.today()
        self.week_start = self.today - timedelta(days=self.today.weekday())
        self.week_end = self.week_start + timedelta(days=6)

    def test_weekly_stats_streak_and_focus_minutes(self):
        task = self.create_task(self.user)

        # Completed today, yesterday, and two days ago -> streak of 3.
        for offset in range(3):
            self.create_scheduled(
                self.user,
                task,
                self.today - timedelta(days=offset),
                instance_number=offset + 1,
                is_completed=True,
            )
        # One pending task today.
        self.create_scheduled(
            self.user, task, self.today, instance_number=99, is_completed=False
        )
        # Completed task outside the current week.
        self.create_scheduled(
            self.user,
            task,
            self.week_start - timedelta(days=1),
            instance_number=100,
            is_completed=True,
        )
        # Another user's completed task must not be counted.
        other_task = self.create_task(self.other, title="Other")
        self.create_scheduled(
            self.other, other_task, self.today, instance_number=1, is_completed=True
        )

        now = timezone.now()
        PomodoroSession.objects.create(
            user=self.user, duration_minutes=25, start_time=now
        )
        PomodoroSession.objects.create(
            user=self.user, duration_minutes=50, start_time=now
        )
        PomodoroSession.objects.create(
            user=self.user,
            duration_minutes=60,
            start_time=now - timedelta(days=10),
        )
        PomodoroSession.objects.create(
            user=self.other, duration_minutes=90, start_time=now
        )

        response = self.client.get(reverse("analytics"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.data

        weekly = ScheduledTask.objects.filter(
            user=self.user,
            scheduled_date__gte=self.week_start,
            scheduled_date__lte=self.week_end,
        )
        completed_weekly = weekly.filter(is_completed=True).count()
        pending_weekly = weekly.filter(is_completed=False).count()
        total = completed_weekly + pending_weekly

        self.assertEqual(data["completed_tasks_weekly"], completed_weekly)
        self.assertEqual(data["pending_tasks_weekly"], pending_weekly)
        expected_rate = round(completed_weekly / total * 100, 1) if total else 0
        self.assertEqual(data["completion_rate_weekly"], expected_rate)
        self.assertEqual(data["todays_remaining_tasks"], 1)
        self.assertEqual(data["completion_streak_days"], 3)

        today_focus = PomodoroSession.objects.filter(
            user=self.user, start_time__date=self.today
        ).aggregate(total=Sum("duration_minutes"))["total"]
        weekly_focus = PomodoroSession.objects.filter(
            user=self.user,
            start_time__date__range=(self.week_start, self.week_end),
        ).aggregate(total=Sum("duration_minutes"))["total"]

        self.assertEqual(data["focus_minutes_today"], today_focus)
        self.assertEqual(data["focus_minutes_weekly"], weekly_focus)
        self.assertEqual(data["focus_minutes_today"], 75)

    def test_analytics_requires_authentication(self):
        self.client.force_authenticate(user=None)
        response = self.client.get(reverse("analytics"))
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
