// frontend/src/components/lessons/TimeBlockingPlayground.jsx
import React, { useState } from "react";
import { Clock, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "../../context/LanguageContext";
import { TIME_SLOTS, SAMPLE_BLOCKS } from "./lessonsData";

function TimeBlockingPlayground() {
  const { t } = useLanguage();
  const [assignments, setAssignments] = useState({});

  const assignedIds = Object.values(assignments).map((b) => b.id);
  const remaining = SAMPLE_BLOCKS.filter((b) => !assignedIds.includes(b.id));

  const assignTask = (block) => {
    const nextSlot = TIME_SLOTS.find((s) => !assignments[s.id]);
    if (!nextSlot) return;
    const updated = { ...assignments, [nextSlot.id]: block };
    setAssignments(updated);
  };

  const removeSlot = (slotId) => {
    setAssignments((prev) => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{t("lessons.timeblocking.heading")}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {t("lessons.timeblocking.hint")}
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("lessons.timeblocking.unscheduled", { count: remaining.length })}
          </div>
          {remaining.length > 0 ? (
            remaining.map((block) => (
              <button
                key={block.id}
                type="button"
                onClick={() => assignTask(block)}
                className="w-full text-start rounded-xl border border-border/60 bg-secondary/50 hover:bg-secondary hover:border-primary/50 px-4 py-3 transition-all duration-200 hover:-translate-y-0.5 flex items-center justify-between gap-2 group"
              >
                <div>
                  <div className="text-sm font-semibold text-foreground">{t(block.titleKey)}</div>
                  <span
                    className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${block.badge}`}
                  >
                    {t(block.tagKey)}
                  </span>
                </div>
                <span className="text-xs font-semibold text-primary opacity-80 group-hover:translate-x-0.5 transition-transform">
                  {t("lessons.timeblocking.slot")}
                </span>
              </button>
            ))
          ) : (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 p-4 text-sm text-emerald-800 dark:text-emerald-200 animate-lesson-enter">
              {t("lessons.timeblocking.dayClean")}
            </div>
          )}
        </div>

        {Object.keys(assignments).length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setAssignments({})}
            className="gap-1.5 text-muted-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t("lessons.timeblocking.clear")}
          </Button>
        )}
      </div>

      <div className="lg:col-span-7 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {t("lessons.timeblocking.scheduleHeading")}
        </div>
        <div className="space-y-3">
          {TIME_SLOTS.map((slot) => {
            const filled = assignments[slot.id];
            return (
              <div
                key={slot.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-border/60 bg-background/60 p-3.5 transition-colors duration-200"
              >
                <div className="sm:w-36 shrink-0">
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    <span dir="ltr">{slot.time}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{t(slot.labelKey)}</div>
                </div>
                <div className="flex-1">
                  {filled ? (
                    <button
                      type="button"
                      onClick={() => removeSlot(slot.id)}
                      className="group flex w-full items-center justify-between gap-3 rounded-lg border border-border/60 bg-background/70 px-3.5 py-2.5 text-start transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md animate-lesson-pop"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className={`h-7 w-1 shrink-0 rounded-full ${filled.accent}`} />
                        <span className="truncate text-sm font-semibold text-foreground">
                          {t(filled.titleKey)}
                        </span>
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground transition-colors group-hover:text-foreground">
                        {t("lessons.timeblocking.remove")}
                      </span>
                    </button>
                  ) : (
                    <div className="rounded-lg border border-dashed border-border px-3.5 py-2.5 text-xs text-muted-foreground">
                      {t("lessons.timeblocking.openSlot")}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default TimeBlockingPlayground;
