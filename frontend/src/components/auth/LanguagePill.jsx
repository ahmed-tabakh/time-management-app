import React from "react";
import { useLanguage } from "../../context/LanguageContext";

function LanguagePill() {
  const { lang, setLang, t } = useLanguage();

  const option = (value, label, titleKey) => {
    const active = lang === value;
    return (
      <button
        type="button"
        onClick={() => setLang(value)}
        aria-pressed={active}
        aria-label={t(titleKey)}
        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
          active
            ? "bg-amber-500/15 text-amber-800 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf]"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="fixed end-4 top-4 z-20 inline-flex items-center gap-0.5 rounded-full border border-border/60 bg-card/80 p-0.5 shadow-sm backdrop-blur-md">
      {option("en", "EN", "lang.switchToEn")}
      {option("ar", "العربية", "lang.switchToAr")}
    </div>
  );
}

export default LanguagePill;
