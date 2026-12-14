// src/components/wizard/Step4ScheduleBuilder.jsx
import React, { useEffect, useMemo, useState } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { Button } from "@/components/ui/button";
import { GripVertical, X } from "lucide-react";
import { format, startOfDay, addDays, isToday } from "date-fns";
import { useLanguage } from "../../context/LanguageContext";

const DOCK_STYLES = {
  DO_FIRST: "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  SCHEDULE: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  UNCLASSIFIED: "border-border bg-secondary/60 text-foreground",
};

const DOCK_DOTS = {
  DO_FIRST: "bg-rose-500",
  SCHEDULE: "bg-sky-500",
  UNCLASSIFIED: "bg-slate-400",
};

const PILL_ACCENTS = {
  DO_FIRST: "border-s-rose-500",
  SCHEDULE: "border-s-sky-500",
  DELEGATE: "border-s-amber-500",
  ELIMINATE: "border-s-slate-400 dark:border-s-slate-500",
  UNCLASSIFIED: "border-s-slate-400 dark:border-s-slate-500",
};

const getCalendarDays = (scheduleType) => {
  const today = startOfDay(new Date());
  const length = scheduleType === "Monthly" ? 30 : 7;
  return Array.from({ length }).map((_, index) => addDays(today, index));
};

const getWorkload = (count) => {
  if (count === 0) return { labelKey: "step4.free", className: "text-muted-foreground" };
  if (count === 1)
    return { labelKey: "step4.light", className: "text-emerald-600 dark:text-emerald-400" };
  if (count === 2)
    return { labelKey: "step4.balanced", className: "text-sky-600 dark:text-sky-400" };
  return { labelKey: "step4.busy", className: "text-amber-600 dark:text-amber-400" };
};

