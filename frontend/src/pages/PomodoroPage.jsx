// src/pages/PomodoroPage.jsx
import React, { useEffect, useState } from "react";
import { RotateCcw, Settings, Volume2 } from "lucide-react";
import { usePomodoro } from "../context/PomodoroContext";
import { useLanguage } from "../context/LanguageContext";
import { SOUND_OPTIONS } from "../lib/chime";
import { api } from "../lib/api";

const MODES = [
  { id: "focus", labelKey: "pomodoro.focus" },
  { id: "short", labelKey: "pomodoro.short" },
  { id: "long", labelKey: "pomodoro.long" },
];

const MODE_HINTS = {
  focus: "pomodoro.focusing",
  short: "pomodoro.short",
  long: "pomodoro.long",
};

const VOLUME_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"];

const RING_SIZE = 196;
const RING_RADIUS = 88;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const formatTime = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

function PomodoroPage() {
  const {
    mode,
    timeLeft,
    totalDuration,
    isRunning,
    selectedTaskId,
    selectedTaskTitle,
    sessionsToday,
    durations,
    soundPreset,
    volume,
    updateSettings,
    previewSound,
    start,
    pause,
    reset,
    switchMode,
    setSelectedTask,
  } = usePomodoro();
  const { t } = useLanguage();

  const [tasks, setTasks] = useState([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [form, setForm] = useState({
    focus: durations.focus,
    short: durations.short,
    long: durations.long,
    preset: soundPreset,
    volume,
  });

  // Load incomplete tasks for optional linking.
  useEffect(() => {
    let cancelled = false;
    api
      .get("/tasks/")
      .then(({ data }) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : data?.results || [];
        setTasks(list.filter((task) => !task.is_completed));
      })
      .catch(() => {
        // Linking a task is optional; ignore load errors.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleSettings = () => {
    if (!settingsOpen) {
      setForm({
        focus: durations.focus,
        short: durations.short,
        long: durations.long,
        preset: soundPreset,
        volume,
      });
    }
    setSettingsOpen((open) => !open);
  };

  const applySettings = (patch) => {
    const next = { ...form, ...patch };
    setForm(next);
    updateSettings({
      durations: { focus: next.focus, short: next.short, long: next.long },
      soundPreset: next.preset,
      volume: next.volume,
    });
  };

  const progress = totalDuration > 0 ? timeLeft / totalDuration : 0;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);
  const statusText = isRunning ? t(MODE_HINTS[mode]) : t("pomodoro.ready");

  return (
    <div className="relative flex min-h-full w-full items-center justify-center py-8">
      <div
        className={`w-full max-w-[350px] rounded-3xl p-6 transition-all duration-500 ${
          isRunning
            ? "border border-transparent bg-transparent shadow-none backdrop-blur-none"
            : "border border-border/60 bg-card/75 shadow-xl backdrop-blur-md dark:bg-card/70"
        }`}
      >
        {/* Mode switcher + settings (hidden in Zen Mode) */}
        {!isRunning && (
          <div className="flex items-center justify-between gap-2">
            <div className="flex rounded-full border border-border/60 bg-background/50 p-0.5">
              {MODES.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => switchMode(option.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    mode === option.id
                      ? "bg-primary text-primary-foreground shadow-sm dark:bg-[#efe6cf]/15 dark:text-[#efe6cf] dark:shadow-none dark:hover:bg-[#efe6cf]/20 dark:hover:text-[#efe6cf]"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t(option.labelKey)}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleSettings}
              aria-label={t("pomodoro.settings")}
              aria-expanded={settingsOpen}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-secondary ${
                settingsOpen ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Inline settings panel */}
        {settingsOpen && !isRunning && (
          <div className="mt-4 space-y-3 rounded-2xl border border-border/60 bg-background/50 p-3">
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: "focus", labelKey: "pomodoro.focus" },
                { key: "short", labelKey: "pomodoro.short" },
                { key: "long", labelKey: "pomodoro.long" },
              ].map((field) => (
                <label key={field.key} className="space-y-1">
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {t(field.labelKey)}
                  </span>
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={form[field.key]}
                    onChange={(event) => applySettings({ [field.key]: event.target.value })}
                    className="h-8 w-full rounded-lg border border-border bg-background px-2 text-center text-xs tabular-nums text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  />
                </label>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={form.preset}
                onChange={(event) => applySettings({ preset: event.target.value })}
                className="h-8 flex-1 rounded-lg border border-border bg-background px-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              >
                {SOUND_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {t(`sound.${option.id}`)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => previewSound(form.preset)}
                aria-label={t("sound.preview")}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={form.volume}
                onChange={(event) => applySettings({ volume: Number(event.target.value) })}
                onPointerUp={(event) =>
                  previewSound(form.preset, Number(event.currentTarget.value))
                }
                onKeyUp={(event) => {
                  if (VOLUME_KEYS.includes(event.key)) {
                    previewSound(form.preset, Number(event.currentTarget.value));
                  }
                }}
                className="h-1.5 w-full cursor-pointer accent-primary"
                aria-label={t("sound.volume")}
              />
              <span className="w-8 text-end text-[11px] tabular-nums text-muted-foreground">
                {form.volume}
              </span>
            </div>
          </div>
        )}

        {/* Progress ring + countdown */}
        <div className={isRunning ? "flex flex-col items-center" : "mt-5 flex flex-col items-center"}>
          <div
            className="relative rounded-full bg-background/25 backdrop-blur-[3px] dark:bg-background/30"
            style={{ width: RING_SIZE, height: RING_SIZE }}
          >
            <svg width={RING_SIZE} height={RING_SIZE} className="-rotate-90">
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                className="text-muted-foreground/20"
              />
              <circle
                cx={RING_SIZE / 2}
                cy={RING_SIZE / 2}
                r={RING_RADIUS}
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
                className="stroke-amber-500 dark:stroke-[#efe6cf] transition-[stroke-dashoffset] duration-1000 ease-linear"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span dir="ltr" className="text-4xl font-semibold tabular-nums text-foreground">
                {formatTime(timeLeft)}
              </span>
              <span className="mt-1 text-[11px] text-muted-foreground">{statusText}</span>
            </div>
          </div>
        </div>

        {/* Zen Mode: quiet task label + minimal controls */}
        {isRunning ? (
          <div className="mt-5 flex flex-col items-center gap-3">
            {selectedTaskTitle && (
              <p className="truncate text-[11px] text-muted-foreground">
                {t("pomodoro.focusingOn")}{" "}
                <span className="text-foreground">{selectedTaskTitle}</span>
              </p>
            )}
            <div className="flex items-center gap-2 opacity-40 transition-opacity duration-300 hover:opacity-100 focus-within:opacity-100">
              <button
                type="button"
                onClick={pause}
                className="h-8 rounded-full border border-border/60 bg-background/40 px-4 text-xs font-medium text-foreground backdrop-blur-sm transition-colors hover:bg-background/70"
              >
                {t("pomodoro.pause")}
              </button>
              <button
                type="button"
                onClick={reset}
                aria-label={t("pomodoro.reset")}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-background/40 text-foreground backdrop-blur-sm transition-colors hover:bg-background/70"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Task linking */}
            <div className="mt-5">
              <select
                value={selectedTaskId ?? ""}
                onChange={(event) => {
                  const id = event.target.value;
                  const task = tasks.find((item) => String(item.id) === id);
                  setSelectedTask(id === "" ? null : Number(id), task?.title ?? null);
                }}
                aria-label={t("pomodoro.linkTask")}
                className="w-full rounded-full border border-border/60 bg-background/60 px-3 py-1.5 text-xs text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="">{t("pomodoro.noTask")}</option>
                {tasks.map((task) => (
                  <option key={task.id} value={task.id}>
                    {task.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Controls */}
            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={start}
                className="h-10 flex-1 rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 dark:bg-[#efe6cf] dark:text-[#0c1322] dark:hover:bg-[#f6efe0]"
              >
                {t("pomodoro.start")}
              </button>
              <button
                type="button"
                onClick={reset}
                aria-label={t("pomodoro.reset")}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-background/50 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {sessionsToday > 0 && (
              <p className="mt-3 text-center text-[10px] text-muted-foreground/70">
                {sessionsToday === 1
                  ? t("pomodoro.sessionsOne")
                  : t("pomodoro.sessionsMany", { count: sessionsToday })}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default PomodoroPage;
