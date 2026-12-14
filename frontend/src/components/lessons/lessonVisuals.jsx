// frontend/src/components/lessons/lessonVisuals.jsx
import React from "react";
import { CheckSquare } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";

const MINI_RING_C = 2 * Math.PI * 32;

export function SmartVisual() {
  const tiles = [
    { key: "S", color: "bg-rose-500/15 text-rose-600 border-rose-500/30 dark:text-rose-300" },
    { key: "M", color: "bg-orange-500/15 text-orange-600 border-orange-500/30 dark:text-orange-300" },
    { key: "A", color: "bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300" },
    { key: "R", color: "bg-sky-500/15 text-sky-600 border-sky-500/30 dark:text-sky-300" },
    { key: "T", color: "bg-violet-500/15 text-violet-600 border-violet-500/30 dark:text-violet-300" },
  ];
  return (
    <div className="shrink-0 space-y-2 transition-transform duration-300 group-hover:scale-105">
      <div className="flex gap-1">
        {tiles.map((tile) => (
          <span
            key={tile.key}
            className={`flex h-7 w-7 items-center justify-center rounded-lg border text-[11px] font-bold ${tile.color}`}
          >
            {tile.key}
          </span>
        ))}
      </div>
      <div className="space-y-1.5">
        {[16, 11].map((width) => (
          <div key={width} className="flex items-center gap-1.5">
            <CheckSquare className="h-3 w-3 text-emerald-500" />
            <span className="h-1.5 rounded-full bg-muted" style={{ width }} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function EisenhowerVisual() {
  const { t } = useLanguage();
  const pills = [
    { labelKey: "lessons.eisenhower.doNow", cls: "bg-rose-500/15 text-rose-700 border-rose-500/30 dark:text-rose-300" },
    { labelKey: "lessons.eisenhower.scheduleTitle", cls: "bg-amber-500/15 text-amber-800 border-amber-500/30 dark:text-amber-300" },
    { labelKey: "lessons.eisenhower.delegateTitle", cls: "bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-300" },
    { labelKey: "lessons.eisenhower.deletePill", cls: "bg-slate-500/15 text-slate-600 border-slate-500/30 dark:text-slate-300" },
  ];
  return (
    <div className="grid w-36 shrink-0 grid-cols-2 gap-1.5 transition-transform duration-300 group-hover:scale-105">
      {pills.map((pill) => (
        <span
          key={pill.labelKey}
          className={`rounded-lg border px-1.5 py-2 text-center text-[10px] font-semibold ${pill.cls}`}
        >
          {t(pill.labelKey)}
        </span>
      ))}
    </div>
  );
}

export function TimeBlockingVisual() {
  const { t } = useLanguage();
  const rows = [
    { time: "9:00", labelKey: "lessons.timeblocking.visualDeep", cls: "border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300" },
    { time: "11:00", labelKey: "lessons.timeblocking.visualSync", cls: "border-amber-500/60 bg-amber-500/15 text-amber-800 dark:text-amber-300" },
    { time: "14:00", labelKey: "lessons.timeblocking.visualStrategy", cls: "border-sky-500/60 bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  ];
  return (
    <div className="w-40 shrink-0 space-y-1.5">
      {rows.map((row) => (
        <div
          key={row.time}
          className="flex items-center gap-2 transition-transform duration-300 group-hover:translate-x-1"
        >
          <span dir="ltr" className="w-7 shrink-0 text-end text-[9px] font-medium tabular-nums text-muted-foreground">
            {row.time}
          </span>
          <span
            className={`h-4 flex-1 rounded border-s-2 px-1.5 text-[9px] font-medium leading-4 ${row.cls}`}
          >
            {t(row.labelKey)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function PomodoroVisual() {
  return (
    <div className="relative h-[76px] w-[76px] shrink-0">
      <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="pomodoro-bento-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" className="[stop-color:#f59e0b] dark:[stop-color:#efe6cf]" />
            <stop offset="100%" className="[stop-color:#fb7185] dark:[stop-color:#efe6cf]" />
          </linearGradient>
        </defs>
        <circle
          cx="38"
          cy="38"
          r="32"
          fill="none"
          strokeWidth="5"
          style={{ stroke: "hsl(var(--border))" }}
        />
        <circle
          cx="38"
          cy="38"
          r="32"
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          stroke="url(#pomodoro-bento-ring)"
          strokeDasharray={MINI_RING_C}
          strokeDashoffset={MINI_RING_C * 0.3}
          className="transition-all duration-300 group-hover:drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]"
        />
      </svg>
      <span dir="ltr" className="absolute inset-0 flex items-center justify-center text-[13px] font-bold tabular-nums text-foreground">
        25:00
      </span>
    </div>
  );
}