function Step4ScheduleBuilder({
  tasks,
  scheduleType,
  initialScheduledTasks,
  onScheduleUpdate,
}) {
  const { t, dateLocale } = useLanguage();
  const [scheduledTasks, setScheduledTasks] = useState(
    () => initialScheduledTasks || {}
  );

  const calendarDays = useMemo(() => getCalendarDays(scheduleType), [scheduleType]);

  // Drop scheduled instances whose task was deleted or whose repetition no
  // longer exists after editing a task in an earlier step.
  useEffect(() => {
    const taskById = new Map(tasks.map((task) => [String(task.id), task]));
    setScheduledTasks((prev) => {
      let changed = false;
      const next = {};
      Object.entries(prev).forEach(([dateStr, instances]) => {
        const kept = instances.filter((instance) => {
          const task = taskById.get(String(instance.originalId));
          if (!task) return false;
          if (task.frequency === "ONE_TIME") {
            return instance.instanceNumber == null;
          }
          const total = task.repetitions || 1;
          const num = instance.instanceNumber;
          return typeof num === "number" && num >= 1 && num <= total;
        });
        if (kept.length !== instances.length) changed = true;
        if (kept.length > 0) next[dateStr] = kept;
      });
      return changed ? next : prev;
    });
  }, [tasks]);

  useEffect(() => {
    if (onScheduleUpdate) onScheduleUpdate(scheduledTasks);
  }, [scheduledTasks, onScheduleUpdate]);

  const expandedTasksToList = useMemo(() => {
    const list = [];
    const allScheduledInstances = Object.values(scheduledTasks).flat();

    tasks.forEach((task) => {
      if (
        task.eisenhower_quadrant === "DELEGATE" ||
        task.eisenhower_quadrant === "ELIMINATE"
      ) {
        return;
      }

      const scheduledInstancesForThisTask = allScheduledInstances.filter(
        (instance) => String(instance.originalId) === String(task.id)
      );
      const scheduledInstanceNumbers = new Set(
        scheduledInstancesForThisTask.map((instance) => instance.instanceNumber)
      );

      if (task.frequency === "ONE_TIME") {
        if (scheduledInstancesForThisTask.length === 0) {
          list.push({
            ...task,
            originalId: task.id,
            instanceNumber: null,
            totalRepetitions: 1,
            draggableId: task.id.toString(),
            displayTitle: task.title,
          });
        }
      } else {
        const repetitions = task.repetitions || 1;
        for (let i = 1; i <= repetitions; i += 1) {
          if (!scheduledInstanceNumbers.has(i)) {
            list.push({
              ...task,
              originalId: task.id,
              instanceNumber: i,
              totalRepetitions: repetitions,
              draggableId: `${task.id}-${i}`,
              displayTitle: `${task.title} (${i}/${repetitions})`,
            });
          }
        }
      }
    });

    return list;
  }, [tasks, scheduledTasks]);

  const excludedTaskCount = tasks.filter(
    (task) =>
      task.eisenhower_quadrant === "DELEGATE" ||
      task.eisenhower_quadrant === "ELIMINATE"
  ).length;

  const hasScheduledTasks = Object.keys(scheduledTasks).length > 0;

  const unscheduleTask = (dateStr, draggableId) => {
    setScheduledTasks((prev) => {
      const next = { ...prev };
      const remaining = (next[dateStr] || []).filter(
        (instance) => instance.draggableId !== draggableId
      );
      if (remaining.length > 0) {
        next[dateStr] = remaining;
      } else {
        delete next[dateStr];
      }
      return next;
    });
  };

  const onDragEnd = (result) => {
    const { source, destination, draggableId } = result;

    if (!destination) return;
    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    ) {
      return;
    }

    const allScheduled = Object.values(scheduledTasks).flat();
    const draggedInstance =
      expandedTasksToList.find((instance) => instance.draggableId === draggableId) ||
      allScheduled.find((instance) => instance.draggableId === draggableId);

    if (!draggedInstance) return;

    setScheduledTasks((prev) => {
      const next = JSON.parse(JSON.stringify(prev));

      if (source.droppableId.startsWith("day-")) {
        const sourceDate = source.droppableId.replace("day-", "");
        if (next[sourceDate]) {
          next[sourceDate] = next[sourceDate].filter(
            (instance) => instance.draggableId !== draggableId
          );
          if (next[sourceDate].length === 0) delete next[sourceDate];
        }
      }

      if (destination.droppableId.startsWith("day-")) {
        const destinationDate = destination.droppableId.replace("day-", "");

        if (draggedInstance.frequency === "ONE_TIME") {
          Object.keys(next).forEach((day) => {
            if (day !== destinationDate) {
              next[day] = (next[day] || []).filter(
                (instance) =>
                  String(instance.originalId) !== String(draggedInstance.originalId)
              );
              if (next[day].length === 0) delete next[day];
            }
          });
        }

        if (!next[destinationDate]) next[destinationDate] = [];
        const insertAt = Math.min(
          destination.index,
          next[destinationDate].length
        );
        next[destinationDate].splice(insertAt, 0, draggedInstance);
      }

      return next;
    });
  };

  const dayGridClass =
    scheduleType === "Monthly"
      ? "grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7"
      : "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7";

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="space-y-4">
      {/* Ready to Schedule dock */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">
              {t("step4.ready", { count: expandedTasksToList.length })}
            </h2>
            {excludedTaskCount > 0 && (
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {excludedTaskCount === 1
                  ? t("step4.excludedOne", { count: excludedTaskCount })
                  : t("step4.excludedMany", { count: excludedTaskCount })}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {hasScheduledTasks && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setScheduledTasks({})}
              >
                {t("step4.clearAll")}
              </Button>
            )}
          </div>
        </div>

        <Droppable droppableId="task-list" direction="horizontal">
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className={`mt-3 flex min-h-[48px] flex-wrap items-center gap-2 rounded-xl border border-dashed border-border/70 p-2 transition-colors ${
                snapshot.isDraggingOver ? "bg-primary/5" : ""
              }`}
            >
              {expandedTasksToList.map((instance, index) => {
                const quadrant = instance.eisenhower_quadrant;
                return (
                  <Draggable
                    key={instance.draggableId}
                    draggableId={instance.draggableId}
                    index={index}
                  >
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        {...provided.dragHandleProps}
                        className={`flex cursor-grab items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium shadow-sm active:cursor-grabbing ${
                          DOCK_STYLES[quadrant] || DOCK_STYLES.UNCLASSIFIED
                        } ${snapshot.isDragging ? "opacity-80 shadow-lg" : ""}`}
                        title={instance.displayTitle}
                      >
                        <GripVertical className="h-3.5 w-3.5 opacity-70" />
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            DOCK_DOTS[quadrant] || DOCK_DOTS.UNCLASSIFIED
                          }`}
                        />
                        <span className="max-w-[180px] truncate">
                          {instance.displayTitle}
                        </span>
                      </div>
                    )}
                  </Draggable>
                );
              })}
              {provided.placeholder}
              {expandedTasksToList.length === 0 && (
                <p className="px-1 text-xs text-muted-foreground">
                  {t("step4.allScheduled")}
                </p>
              )}
            </div>
          )}
        </Droppable>
      </div>

      {/* Day cards */}
        <div className={dayGridClass}>
          {calendarDays.map((day) => {
            const dateStr = format(day, "yyyy-MM-dd");
            const dayTasks = scheduledTasks[dateStr] || [];
            const workload = getWorkload(dayTasks.length);
            const today = isToday(day);

            return (
              <div
                key={dateStr}
                className={`flex min-h-[220px] flex-col rounded-2xl border bg-card p-3 transition-colors ${
                  today ? "border-primary ring-1 ring-primary/30" : "border-border"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold">
                    {new Intl.DateTimeFormat(dateLocale, {
                      weekday: "short",
                      day: "numeric",
                    }).format(day)}
                  </span>
                  {today && (
                    <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                      {t("step4.today")}
                    </span>
                  )}
                </div>
                <p className={`mt-0.5 text-[10px] font-medium ${workload.className}`}>
                  {dayTasks.length === 1
                    ? t("step4.taskCountOne", {
                        count: dayTasks.length,
                        workload: t(workload.labelKey),
                      })
                    : t("step4.taskCountMany", {
                        count: dayTasks.length,
                        workload: t(workload.labelKey),
                      })}
                </p>

                <Droppable droppableId={`day-${dateStr}`}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`mt-2 flex-1 space-y-1.5 rounded-xl p-1 transition-colors ${
                        snapshot.isDraggingOver ? "bg-primary/10" : "bg-secondary/20"
                      }`}
                    >
                      {dayTasks.map((instance, index) => (
                        <Draggable
                          key={instance.draggableId}
                          draggableId={instance.draggableId}
                          index={index}
                        >
                          {(provided, snapshot) => (
                            <div
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              className={`group/pill flex cursor-grab items-center gap-1.5 rounded-lg border-s-4 bg-background px-2 py-1.5 text-[11px] font-medium shadow-sm active:cursor-grabbing ${
                                PILL_ACCENTS[instance.eisenhower_quadrant] ||
                                PILL_ACCENTS.UNCLASSIFIED
                              } ${snapshot.isDragging ? "opacity-70" : ""}`}
                              title={instance.displayTitle}
                            >
                              <span className="min-w-0 flex-1 truncate">
                                {instance.displayTitle}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  unscheduleTask(dateStr, instance.draggableId)
                                }
                                title={t("step4.moveBack")}
                                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover/pill:opacity-100"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                      {dayTasks.length === 0 && (
                        <p className="py-3 text-center text-[10px] text-muted-foreground/70">
                          {t("step4.dropHere")}
                        </p>
                      )}
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}
        </div>
      </div>
    </DragDropContext>
  );
}

export default Step4ScheduleBuilder;
