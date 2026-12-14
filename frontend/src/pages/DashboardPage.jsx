// src/pages/DashboardPage.jsx
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import TaskListView from "../components/dashboard/TaskListView";
import TaskCalendarView from "../components/dashboard/TaskCalendarView";
import TaskModal from "../components/dashboard/TaskModal";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "../lib/api";
import { useToast } from "@/components/ui/use-toast";
import { useLanguage } from "../context/LanguageContext";
import { Flame, ListTodo, Plus, Timer, TrendingUp } from "lucide-react";
import { format } from "date-fns";

const getErrorMessage = (err, fallback) => {
  const data = err.response?.data;
  if (!data) return err.message || fallback;
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.join(", ");
  if (typeof data.detail === "string") return data.detail;
  if (typeof data === "object") {
    const messages = Object.values(data).flat().join("; ");
    if (messages) return messages;
  }
  return fallback;
};

function DashboardPage() {
  const [tasks, setTasks] = useState([]);
  const [scheduledTasks, setScheduledTasks] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isQuickAdding, setIsQuickAdding] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [view, setView] = useState("list");
  const { toast } = useToast();
  const { t, dateLocale } = useLanguage();

  const formatLongDate = (date) =>
    new Intl.DateTimeFormat(dateLocale, {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(date);
  const formatShortDate = (date) =>
    new Intl.DateTimeFormat(dateLocale, { month: "short", day: "numeric" }).format(date);
  const headerDate = new Intl.DateTimeFormat(dateLocale, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date());

  const fetchTasks = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [tasksResponse, scheduledTasksResponse, analyticsResponse] = await Promise.all([
        api.get("/tasks/"),
        api.get("/scheduled-tasks/"),
        // Analytics failure should never block the rest of the dashboard.
        api.get("/analytics/").catch(() => ({ data: null })),
      ]);
      setTasks(tasksResponse.data || []);
      setScheduledTasks(scheduledTasksResponse.data || []);
      setAnalytics(analyticsResponse.data || null);
    } catch (err) {
      console.error("Failed to fetch dashboard data:", err);
      const errorMessage = getErrorMessage(err, t("toast.loadFailed"));
      setError(errorMessage);
      toast({ variant: "destructive", title: t("toast.error"), description: errorMessage });
    } finally {
      setIsLoading(false);
      setIsInitialLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleOpenModal = (task = null) => {
    if (task && task.task && typeof task.task === "object") {
      setEditingTask(task.task);
    } else if (task && task.id) {
      setEditingTask(task);
    } else {
      setEditingTask(null);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingTask(null);
  };

  const handleSaveTask = async (taskDataFromModal) => {
    setIsLoading(true);
    // Separate the schedule_on_date from the actual task data sent to /tasks/.
    const { schedule_on_date, ...actualTaskData } = taskDataFromModal;

    const isEditing = !!editingTask;
    const url = isEditing ? `/tasks/${editingTask.id}/` : "/tasks/";
    const method = isEditing ? "put" : "post";

    try {
      const taskResponse = await api[method](url, actualTaskData);
      const savedTask = taskResponse.data;
      toast({
        title: t(isEditing ? "toast.taskUpdated" : "toast.taskCreated"),
        description: t("toast.taskSaved", { title: savedTask.title }),
      });

      if (schedule_on_date && savedTask && savedTask.id) {
        try {
          await api.post("/scheduled-tasks/", {
            task: savedTask.id,
            scheduled_date: schedule_on_date,
          });
          toast({
            title: t("toast.taskScheduled"),
            description: t("toast.taskScheduledFor", {
              title: savedTask.title,
              date: formatLongDate(new Date(`${schedule_on_date}T00:00:00`)),
            }),
          });
        } catch (scheduleErr) {
          console.error("Failed to schedule task:", scheduleErr.response?.data || scheduleErr.message);
          toast({
            variant: "destructive",
            title: t("toast.schedulingError"),
            description: t("toast.scheduleFailed", {
              title: savedTask.title,
              error: getErrorMessage(scheduleErr, t("toast.unknownError")),
            }),
          });
        }
      }

      await fetchTasks();
      handleCloseModal();
    } catch (err) {
      console.error(`Failed to ${isEditing ? "update" : "create"} task:`, err.response?.data || err.message);
      toast({
        variant: "destructive",
        title: t("toast.errorSavingTask"),
        description: t("toast.saveTaskFailed", {
          error: getErrorMessage(err, t("toast.unknownErrorFull")),
        }),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAdd = async (title) => {
    setIsQuickAdding(true);
    try {
      const taskResponse = await api.post("/tasks/", { title });
      const savedTask = taskResponse.data;

      try {
        await api.post("/scheduled-tasks/", {
          task: savedTask.id,
          scheduled_date: format(new Date(), "yyyy-MM-dd"),
        });
        toast({
          title: t("toast.taskAdded"),
          description: t("toast.taskAddedForToday", { title: savedTask.title }),
        });
      } catch (scheduleErr) {
        toast({
          variant: "destructive",
          title: t("toast.schedulingError"),
          description: t("toast.taskCreatedNotScheduled", { title: savedTask.title }),
        });
      }

      await fetchTasks();
      return true;
    } catch (err) {
      console.error("Failed to quick add task:", err.response?.data || err.message);
      toast({
        variant: "destructive",
        title: t("toast.couldNotAddTask"),
        description: getErrorMessage(err, t("toast.tryAgain")),
      });
      return false;
    } finally {
      setIsQuickAdding(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    setIsLoading(true);
    try {
      await api.delete(`/tasks/${taskId}/`);
      toast({ title: t("toast.taskDeleted"), description: t("toast.taskRemoved") });
      await fetchTasks();
    } catch (err) {
      console.error("Failed to delete task:", err);
      toast({ variant: "destructive", title: t("toast.error"), description: t("toast.deleteFailed") });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateScheduledTaskPartial = async (scheduledTaskId, updateData) => {
    setIsLoading(true);
    try {
      const response = await api.patch(`/scheduled-tasks/${scheduledTaskId}/`, updateData);

      setScheduledTasks((prevScheduledTasks) =>
        prevScheduledTasks.map((st) => (st.id === scheduledTaskId ? response.data : st))
      );

      toast({
        title: t(updateData.scheduled_date ? "toast.taskRescheduled" : "toast.taskUpdated"),
        description: updateData.scheduled_date
          ? t("toast.taskMovedTo", {
              date: formatShortDate(new Date(`${updateData.scheduled_date}T00:00:00`)),
            })
          : t("toast.taskStatusUpdated"),
      });

      await fetchTasks();
    } catch (err) {
      console.error("Failed to update scheduled task:", err.response?.data || err.message);
      toast({
        variant: "destructive",
        title: t("toast.updateError"),
        description: getErrorMessage(err, t("toast.updateFailed")),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRescheduleOverdue = async (instances, targetDate) => {
    if (!instances?.length) return;
    setIsLoading(true);
    try {
      await Promise.all(
        instances.map((instance) =>
          api.patch(`/scheduled-tasks/${instance.id}/`, { scheduled_date: targetDate })
        )
      );
      toast({
        title: t("toast.overdueRescheduled"),
        description: t("toast.movedTasks", {
          count: instances.length,
          date: formatShortDate(new Date(`${targetDate}T00:00:00`)),
        }),
      });
      await fetchTasks();
    } catch (err) {
      console.error("Failed to reschedule overdue tasks:", err.response?.data || err.message);
      toast({
        variant: "destructive",
        title: t("toast.rescheduleError"),
        description: getErrorMessage(err, t("toast.rescheduleFailed")),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateTaskPartial = async (taskId, updateData) => {
    try {
      const response = await api.patch(`/tasks/${taskId}/`, updateData);
      setTasks((prevTasks) =>
        prevTasks.map((task) => (task.id === taskId ? response.data : task))
      );
      await fetchTasks();
    } catch (err) {
      console.error("Failed to update task partial:", err.response?.data || err.message);
      toast({
        variant: "destructive",
        title: t("toast.error"),
        description: getErrorMessage(err, t("toast.updateFailed")),
      });
    }
  };

  const stats = [
    {
      key: "remaining",
      icon: ListTodo,
      className: "text-sky-500",
      value: t("dashboard.leftToday", { count: analytics?.todays_remaining_tasks ?? 0 }),
    },
    {
      key: "rate",
      icon: TrendingUp,
      className: "text-emerald-500",
      value: t("dashboard.weekly", { count: analytics?.completion_rate_weekly ?? 0 }),
    },
    {
      key: "streak",
      icon: Flame,
      className: "text-orange-500",
      value: t("dashboard.streak", { count: analytics?.completion_streak_days ?? 0 }),
    },
    {
      key: "focus",
      icon: Timer,
      className: "text-violet-500",
      value: t("dashboard.focusTime", { count: analytics?.focus_minutes_today ?? 0 }),
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{t("dashboard.todayTasks")}</h1>
            <span className="rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              {headerDate}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {isInitialLoading ? (
              [0, 1, 2, 3].map((index) => (
                <Skeleton key={index} className="h-3 w-20" />
              ))
            ) : (
              stats.map((stat, index) => {
                const Icon = stat.icon;
                return (
                  <React.Fragment key={stat.key}>
                    {index > 0 && (
                      <span className="text-muted-foreground/40" aria-hidden="true">
                        •
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Icon className={`h-3.5 w-3.5 ${stat.className}`} />
                      {stat.value}
                    </span>
                  </React.Fragment>
                );
              })
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-border bg-secondary/60 p-0.5">
            {[
              { value: "list", label: t("dashboard.list") },
              { value: "calendar", label: t("dashboard.calendar") },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setView(option.value)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  view === option.value
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <Button
            type="button"
            onClick={() => handleOpenModal()}
            className="h-8 gap-1.5 rounded-full bg-foreground px-4 text-xs font-semibold text-background hover:bg-foreground/90 dark:bg-[#efe6cf] dark:text-[#0c1322] dark:hover:bg-[#f6efe0]"
          >
            <Plus className="h-3.5 w-3.5" />
            {t("dashboard.newTask")}
          </Button>
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {view === "list" ? (
        <TaskListView
          tasks={tasks}
          scheduledTasks={scheduledTasks}
          isLoading={isInitialLoading}
          onEditTask={handleOpenModal}
          onDeleteTask={handleDeleteTask}
          onUpdateTask={handleUpdateTaskPartial}
          onCreateTask={() => handleOpenModal()}
          onRescheduleOverdue={handleRescheduleOverdue}
          onQuickAdd={handleQuickAdd}
          isQuickAdding={isQuickAdding}
        />
      ) : (
        <TaskCalendarView
          scheduledTasks={scheduledTasks}
          onEditTask={handleOpenModal}
          onUpdateScheduledTask={handleUpdateScheduledTaskPartial}
        />
      )}

      {isModalOpen && (
        <TaskModal
          isOpen={isModalOpen}
          onClose={handleCloseModal}
          onSave={handleSaveTask}
          task={editingTask}
          isLoading={isLoading}
        />
      )}
    </div>
  );
}

export default DashboardPage;
