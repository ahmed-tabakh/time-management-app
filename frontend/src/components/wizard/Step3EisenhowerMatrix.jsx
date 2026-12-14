// src/components/wizard/Step3EisenhowerMatrix.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { GripVertical, X } from "lucide-react";
import { api, toApiError } from "../../lib/api";
import { useToast } from "@/components/ui/use-toast";
import { useLanguage } from "../../context/LanguageContext";

const QUADRANT_META = {
  DO_FIRST: {
    labelKey: "quadrant.doFirst",
    pill: "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    tint: "bg-rose-500/[0.07]",
    text: "text-rose-600 dark:text-rose-400",
  },
  SCHEDULE: {
    labelKey: "quadrant.schedule",
    pill: "border-sky-500/50 bg-sky-500/10 text-sky-700 dark:text-sky-300",
    tint: "bg-sky-500/[0.06]",
    text: "text-sky-600 dark:text-sky-400",
  },
  DELEGATE: {
    labelKey: "quadrant.delegate",
    pill: "border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300",
    tint: "bg-amber-500/[0.07]",
    text: "text-amber-600 dark:text-amber-400",
  },
  ELIMINATE: {
    labelKey: "quadrant.eliminate",
    pill: "border-slate-500/50 bg-slate-500/10 text-slate-700 dark:text-slate-300",
    tint: "bg-slate-500/[0.06]",
    text: "text-slate-500",
  },
};

const QUADRANT_CENTERS = {
  DO_FIRST: { xPct: 75, yPct: 25 },
  SCHEDULE: { xPct: 25, yPct: 25 },
  DELEGATE: { xPct: 75, yPct: 75 },
  ELIMINATE: { xPct: 25, yPct: 75 },
};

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

const clampPercent = (value) => Math.min(94, Math.max(6, value));

const getQuadrantFromPosition = ({ xPct, yPct }) => {
  if (xPct >= 50 && yPct < 50) return "DO_FIRST";
  if (xPct < 50 && yPct < 50) return "SCHEDULE";
  if (xPct >= 50 && yPct >= 50) return "DELEGATE";
  return "ELIMINATE";
};

const defaultPositionFor = (quadrant, index) => {
  const center = QUADRANT_CENTERS[quadrant] || { xPct: 50, yPct: 50 };
  const col = index % 3;
  const row = Math.floor(index / 3) % 3;
  return {
    xPct: clampPercent(center.xPct + (col - 1) * 13),
    yPct: clampPercent(center.yPct + (row - 1) * 11),
  };
};

