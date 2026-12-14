// frontend/src/components/lessons/PomodoroPlayground.jsx
import React, { useState, useEffect } from "react";
import { Play, Timer, Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "../../context/LanguageContext";
import { RHYTHM_PRESETS, POMODORO_PHASES } from "./lessonsData";

function PomodoroPlayground() {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [presetId, setPresetId] = useState(RHYTHM_PRESETS[0].id);

  const preset = RHYTHM_PRESETS.find((p) => p.id === presetId) || RHYTHM_PRESETS[0];
  const durationFor = (type) => `${preset[type]}m`;

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => {
        if (prev >= POMODORO_PHASES.length - 1) {
          clearInterval(timer);
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 850);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const current = POMODORO_PHASES[activeIndex];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{t("lessons.pomodoro.heading")}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {t("lessons.pomodoro.hint")}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setActiveIndex(0);
              setIsPlaying(true);
            }}
            disabled={isPlaying}
            className="gap-1.5 dark:border-slate-700/70 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-700/80"
          >
            <Play className="h-3.5 w-3.5 text-primary dark:text-[#efe6cf]" />
            {isPlaying ? t("lessons.pomodoro.playing") : t("lessons.pomodoro.play")}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="me-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {t("lessons.pomodoro.rhythm")}
        </span>
        {RHYTHM_PRESETS.map((option) => {
          const isActive = option.id === presetId;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => setPresetId(option.id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-all duration-200 ${
                isActive
                  ? "border-amber-500/30 bg-amber-500/15 text-amber-800 shadow-sm dark:border-[#efe6cf]/30 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf]"
                  : "border-border/60 bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {POMODORO_PHASES.map((phase, idx) => {
          const isCurrent = idx === activeIndex;
          const isPast = idx < activeIndex;
          const baseColor =
            phase.type === "focus"
              ? "bg-amber-500/15 border-amber-500/30 text-foreground"
              : phase.type === "long"
              ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-900 dark:text-emerald-200"
              : "bg-sky-500/15 border-sky-500/30 text-sky-900 dark:text-sky-200";

          return (
            <button
              key={phase.key}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setActiveIndex(idx);
              }}
              className={`rounded-xl border p-3 text-center transition-all duration-300 hover:-translate-y-0.5 ${baseColor} ${
                isCurrent
                  ? "ring-2 ring-amber-500/30 shadow-md -translate-y-1 dark:ring-[#efe6cf]/30"
                  : isPast
                  ? "opacity-60"
                  : "opacity-90 hover:opacity-100"
              }`}
            >
              <div className="text-[11px] font-semibold truncate">{t(phase.labelKey)}</div>
              <div className="text-base font-bold mt-0.5" dir="ltr">{durationFor(phase.type)}</div>
            </button>
          );
        })}
      </div>

      <div
        key={`${current.key}-${presetId}`}
        className="rounded-xl border border-border/60 bg-secondary/40 p-4 flex items-center gap-3 animate-lesson-pop"
      >
        <div className="h-10 w-10 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf]">
          {current.type === "focus" ? <Timer className="h-5 w-5" /> : <Coffee className="h-5 w-5" />}
        </div>
        <div>
          <div className="text-sm font-bold text-foreground">
            {t("lessons.pomodoro.step", {
              current: activeIndex + 1,
              total: POMODORO_PHASES.length,
              label: t(current.labelKey),
              duration: durationFor(current.type),
            })}
          </div>
          <p className="text-sm text-muted-foreground">{t(current.descKey)}</p>
        </div>
      </div>

      <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-muted-foreground dark:border-[#efe6cf]/20 dark:bg-[#efe6cf]/10">
        <span className="font-medium text-foreground">{t("lessons.pomodoro.movement")} </span>
        {t("lessons.pomodoro.movementText")}
      </div>
    </div>
  );
}

export default PomodoroPlayground;
