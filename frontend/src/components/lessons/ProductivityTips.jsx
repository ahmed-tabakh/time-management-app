// frontend/src/components/lessons/ProductivityTips.jsx
import React, { useState } from "react";
import { Minimize2 } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { PRODUCTIVITY_TIPS } from "./lessonsData";

function ProductivityTips() {
  const { t } = useLanguage();
  const [activeTipId, setActiveTipId] = useState(null);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold tracking-tight">{t("lessons.generalTips")}</h2>
      </div>
      <div className="flex flex-col gap-2 rounded-2xl border border-border/60 bg-card/60 p-1.5 backdrop-blur-md dark:bg-card/55 md:flex-row md:gap-1.5">
        {PRODUCTIVITY_TIPS.map((tip) => {
          const Icon = tip.icon;
          const isActive = activeTipId === tip.id;
          return (
            <button
              key={tip.id}
              type="button"
              onClick={() => setActiveTipId(isActive ? null : tip.id)}
              aria-expanded={isActive}
              className={`flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl text-start transition-all duration-500 ease-out ${
                isActive
                  ? "border border-amber-400/70 bg-card p-4 shadow-[0_0_24px_rgba(245,158,11,0.14)] dark:border-[#efe6cf]/60 dark:bg-card/95 dark:shadow-[0_0_24px_rgba(239,230,207,0.14)] md:flex-[2.6] md:p-5"
                  : "border border-transparent bg-transparent p-4 hover:bg-muted/50 dark:hover:bg-white/5 md:flex-1 md:p-5"
              }`}
            >
              {isActive ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary dark:bg-[#efe6cf]/15 dark:text-[#efe6cf]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="font-bold text-sm text-foreground">{t(tip.titleKey)}</h3>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tip.categoryClass}`}
                      >
                        {t(tip.categoryKey)}
                      </span>
                    </div>
                    <Minimize2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </div>
                  <div className="mt-3 space-y-1.5 text-xs leading-relaxed text-muted-foreground animate-lesson-enter md:text-sm">
                    <p>
                      <span className="font-semibold text-foreground">{t("lessons.tip.why")}</span>{" "}
                      {t(tip.whyKey)}
                    </p>
                    <p>
                      <span className="font-semibold text-foreground">{t("lessons.tip.example")}</span>{" "}
                      {t(tip.exampleKey)}
                    </p>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-start gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="font-semibold text-sm text-foreground">{t(tip.titleKey)}</h3>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${tip.categoryClass}`}
                  >
                    {t(tip.categoryKey)}
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ProductivityTips;
