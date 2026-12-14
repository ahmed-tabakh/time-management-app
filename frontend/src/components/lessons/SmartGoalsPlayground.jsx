// frontend/src/components/lessons/SmartGoalsPlayground.jsx
import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "../../context/LanguageContext";
import { SMART_STEPS } from "./lessonsData";

function SmartGoalsPlayground() {
  const { t } = useLanguage();
  const [activeKeys, setActiveKeys] = useState(["S"]);
  const [selectedKey, setSelectedKey] = useState("S");

  const toggleKey = (key) => {
    setSelectedKey(key);
    setActiveKeys((prev) => {
      const next = prev.includes(key)
        ? prev.length > 1
          ? prev.filter((k) => k !== key)
          : prev
        : [...prev, key];
      return next;
    });
  };

  const activeStep = SMART_STEPS.find((s) => s.key === selectedKey) || SMART_STEPS[0];
  const orderedActive = SMART_STEPS.filter((s) => activeKeys.includes(s.key));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{t("lessons.smart.transformer")}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {t("lessons.smart.transformerHint")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SMART_STEPS.map((step) => {
            const isOn = activeKeys.includes(step.key);
            const isFocused = selectedKey === step.key;
            return (
              <button
                key={step.key}
                type="button"
                onClick={() => toggleKey(step.key)}
                className={`px-3.5 py-2 rounded-xl border text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 ${
                  isOn
                    ? `${step.pillActive} shadow-sm scale-[1.02]`
                    : "bg-secondary/60 text-foreground border-border hover:border-primary/50"
                } ${isFocused ? "ring-2 ring-primary/30" : ""}`}
              >
                <span className="font-bold">{step.key}</span>
                <span className="text-xs opacity-90">{t(step.labelKey)}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-border/60 bg-background/60 p-3.5">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <span>{t("lessons.smart.goalStrength")}</span>
            <span className="tabular-nums text-foreground">{orderedActive.length}/5</span>
          </div>
          <div className="flex gap-1">
            {SMART_STEPS.map((step, idx) => (
              <span
                key={step.key}
                className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                  idx < orderedActive.length
                    ? "bg-amber-500 dark:bg-[#efe6cf]"
                    : "bg-muted"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-secondary/40 p-4 transition-all duration-200">
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 rounded-md text-xs font-bold border ${activeStep.color}`}>
              {activeStep.key} — {t(activeStep.labelKey)}
            </span>
          </div>
          <p className="text-sm text-foreground/90 leading-relaxed">{t(activeStep.descKey)}</p>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/15 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400 mb-1">
            {t("lessons.smart.before")}
          </div>
          <p className="text-base font-medium text-muted-foreground line-through decoration-rose-400/60">
            &ldquo;{t("lessons.smart.beforeText")}&rdquo;
          </p>
        </div>

        <div className="rounded-xl border border-primary/30 bg-background/70 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              {t("lessons.smart.after", { count: orderedActive.length })}
            </span>
            {orderedActive.length === 5 && (
              <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20 animate-lesson-pop">
                {t("lessons.smart.complete")}
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap gap-2 items-center min-h-[76px] text-base leading-relaxed">
            {orderedActive.map((step) => (
              <span
                key={step.key}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium animate-lesson-pop ${step.color}`}
              >
                <span className="text-[11px] font-bold opacity-75">{step.key}</span>
                {t(step.phraseKey)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default SmartGoalsPlayground;
