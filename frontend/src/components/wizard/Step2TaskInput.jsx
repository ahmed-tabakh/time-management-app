// src/components/wizard/Step2TaskInput.jsx
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar, Pencil, Plus, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { api, toApiError } from "../../lib/api";
import { useToast } from "@/components/ui/use-toast";
import { useLanguage } from "../../context/LanguageContext";

const FREQUENCY_OPTIONS = [
  { value: "ONE_TIME", labelKey: "step2.frequencyOneTime" },
  { value: "DAILY", labelKey: "step2.frequencyDaily" },
  { value: "REGULAR", labelKey: "step2.frequencyRegular" },
];

const FREQUENCY_KEYS = {
  ONE_TIME: "step2.frequencyOneTime",
  DAILY: "step2.frequencyDaily",
  REGULAR: "step2.frequencyRegular",
};

const getFrequencyLabel = (task, t) => {
  const base = FREQUENCY_KEYS[task.frequency]
    ? t(FREQUENCY_KEYS[task.frequency])
    : task.frequency;
  if (
    (task.frequency === "DAILY" || task.frequency === "REGULAR") &&
    task.repetitions > 1
  ) {
    return `${base} ×${task.repetitions}`;
  }
  return base;
};

const formatDeadline = (deadline, dateLocale) => {
  try {
    return new Intl.DateTimeFormat(dateLocale, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(parseISO(deadline));
  } catch {
    return deadline;
  }
};

function Step2TaskInput({ tasks, onTasksUpdate }) {
  const { t, dateLocale } = useLanguage();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [frequency, setFrequency] = useState("ONE_TIME");
  const [repetitions, setRepetitions] = useState(1);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  const { toast } = useToast();

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      toast({
        title: t("toast.error"),
        description: t("step2.titleRequired"),
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    const taskRepetitions =
      frequency === "DAILY" || frequency === "REGULAR"
        ? Math.min(31, Math.max(1, repetitions))
        : 1;

    const taskDataToSave = {
      title: title.trim(),
      description,
      deadline: deadline || null,
      frequency,
      repetitions: taskRepetitions,
      priority: "MEDIUM",
      eisenhower_quadrant: "UNCLASSIFIED",
    };

    try {
      let updatedTasks;
      if (editingTaskId) {
        const existing = tasks.find((task) => task.id === editingTaskId);
        const response = await api.put(`/tasks/${editingTaskId}/`, {
          ...taskDataToSave,
          // Preserve any prioritisation already done in step 2.
          priority: existing?.priority || taskDataToSave.priority,
          eisenhower_quadrant:
            existing?.eisenhower_quadrant || taskDataToSave.eisenhower_quadrant,
        });
        updatedTasks = tasks.map((task) =>
          task.id === editingTaskId ? response.data : task
        );
        toast({ title: t("step2.success"), description: t("step2.taskUpdated") });
      } else {
        const response = await api.post("/tasks/", taskDataToSave);
        updatedTasks = [...tasks, response.data];
        toast({ title: t("step2.success"), description: t("step2.taskAdded") });
      }
      onTasksUpdate(updatedTasks);
      resetForm();
    } catch (error) {
      const errorDetail =
        toApiError(error).details?.detail ||
        toApiError(error).message ||
        t("step2.couldNotSave");
      toast({
        title: t("step2.errorSaving"),
        description: errorDetail,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async (id) => {
    setIsSubmitting(true);
    try {
      await api.delete(`/tasks/${id}/`);
      onTasksUpdate(tasks.filter((task) => task.id !== id));
      if (editingTaskId === id) {
        resetForm();
      }
      toast({ title: t("step2.success"), description: t("step2.taskDeleted") });
    } catch (error) {
      const errorDetail =
        toApiError(error).details?.detail ||
        toApiError(error).message ||
        t("step2.couldNotDelete");
      toast({
        title: t("step2.errorDeleting"),
        description: errorDetail,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditTask = (task) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setDescription(task.description || "");
    setDeadline(
      task.deadline ? format(parseISO(task.deadline), "yyyy-MM-dd'T'HH:mm") : ""
    );
    setFrequency(task.frequency);
    setRepetitions(task.repetitions || 1);
    setShowNotes(Boolean(task.description));
  };

  const resetForm = () => {
    setEditingTaskId(null);
    setTitle("");
    setDescription("");
    setDeadline("");
    setFrequency("ONE_TIME");
    setRepetitions(1);
    setShowNotes(false);
  };

  const isRecurring = frequency === "DAILY" || frequency === "REGULAR";

  return (
    <div className="space-y-5">
      {/* Composer */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <form onSubmit={handleAddTask} className="space-y-3">
          <div>
            <Label htmlFor="task-title" className="sr-only">
              {t("step2.addTask")}
            </Label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t("step2.titlePlaceholder")}
              disabled={isSubmitting}
              className="w-full border-0 bg-transparent px-0 pb-1 text-lg font-medium placeholder:text-muted-foreground/60 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Frequency */}
            <div className="inline-flex rounded-full border border-border bg-secondary/60 p-0.5">
              {FREQUENCY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFrequency(option.value)}
                  disabled={isSubmitting}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    frequency === option.value
                      ? "bg-primary text-primary-foreground shadow-sm dark:bg-[#efe6cf]/15 dark:text-[#efe6cf] dark:shadow-none dark:hover:bg-[#efe6cf]/20 dark:hover:text-[#efe6cf]"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t(option.labelKey)}
                </button>
              ))}
            </div>

            {isRecurring && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="font-semibold">×</span>
                <input
                  type="number"
                  min="1"
                  max="31"
                  value={repetitions}
                  onChange={(e) =>
                    setRepetitions(
                      Math.min(31, Math.max(1, parseInt(e.target.value, 10) || 1))
                    )
                  }
                  disabled={isSubmitting}
                  aria-label={t("step2.repetitionsAria")}
                  className="h-7 w-16 rounded-full border border-border bg-background px-2 text-center text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                />
              </div>
            )}

            {/* Deadline */}
            <div className="relative">
              <Calendar className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                disabled={isSubmitting}
                aria-label={t("step2.deadlineAria")}
                className="h-7 rounded-full border border-border bg-background ps-8 pe-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
            </div>

            {/* Notes toggle */}
            <button
              type="button"
              onClick={() => setShowNotes((open) => !open)}
              disabled={isSubmitting}
              className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <Plus
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  showNotes ? "rotate-45" : ""
                }`}
              />
              {showNotes ? t("step2.hideNotes") : t("step2.addNotes")}
            </button>

            <div className="ms-auto flex items-center gap-2">
              {editingTaskId && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={resetForm}
                  disabled={isSubmitting}
                >
                  {t("common.cancel")}
                </Button>
              )}
              <Button type="submit" size="sm" disabled={isSubmitting} className="gap-1.5">
                {!editingTaskId && <Plus className="h-3.5 w-3.5" />}
                {isSubmitting
                  ? editingTaskId
                    ? t("step2.updating")
                    : t("step2.adding")
                  : editingTaskId
                  ? t("step2.updateTask")
                  : t("step2.addTask")}
              </Button>
            </div>
          </div>

          {showNotes && (
            <div className="animate-in fade-in-0 slide-in-from-top-1 duration-150">
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t("step2.notesPlaceholder")}
                disabled={isSubmitting}
                className="min-h-[72px] resize-none text-sm"
              />
            </div>
          )}
        </form>
      </div>

      {/* Task list */}
      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">
            {t("step2.yourTasks", { count: tasks.length })}
          </h2>
          <span className="text-xs text-muted-foreground">
            {tasks.length === 0 ? t("step2.nothingAdded") : t("step2.autoSave")}
          </span>
        </div>

        <div className="max-h-[340px] overflow-y-auto pe-1">
          {tasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-12 text-center text-sm text-muted-foreground">
              {t("step2.addFirst")}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="rounded-xl border border-border bg-card p-3.5 shadow-sm transition-colors hover:border-primary/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-semibold" title={task.title}>
                      {task.title}
                    </p>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleEditTask(task)}
                        disabled={isSubmitting}
                        title={t("step2.editTask")}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTask(task.id)}
                        disabled={isSubmitting}
                        title={t("step2.deleteTask")}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      {getFrequencyLabel(task, t)}
                    </span>
                    {task.deadline && (
                      <span className="flex items-center gap-1 rounded-full border border-border bg-secondary/40 px-2 py-0.5 text-[11px] text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {formatDeadline(task.deadline, dateLocale)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Step2TaskInput;
