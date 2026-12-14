from django.shortcuts import render
from django.contrib.auth.models import User
from django.conf import settings
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.exceptions import ValidationError
from .models import Task, PomodoroSession, ScheduledTask
from .serializers import (
    UserSerializer,
    RegisterSerializer,
    TaskSerializer,
    PomodoroSessionSerializer,
    ScheduledTaskSerializer,
    ScheduleSaveSerializer
)
from django.db import transaction
from django.db.models import Sum
from datetime import date, timedelta
import logging

# Google OAuth imports
try:
    from google.oauth2 import id_token
    from google.auth.transport import requests as google_requests
    GOOGLE_AUTH_AVAILABLE = True
except ImportError:
    GOOGLE_AUTH_AVAILABLE = False

logger = logging.getLogger(__name__)

# Custom throttle for auth endpoints
class AuthRateThrottle(AnonRateThrottle):
    scope = 'auth'

# Throttled JWT views
class ThrottledTokenObtainPairView(TokenObtainPairView):
    throttle_classes = [AuthRateThrottle]

class ThrottledTokenRefreshView(TokenRefreshView):
    throttle_classes = [AuthRateThrottle]

# Custom permission to only allow owners of an object to edit it.
class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        # Write permissions are only allowed to the owner.
        # Check if the object has a user attribute
        if hasattr(obj, "user"):
            return obj.user == request.user
        # Check if the object *is* the user (for UserProfileView)
        elif isinstance(obj, User):
             return obj == request.user
        return False

# User Registration View
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny,)
    serializer_class = RegisterSerializer
    throttle_classes = [AuthRateThrottle]

