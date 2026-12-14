// src/components/dashboard/TaskListView.jsx
import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectSeparator,
} from "@/components/ui/select";
import {
  AlertTriangle,
  CalendarClock,
  Edit,
  Inbox,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { addDays, format, formatDistanceToNow, isBefore, isToday, parseISO } from "date-fns";
import { ar } from "date-fns/locale";
import { useLanguage } from "../../context/LanguageContext";

const PRIORITY_STYLES = {
  HIGH: {
    labelKey: "task.priorityHigh",
    dot: "bg-rose-500",
    pill: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
  MEDIUM: {
    labelKey: "task.priorityMedium",
    dot: "bg-amber-500",
    pill: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  },
  LOW: {
    labelKey: "task.priorityLow",
    dot: "bg-emerald-500",
    pill: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
};

const QUADRANT_STYLES = {
  DO_FIRST: { labelKey: "quadrant.doFirst", pill: "bg-rose-500/10 text-rose-700 dark:text-rose-300" },
  SCHEDULE: { labelKey: "quadrant.schedule", pill: "bg-sky-500/10 text-sky-700 dark:text-sky-300" },
  DELEGATE: { labelKey: "quadrant.delegate", pill: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  ELIMINATE: { labelKey: "quadrant.eliminate", pill: "bg-slate-500/10 text-slate-600 dark:text-slate-300" },
  UNCLASSIFIED: { labelKey: "quadrant.unclassified", pill: "bg-muted text-muted-foreground" },
};

const STATUS_CHIPS = [
  { key: "today", labelKey: "task.today" },
  { key: "overdue", labelKey: "task.overdue" },
  { key: "completed", labelKey: "task.completed" },
  { key: "all", labelKey: "task.all" },
];

function TaskListView({
  tasks,
  scheduledTasks = [],
  isLoading = false,
  onEditTask,
  onDeleteTask,
  onUpdateTask,
  onCreateTask,
  onRescheduleOverdue,
  onQuickAdd,
  isQuickAdding = false,
}) {
  const { t, isRTL, dateLocale } = useLanguage();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("today");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sort, setSort] = useState("created_at_desc");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [quickTitle, setQuickTitle] = useState("");

  const todayStr = format(new Date(), "yyyy-MM-dd");
  const tomorrowStr = format(addDays(new Date(), 1), "yyyy-MM-dd");

  const handleToggleComplete = (task) => {
    onUpdateTask(task.id, { is_completed: !task.is_completed });
  };

  const handleQuickAdd = async (event) => {
    event.preventDefault();
    const title = quickTitle.trim();
    if (!title || !onQuickAdd) return;
    const saved = await onQuickAdd(title);
    if (saved !== false) setQuickTitle("");
  };

  // Index scheduled instances by base task ID, split into overdue/today/upcoming.
  const scheduleInfo = useMemo(() => {
    const byTask = new Map();
    const now = new Date();

    scheduledTasks.forEach((st) => {
      const taskId = typeof st.task === "object" ? st.task?.id : st.task;
      if (!taskId || !st.scheduled_date) return;

      const entry = byTask.get(taskId) || { overdue: [], today: [], upcoming: [] };
      if (!st.is_completed) {
        try {
          const scheduledDate = parseISO(st.scheduled_date);
          if (isBefore(scheduledDate, now) && !isToday(scheduledDate)) {
            entry.overdue.push(st);
          } else if (isToday(scheduledDate)) {
            entry.today.push(st);
          } else {
            entry.upcoming.push(st);
          }
        } catch (error) {
          console.error("Error parsing scheduled_date:", st.scheduled_date, error);
        }
      }
      byTask.set(taskId, entry);
    });

    byTask.forEach((entry) => {
      entry.overdue.sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
      entry.upcoming.sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));
    });

    return byTask;
  }, [scheduledTasks]);

  const isDeadlineOverdue = (task) => {
    if (!task.deadline || task.is_completed) return false;
    try {
      return isBefore(parseISO(task.deadline), new Date());
    } catch {
      return false;
    }
  };

  const isTaskOverdue = (task) => {
    if (task.is_completed) return false;
    const info = scheduleInfo.get(task.id);
    return (info?.overdue.length || 0) > 0 || isDeadlineOverdue(task);
  };

  const processedTasks = useMemo(() => {
    let currentTasks = [...tasks];
    const query = search.trim().toLowerCase();

    if (query) {
      currentTasks = currentTasks.filter((task) =>
        (task.title || "").toLowerCase().includes(query)
      );
    }

    if (statusFilter === "completed") {
      currentTasks = currentTasks.filter((task) => task.is_completed);
    } else if (statusFilter === "today") {
      currentTasks = currentTasks.filter((task) => {
        const info = scheduleInfo.get(task.id);
        let deadlineToday = false;
        if (task.deadline) {
          try {
            deadlineToday = isToday(parseISO(task.deadline));
          } catch {
            deadlineToday = false;
          }
        }
        return (info?.today.length || 0) > 0 || deadlineToday;
      });
    } else if (statusFilter === "overdue") {
      currentTasks = currentTasks.filter(isTaskOverdue);
    }

    if (priorityFilter !== "all") {
      currentTasks = currentTasks.filter((task) => {
        if (["HIGH", "MEDIUM", "LOW"].includes(priorityFilter)) {
          return task.priority === priorityFilter;
        }
        if (
          ["DO_FIRST", "SCHEDULE", "DELEGATE", "ELIMINATE", "UNCLASSIFIED"].includes(
            priorityFilter
          )
        ) {
          return task.eisenhower_quadrant === priorityFilter;
        }
        return true;
      });
    }

    return currentTasks.sort((a, b) => {
      switch (sort) {
        case "deadline_asc":
          return (
            (a.deadline ? parseISO(a.deadline).getTime() : Infinity) -
            (b.deadline ? parseISO(b.deadline).getTime() : Infinity)
          );
        case "deadline_desc":
          return (
            (b.deadline ? parseISO(b.deadline).getTime() : -Infinity) -
            (a.deadline ? parseISO(a.deadline).getTime() : -Infinity)
          );
        case "priority_desc": {
          const priorityOrder = { HIGH: 3, MEDIUM: 2, LOW: 1 };
          return (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
        }
        case "priority_asc": {
          const priorityOrder = { HIGH: 3, MEDIUM: 2, LOW: 1 };
          return (priorityOrder[a.priority] || 0) - (priorityOrder[b.priority] || 0);
        }
        case "created_at_asc":
          return parseISO(a.created_at).getTime() - parseISO(b.created_at).getTime();
        case "created_at_desc":
        default:
          return parseISO(b.created_at).getTime() - parseISO(a.created_at).getTime();
      }
    });
  }, [tasks, search, statusFilter, priorityFilter, sort, scheduleInfo]);

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("today");
    setPriorityFilter("all");
  };

  const hasFilters =
    Boolean(search.trim()) || statusFilter !== "today" || priorityFilter !== "all";

  const renderScheduleMeta = (task) => {
    const info = scheduleInfo.get(task.id);

    if (info?.overdue.length) {
      return (
        <span className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300">
            <AlertTriangle className="h-3 w-3" />
            {t("task.overdue")}
          </span>
          <button
            type="button"
            onClick={() => onRescheduleOverdue(info.overdue, todayStr)}
            className="text-[11px] font-semibold text-primary hover:underline"
          >
            {t("task.moveToToday")}
          </button>
          <button
            type="button"
            onClick={() => onRescheduleOverdue(info.overdue, tomorrowStr)}
            className="text-[11px] font-semibold text-primary hover:underline"
          >
            {t("task.tomorrow")}
          </button>
        </span>
      );
    }

    if (info?.today.length) {
      return (
        <span className="inline-flex items-center gap-1">
          <CalendarClock className="h-3 w-3" />
          {t("task.today")}
        </span>
      );
    }

    if (info?.upcoming.length) {
      const next = info.upcoming[0];
      return (
        <span className="inline-flex items-center gap-1">
          <CalendarClock className="h-3 w-3" />
          {new Intl.DateTimeFormat(dateLocale, { month: "short", day: "numeric" }).format(
            parseISO(next.scheduled_date)
          )}
          {info.upcoming.length > 1 ? ` +${info.upcoming.length - 1}` : ""}
        </span>
      );
    }

    if (isDeadlineOverdue(task)) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:text-rose-300">
          <AlertTriangle className="h-3 w-3" />
          {t("task.overdue")}
        </span>
      );
    }

    return <span>{t("task.unscheduled")}</span>;
  };

  const emptyTitle =
    tasks.length === 0
      ? t("task.emptyNone")
      : statusFilter === "today" && !search.trim() && priorityFilter === "all"
      ? t("task.emptyToday")
      : t("task.emptyFiltered");

  const emptyHint =
    tasks.length === 0
      ? t("task.emptyNoneHint")
      : statusFilter === "today" && !search.trim() && priorityFilter === "all"
      ? t("task.emptyTodayHint")
      : t("task.emptyFilteredHint");

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card/95 shadow-sm backdrop-blur-[2px]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_CHIPS.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setStatusFilter(chip.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === chip.key
                  ? "bg-primary text-primary-foreground shadow-sm dark:border dark:border-[#efe6cf]/30 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf] dark:shadow-none dark:hover:bg-[#efe6cf]/20 dark:hover:text-[#efe6cf]"
                  : "bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {t(chip.labelKey)}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-44">
            <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("task.search")}
              className="h-9 ps-8 text-sm"
              aria-label={t("task.searchAria")}
            />
          </div>

          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="h-9 w-[140px] text-xs" aria-label={t("task.sort")}>
              <SelectValue placeholder={t("task.sort")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="created_at_desc">{t("task.sortCreatedDesc")}</SelectItem>
              <SelectItem value="created_at_asc">{t("task.sortCreatedAsc")}</SelectItem>
              <SelectItem value="deadline_asc">{t("task.sortDeadlineAsc")}</SelectItem>
              <SelectItem value="deadline_desc">{t("task.sortDeadlineDesc")}</SelectItem>
              <SelectItem value="priority_desc">{t("task.sortPriorityDesc")}</SelectItem>
              <SelectItem value="priority_asc">{t("task.sortPriorityAsc")}</SelectItem>
            </SelectContent>
          </Select>

          <Select value={priorityFilter} onValueChange={setPriorityFilter}>
            <SelectTrigger
              className="h-9 w-[150px] text-xs"
              aria-label={t("task.priorityFilter")}
            >
              <SelectValue placeholder={t("task.priorityFilter")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("task.allPriorities")}</SelectItem>
              <SelectSeparator />
              <SelectItem value="HIGH">{t("task.highPriority")}</SelectItem>
              <SelectItem value="MEDIUM">{t("task.mediumPriority")}</SelectItem>
              <SelectItem value="LOW">{t("task.lowPriority")}</SelectItem>
              <SelectSeparator />
              <SelectItem value="DO_FIRST">{t("quadrant.doFirstFull")}</SelectItem>
              <SelectItem value="SCHEDULE">{t("quadrant.scheduleFull")}</SelectItem>
              <SelectItem value="DELEGATE">{t("quadrant.delegateFull")}</SelectItem>
              <SelectItem value="ELIMINATE">{t("quadrant.eliminateFull")}</SelectItem>
              <SelectItem value="UNCLASSIFIED">{t("quadrant.unclassified")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Quick add */}
      <form
        onSubmit={handleQuickAdd}
        className="flex items-center gap-2 border-b border-border/70 bg-secondary/25 px-5 py-2.5"
      >
        <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          value={quickTitle}
          onChange={(event) => setQuickTitle(event.target.value)}
          placeholder={t("task.quickAddPlaceholder")}
          aria-label={t("task.quickAddPlaceholder")}
          disabled={isQuickAdding}
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!quickTitle.trim() || isQuickAdding}
          className="text-xs font-semibold text-primary transition-opacity disabled:opacity-40 dark:text-[#efe6cf] dark:hover:text-white"
        >
          {isQuickAdding ? t("task.adding") : t("task.add")}
        </button>
      </form>

      {/* Rows */}
      {isLoading ? (
        <div className="divide-y divide-border/60">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={`skeleton-${index}`} className="flex items-center gap-3 px-5 py-3.5">
              <Skeleton className="h-4 w-4 rounded" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-7 w-7 rounded" />
            </div>
          ))}
        </div>
      ) : processedTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-5 py-12 text-center">
          <div className="rounded-full bg-secondary p-3">
            <Inbox className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium">{emptyTitle}</p>
            <p className="text-xs text-muted-foreground">{emptyHint}</p>
          </div>
          {tasks.length === 0 ? (
            <Button type="button" size="sm" onClick={onCreateTask}>
              <Plus className="me-1.5 h-3.5 w-3.5" />
              {t("task.createFirst")}
            </Button>
          ) : hasFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              {t("task.resetFilters")}
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="divide-y divide-border/60">
          {processedTasks.map((task) => {
            const priority = PRIORITY_STYLES[task.priority];
            const quadrant =
              QUADRANT_STYLES[task.eisenhower_quadrant] || QUADRANT_STYLES.UNCLASSIFIED;
            const deadlineOverdue = isDeadlineOverdue(task);

            return (
              <div
                key={task.id}
                className={`flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-secondary/25 ${
                  task.is_completed ? "opacity-60" : ""
                }`}
              >
                <Checkbox
                  checked={task.is_completed}
                  onCheckedChange={() => handleToggleComplete(task)}
                  className="mt-0.5"
                  aria-label={t(
                    task.is_completed ? "task.markIncomplete" : "task.markComplete",
                    { title: task.title }
                  )}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`max-w-full truncate text-sm font-semibold ${
                        task.is_completed ? "line-through" : ""
                      }`}
                    >
                      {task.title}
                    </span>

                    {priority && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${priority.pill}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${priority.dot}`} />
                        {t(priority.labelKey)}
                      </span>
                    )}

                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${quadrant.pill}`}
                    >
                      {t(quadrant.labelKey)}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {renderScheduleMeta(task)}
                    {task.deadline && (
                      <span
                        className={
                          deadlineOverdue ? "text-rose-600 dark:text-rose-400" : ""
                        }
                      >
                        {t("task.due", {
                          when: formatDistanceToNow(parseISO(task.deadline), {
                            addSuffix: true,
                            locale: isRTL ? ar : undefined,
                          }),
                        })}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground"
                    onClick={() => onEditTask(task)}
                    aria-label={t("task.editAria", { title: task.title })}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <span className="sr-only">{t("task.openMenu")}</span>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>{t("task.actions")}</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => onEditTask(task)}>
                        <Edit className="me-2 h-4 w-4" /> {t("task.editTask")}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => setDeleteTarget(task)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="me-2 h-4 w-4" /> {t("task.deleteTask")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("task.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("task.deleteBody", { title: deleteTarget?.title })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                const taskId = deleteTarget?.id;
                setDeleteTarget(null);
                if (taskId) onDeleteTask(taskId);
              }}
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default TaskListView;