function Step3EisenhowerMatrix({ tasks, onTasksUpdate }) {
  const { t } = useLanguage();
  const [positions, setPositions] = useState({});
  const canvasRef = useRef(null);
  const draggingRef = useRef(null);
  const lastPositionRef = useRef(null);
  const { toast } = useToast();

  const unplacedTasks = useMemo(
    () => tasks.filter((task) => task.eisenhower_quadrant === "UNCLASSIFIED"),
    [tasks]
  );

  // Initialise/refresh canvas positions from the persisted quadrants.
  useEffect(() => {
    setPositions((prev) => {
      const next = { ...prev };
      const taskIds = new Set(tasks.map((task) => String(task.id)));

      Object.keys(next).forEach((id) => {
        if (!taskIds.has(id)) delete next[id];
      });

      tasks.forEach((task) => {
        if (task.eisenhower_quadrant === "UNCLASSIFIED") {
          delete next[task.id];
        }
      });

      const grouped = {
        DO_FIRST: [],
        SCHEDULE: [],
        DELEGATE: [],
        ELIMINATE: [],
      };
      tasks.forEach((task) => {
        if (grouped[task.eisenhower_quadrant]) {
          grouped[task.eisenhower_quadrant].push(task);
        }
      });

      Object.entries(grouped).forEach(([quadrant, list]) => {
        list.forEach((task, index) => {
          if (!next[task.id]) {
            next[task.id] = defaultPositionFor(quadrant, index);
          }
        });
      });

      return next;
    });
  }, [tasks]);

  const applyQuadrant = async (task, newQuadrant) => {
    if (task.eisenhower_quadrant === newQuadrant) return;
    const snapshot = tasks;
    onTasksUpdate(
      tasks.map((item) =>
        String(item.id) === String(task.id)
          ? { ...item, eisenhower_quadrant: newQuadrant }
          : item
      )
    );

    try {
      await api.patch(`/tasks/${task.id}/`, {
        eisenhower_quadrant: newQuadrant,
      });
    } catch (error) {
      onTasksUpdate(snapshot);
      setPositions((prev) => {
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
      const errorDetail =
        toApiError(error).details?.detail ||
        toApiError(error).message ||
        t("step3.couldNotUpdate");
      toast({
        title: t("toast.error"),
        description: errorDetail,
        variant: "destructive",
      });
    }
  };

  const placeTask = (task, xPct, yPct) => {
    const position = {
      xPct: clampPercent(xPct),
      yPct: clampPercent(yPct),
    };
    setPositions((prev) => ({ ...prev, [task.id]: position }));
    applyQuadrant(task, getQuadrantFromPosition(position));
  };

  const handlePlaceDefault = (task) => {
    const jitter = () => (Math.random() - 0.5) * 8;
    placeTask(task, 75 + jitter(), 25 + jitter());
  };

  const handleUnplacedDragStart = (event, task) => {
    event.dataTransfer.setData("text/plain", String(task.id));
    event.dataTransfer.effectAllowed = "move";
  };

  const handleCanvasDrop = (event) => {
    event.preventDefault();
    const taskId = event.dataTransfer.getData("text/plain");
    if (!taskId) return;
    const task = tasks.find((item) => String(item.id) === taskId);
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!task || !rect) return;

    const xPct = ((event.clientX - rect.left) / rect.width) * 100;
    const yPct = ((event.clientY - rect.top) / rect.height) * 100;
    placeTask(task, xPct, yPct);
  };

  const handlePillPointerDown = (event, task) => {
    if (event.target.closest("button")) return;
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    draggingRef.current = { taskId: task.id, pointerId: event.pointerId };
    lastPositionRef.current = positions[task.id] || null;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort.
    }
  };

  const handlePillPointerMove = (event) => {
    const drag = draggingRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const position = {
      xPct: clampPercent(((event.clientX - rect.left) / rect.width) * 100),
      yPct: clampPercent(((event.clientY - rect.top) / rect.height) * 100),
    };
    lastPositionRef.current = position;
    setPositions((prev) => ({ ...prev, [drag.taskId]: position }));
  };

  const handlePillPointerUp = (event) => {
    const drag = draggingRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    draggingRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer capture may already be released.
    }

    const position = lastPositionRef.current;
    if (!position) return;
    const task = tasks.find((item) => String(item.id) === String(drag.taskId));
    if (!task) return;

    const newQuadrant = getQuadrantFromPosition(position);
    if (newQuadrant !== task.eisenhower_quadrant) {
      applyQuadrant(task, newQuadrant);
    }
  };

  const handleUnplace = (event, task) => {
    event.stopPropagation();
    setPositions((prev) => {
      const next = { ...prev };
      delete next[task.id];
      return next;
    });
    applyQuadrant(task, "UNCLASSIFIED");
  };

  const placedTasks = tasks.filter(
    (task) => task.eisenhower_quadrant !== "UNCLASSIFIED"
  );

  return (
    <div className="space-y-4">
      {/* Unplaced bar */}
      {tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 px-4 py-8 text-center text-sm text-muted-foreground">
          {t("step3.addTasksFirst")}
        </div>
      ) : unplacedTasks.length === 0 ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {t("step3.allPrioritized")}
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <span className="shrink-0 text-sm font-semibold">
              {t("step3.unplaced", { count: unplacedTasks.length })}
            </span>
            <div className="flex flex-wrap gap-2">
              {unplacedTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  draggable
                  onDragStart={(event) => handleUnplacedDragStart(event, task)}
                  onClick={() => handlePlaceDefault(task)}
                  title={t("step3.pillTitle")}
                  className="group flex cursor-grab items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-xs font-medium text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-secondary active:cursor-grabbing"
                >
                  <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="max-w-[160px] truncate">{task.title}</span>
                  <span className="rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                    {getFrequencyLabel(task, t)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2D priority canvas */}
      <div
        ref={canvasRef}
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleCanvasDrop}
        className="relative h-[420px] w-full select-none overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
        style={{
          backgroundImage:
            "radial-gradient(hsl(var(--border)) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      >
        {/* Quadrant tints */}
        <div className={`pointer-events-none absolute left-0 top-0 h-1/2 w-1/2 ${QUADRANT_META.SCHEDULE.tint}`} />
        <div className={`pointer-events-none absolute right-0 top-0 h-1/2 w-1/2 ${QUADRANT_META.DO_FIRST.tint}`} />
        <div className={`pointer-events-none absolute bottom-0 left-0 h-1/2 w-1/2 ${QUADRANT_META.ELIMINATE.tint}`} />
        <div className={`pointer-events-none absolute bottom-0 right-0 h-1/2 w-1/2 ${QUADRANT_META.DELEGATE.tint}`} />

        {/* Corner labels */}
        <span className={`pointer-events-none absolute left-3 top-3 rounded-full bg-card/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow-sm ${QUADRANT_META.SCHEDULE.text}`}>
          {t(QUADRANT_META.SCHEDULE.labelKey)}
        </span>
        <span className={`pointer-events-none absolute right-3 top-3 rounded-full bg-card/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow-sm ${QUADRANT_META.DO_FIRST.text}`}>
          {t(QUADRANT_META.DO_FIRST.labelKey)}
        </span>
        <span className={`pointer-events-none absolute bottom-3 left-3 rounded-full bg-card/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow-sm ${QUADRANT_META.ELIMINATE.text}`}>
          {t(QUADRANT_META.ELIMINATE.labelKey)}
        </span>
        <span className={`pointer-events-none absolute bottom-3 right-3 rounded-full bg-card/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide shadow-sm ${QUADRANT_META.DELEGATE.text}`}>
          {t(QUADRANT_META.DELEGATE.labelKey)}
        </span>

        {/* Crosshair axes */}
        <div className="pointer-events-none absolute left-0 right-0 top-1/2 h-px bg-border" />
        <div className="pointer-events-none absolute bottom-0 left-1/2 top-0 w-px bg-border" />

        <span className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded-full bg-card/90 px-2 py-0.5 text-[9px] font-semibold tracking-wide text-muted-foreground shadow-sm">
          {t("step3.highImportance")}
        </span>
        <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-card/90 px-2 py-0.5 text-[9px] font-semibold tracking-wide text-muted-foreground shadow-sm">
          {t("step3.lowImportance")}
        </span>
        <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-card/90 px-2 py-0.5 text-[9px] font-semibold tracking-wide text-muted-foreground shadow-sm">
          {t("step3.notUrgent")}
        </span>
        <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-card/90 px-2 py-0.5 text-[9px] font-semibold tracking-wide text-muted-foreground shadow-sm">
          {t("step3.urgent")}
        </span>

        {/* Placed task pills */}
        {placedTasks.map((task) => {
          const position = positions[task.id];
          if (!position) return null;
          const liveQuadrant = getQuadrantFromPosition(position);
          const meta = QUADRANT_META[liveQuadrant];

          return (
            <div
              key={task.id}
              onPointerDown={(event) => handlePillPointerDown(event, task)}
              onPointerMove={handlePillPointerMove}
              onPointerUp={handlePillPointerUp}
              onPointerCancel={handlePillPointerUp}
              style={{ left: `${position.xPct}%`, top: `${position.yPct}%` }}
              className={`group absolute z-10 flex max-w-[160px] -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-sm transition-colors active:cursor-grabbing ${meta.pill}`}
              title={task.title}
            >
              <GripVertical className="h-3 w-3 shrink-0 opacity-60" />
              <span className="truncate">{task.title}</span>
              <button
                type="button"
                onClick={(event) => handleUnplace(event, task)}
                title={t("step3.moveUnplaced")}
                className="ms-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full opacity-0 transition-opacity hover:bg-black/10 group-hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Step3EisenhowerMatrix;