# Google OAuth Sign-In View
class GoogleAuthView(generics.GenericAPIView):
    permission_classes = (AllowAny,)
    throttle_classes = [AuthRateThrottle]

    def post(self, request, *args, **kwargs):
        if not GOOGLE_AUTH_AVAILABLE:
            return Response(
                {"error": "Google authentication not configured on server."},
                status=status.HTTP_501_NOT_IMPLEMENTED
            )

        credential = request.data.get('credential')
        if not credential:
            return Response(
                {"error": "Missing Google ID token (credential)."},
                status=status.HTTP_400_BAD_REQUEST
            )

        google_client_id = getattr(settings, 'GOOGLE_CLIENT_ID', None)
        if not google_client_id:
            logger.error("GOOGLE_CLIENT_ID not configured in settings")
            return Response(
                {"error": "Google authentication not configured."},
                status=status.HTTP_501_NOT_IMPLEMENTED
            )

        try:
            # Verify the Google ID token
            idinfo = id_token.verify_oauth2_token(
                credential,
                google_requests.Request(),
                google_client_id
            )

            # Check if email is verified
            if not idinfo.get('email_verified'):
                return Response(
                    {"error": "Google account email not verified."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            email = idinfo['email'].lower()
            given_name = idinfo.get('given_name', '')
            family_name = idinfo.get('family_name', '')

            # Find or create user
            user = User.objects.filter(email__iexact=email).first()
            if not user:
                # Generate a unique username from email local part
                base_username = email.split('@')[0]
                username = base_username
                counter = 1
                while User.objects.filter(username=username).exists():
                    username = f"{base_username}{counter}"
                    counter += 1

                user = User.objects.create_user(
                    username=username,
                    email=email,
                    first_name=given_name,
                    last_name=family_name,
                )
                user.set_unusable_password()  # No password for OAuth users
                user.save()
            else:
                # Update names if they changed
                if given_name and user.first_name != given_name:
                    user.first_name = given_name
                if family_name and user.last_name != family_name:
                    user.last_name = family_name
                user.save()

            # Generate JWT tokens
            refresh = RefreshToken.for_user(user)
            return Response({
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': UserSerializer(user).data,
            }, status=status.HTTP_200_OK)

        except ValueError as e:
            logger.warning(f"Google token verification failed: {e}")
            return Response(
                {"error": "Invalid Google token."},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            logger.exception("Google authentication error")
            return Response(
                {"error": "Authentication failed."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class UserProfileView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user

# Task List and Create View
class TaskListCreateView(generics.ListCreateAPIView):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Task.objects.filter(user=self.request.user).order_by("-created_at")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

# Task Retrieve, Update, Delete View
class TaskDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly]

    def get_queryset(self):
        return Task.objects.filter(user=self.request.user)

# --- Schedule Saving View --- 
class ScheduleSaveView(generics.GenericAPIView):
    serializer_class = ScheduleSaveSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        schedule_data = serializer.validated_data["schedule_data"]
        user = request.user

        # Determine the date range from the submitted schedule data
        if schedule_data:
            date_strings = list(schedule_data.keys())
            min_date = min(date.fromisoformat(d) for d in date_strings)
            max_date = max(date.fromisoformat(d) for d in date_strings)
        else:
            min_date = max_date = None

        try:
            with transaction.atomic():
                # Delete only UNCOMPLETED scheduled tasks within the submitted date range
                # This preserves completed history (past or within range) and tasks outside the range
                if min_date and max_date:
                    ScheduledTask.objects.filter(
                        user=user,
                        scheduled_date__gte=min_date,
                        scheduled_date__lte=max_date,
                        is_completed=False
                    ).delete()

                for date_str, instances in schedule_data.items():
                    scheduled_date_obj = date.fromisoformat(date_str)
                    for instance_data in instances:
                        task_id = instance_data.get("originalId")
                        instance_number = instance_data.get("instanceNumber")  # Can be None for ONE_TIME

                        try:
                            task_obj = Task.objects.get(id=task_id, user=user)
                        except Task.DoesNotExist:
                            raise ValidationError(f"Task with ID {task_id} not found or not owned by user.")

                        # Use get_or_create so an already-completed instance is never reset
                        # (completed history must survive re-saving the schedule).
                        ScheduledTask.objects.get_or_create(
                            user=user,
                            task=task_obj,
                            scheduled_date=scheduled_date_obj,
                            instance_number=instance_number,
                            defaults={"is_completed": False}  # New instances start incomplete
                        )

        except ValidationError as ve:
             return Response({"error": ve.detail}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            logger.exception("Error saving schedule")
            return Response({"error": "An unexpected error occurred while saving the schedule."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        return Response({"message": "Schedule saved successfully."}, status=status.HTTP_201_CREATED)

# --- End Schedule Saving View --- 

# --- Scheduled Task Fetching Views --- 
class ScheduledTaskListCreateView(generics.ListCreateAPIView):
    serializer_class = ScheduledTaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        queryset = ScheduledTask.objects.filter(user=user).select_related("task") # Optimize query

        # Filtering by date range (for calendar/dashboard views)
        start_date_str = self.request.query_params.get("start_date")
        end_date_str = self.request.query_params.get("end_date")

        if start_date_str:
            try:
                start_date = date.fromisoformat(start_date_str)
                queryset = queryset.filter(scheduled_date__gte=start_date)
            except ValueError:
                pass # Ignore invalid date format
        
        if end_date_str:
            try:
                end_date = date.fromisoformat(end_date_str)
                queryset = queryset.filter(scheduled_date__lte=end_date)
            except ValueError:
                pass # Ignore invalid date format

        return queryset.order_by("scheduled_date")

    # Generally, creation should happen via ScheduleSaveView
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class ScheduledTaskDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ScheduledTaskSerializer
    permission_classes = [IsAuthenticated, IsOwnerOrReadOnly]

    def get_queryset(self):
        # Ensure users can only access their own scheduled tasks
        return ScheduledTask.objects.filter(user=self.request.user)

    # Allow updating is_completed, scheduled_date, and the unchanged task reference
    # (the calendar sends the full object back on drag-and-drop).
    def perform_update(self, serializer):
        allowed_fields = {"is_completed", "scheduled_date", "task", "instance_number"}
        if not set(serializer.validated_data.keys()).issubset(allowed_fields):
            raise ValidationError("Only the completion status and scheduled date can be updated.")

        instance = serializer.instance
        new_task = serializer.validated_data.get("task")
        if new_task is not None and new_task != instance.task:
            raise ValidationError("Task association cannot be changed.")

        if (
            "instance_number" in serializer.validated_data
            and serializer.validated_data["instance_number"] != instance.instance_number
        ):
            raise ValidationError("Instance number cannot be changed.")

        serializer.save()

# --- End Scheduled Task Fetching Views --- 

# Pomodoro Session List and Create View
class PomodoroSessionListCreateView(generics.ListCreateAPIView):
    serializer_class = PomodoroSessionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return PomodoroSession.objects.filter(user=self.request.user).order_by("-start_time")

    def perform_create(self, serializer):
        scheduled_task_id = self.request.data.get("scheduled_task")
        scheduled_task = None
        if scheduled_task_id:
            try:
                scheduled_task = ScheduledTask.objects.get(id=scheduled_task_id, user=self.request.user)
            except ScheduledTask.DoesNotExist:
                raise ValidationError("Scheduled task not found or not owned by user.")
        
        serializer.save(user=self.request.user, scheduled_task=scheduled_task)

# Analytics View - returns weekly task stats, completion streak, and Pomodoro focus minutes
class AnalyticsView(generics.GenericAPIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        user = request.user
        today = date.today()
        week_start = today - timedelta(days=today.weekday())  # Monday
        week_end = week_start + timedelta(days=6)  # Sunday

        # Weekly scheduled task stats
        weekly_scheduled = ScheduledTask.objects.filter(
            user=user,
            scheduled_date__gte=week_start,
            scheduled_date__lte=week_end
        )
        completed_weekly = weekly_scheduled.filter(is_completed=True).count()
        pending_weekly = weekly_scheduled.filter(is_completed=False).count()
        total_weekly = completed_weekly + pending_weekly
        completion_rate = round((completed_weekly / total_weekly * 100) if total_weekly > 0 else 0, 1)

        # Today's remaining tasks
        todays_remaining = ScheduledTask.objects.filter(
            user=user,
            scheduled_date=today,
            is_completed=False
        ).count()

        # Completion streak (consecutive days with at least one completed task).
        # One query, then walk backwards in Python.
        completed_dates = set(
            ScheduledTask.objects.filter(user=user, is_completed=True)
            .values_list("scheduled_date", flat=True)
        )
        streak = 0
        check_date = today
        while check_date in completed_dates:
            streak += 1
            check_date -= timedelta(days=1)

        # Pomodoro focus minutes (weekly)
        pomodoro_sessions = PomodoroSession.objects.filter(
            user=user,
            start_time__date__range=(week_start, week_end)
        )
        focus_minutes_weekly = pomodoro_sessions.aggregate(
            total=Sum('duration_minutes')
        )['total'] or 0

        # Today's focus minutes
        focus_minutes_today = PomodoroSession.objects.filter(
            user=user,
            start_time__date=today
        ).aggregate(total=Sum('duration_minutes'))['total'] or 0

        data = {
            "completed_tasks_weekly": completed_weekly,
            "pending_tasks_weekly": pending_weekly,
            "completion_rate_weekly": completion_rate,
            "todays_remaining_tasks": todays_remaining,
            "completion_streak_days": streak,
            "focus_minutes_weekly": focus_minutes_weekly,
            "focus_minutes_today": focus_minutes_today,
        }
        return Response(data, status=status.HTTP_200_OK)


