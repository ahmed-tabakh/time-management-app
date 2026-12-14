// frontend/src/pages/LessonsPage.jsx
import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Minimize2 } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
import { LESSONS } from "../components/lessons/lessonsData";
import SmartGoalsPlayground from "../components/lessons/SmartGoalsPlayground";
import EisenhowerPlayground from "../components/lessons/EisenhowerPlayground";
import TimeBlockingPlayground from "../components/lessons/TimeBlockingPlayground";
import PomodoroPlayground from "../components/lessons/PomodoroPlayground";
import ProductivityTips from "../components/lessons/ProductivityTips";
import {
  SmartVisual,
  EisenhowerVisual,
  TimeBlockingVisual,
  PomodoroVisual,
} from "../components/lessons/lessonVisuals";

const BENTO_VISUALS = {
  smart: SmartVisual,
  eisenhower: EisenhowerVisual,
  timeblocking: TimeBlockingVisual,
  pomodoro: PomodoroVisual,
};

const PLAYGROUNDS = {
  smart: SmartGoalsPlayground,
  eisenhower: EisenhowerPlayground,
  timeblocking: TimeBlockingPlayground,
  pomodoro: PomodoroPlayground,
};

function LessonsPage() {
  const { t, isRTL } = useLanguage();
  const [openLesson, setOpenLesson] = useState(null);

  const activeIndex = LESSONS.findIndex((lesson) => lesson.id === openLesson);
  const activeLesson = activeIndex >= 0 ? LESSONS[activeIndex] : null;
  const ActiveIcon = activeLesson?.icon;
  const Playground = openLesson ? PLAYGROUNDS[openLesson] : null;

  const stepLesson = (delta) => {
    const nextIndex = activeIndex + delta;
    if (nextIndex < 0 || nextIndex >= LESSONS.length) return;
    setOpenLesson(LESSONS[nextIndex].id);
  };

  useEffect(() => {
    if (!openLesson) return;
    const handleKey = (event) => {
      if (event.key === "Escape") setOpenLesson(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [openLesson]);

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("lessons.title")}</h1>
          <p className="text-muted-foreground mt-1">
            {t("lessons.subtitle")}
          </p>
        </div>
      </div>

      {/* Bento showcase / in-place playground */}
      <div className="rounded-3xl border border-border/50 bg-card/45 p-4 backdrop-blur-sm dark:bg-card/40 md:p-5">
        {!openLesson ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {LESSONS.map((lesson) => {
              const Icon = lesson.icon;
              const Visual = BENTO_VISUALS[lesson.id];
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setOpenLesson(lesson.id)}
                  className="group flex items-center justify-between gap-4 rounded-2xl border border-border/60 bg-card/90 p-5 text-start shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/50 hover:shadow-lg dark:bg-card/85 dark:hover:border-[#efe6cf]/40 md:p-6"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <h2 className="truncate text-base font-bold tracking-tight">{t(lesson.titleKey)}</h2>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">{t(lesson.shortKey)}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 opacity-80 dark:text-[#efe6cf]">
                      {t("lessons.explore")}
                      {isRTL ? (
                        <ChevronLeft className="h-3 w-3 transition-transform duration-300 group-hover:-translate-x-0.5" />
                      ) : (
                        <ChevronRight className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5" />
                      )}
                    </span>
                  </div>
                  <Visual />
                </button>
              );
            })}
          </div>
        ) : (
          <div className="animate-lesson-pop rounded-2xl border border-amber-400/70 bg-card p-6 shadow-[0_0_24px_rgba(245,158,11,0.14)] dark:border-[#efe6cf]/60 dark:bg-card/95 dark:shadow-[0_0_24px_rgba(239,230,207,0.14)] md:p-7">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf]">
                  <ActiveIcon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold tracking-tight">{t(activeLesson.titleKey)}</h2>
                  <p className="text-xs text-muted-foreground">{t(activeLesson.shortKey)}</p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {activeIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => stepLesson(-1)}
                    aria-label={t("lessons.previous")}
                    title={t("lessons.previous")}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground dark:border-slate-700/70 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-700/80"
                  >
                    {isRTL ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                  </button>
                )}
                {activeIndex < LESSONS.length - 1 && (
                  <button
                    type="button"
                    onClick={() => stepLesson(1)}
                    aria-label={t("lessons.next")}
                    title={t("lessons.next")}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground dark:border-slate-700/70 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-700/80"
                  >
                    {isRTL ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpenLesson(null)}
                  aria-label={t("lessons.collapseAria")}
                  title={t("lessons.collapseAria")}
                  className="ms-1 flex h-8 items-center gap-1.5 rounded-lg border border-border/60 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground dark:border-slate-700/70 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-700/80"
                >
                  <Minimize2 className="h-3.5 w-3.5" />
                  {t("lessons.collapse")}
                </button>
              </div>
            </div>

            <div key={openLesson} className="animate-lesson-enter">
              <Playground />
            </div>
          </div>
        )}
      </div>

      <ProductivityTips />
    </div>
  );
}

export default LessonsPage;
