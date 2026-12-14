// frontend/src/components/lessons/EisenhowerPlayground.jsx
import React, { useState } from "react";
import { Check, X, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "../../context/LanguageContext";
import { QUADRANTS, MATRIX_QUIZ } from "./lessonsData";

function EisenhowerPlayground() {
  const { t, isRTL } = useLanguage();
  const [selectedQuad, setSelectedQuad] = useState("DO_FIRST");
  const [quizIndex, setQuizIndex] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);

  const currentQ = MATRIX_QUIZ[quizIndex];
  const isCorrect = picked === currentQ.answer;
  const activeQuad = QUADRANTS.find((q) => q.id === selectedQuad) || QUADRANTS[0];

  const handleAnswer = (quadId) => {
    if (picked) return;
    setPicked(quadId);
    setSelectedQuad(quadId);
    if (quadId === currentQ.answer) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (quizIndex < MATRIX_QUIZ.length - 1) {
      setQuizIndex((i) => i + 1);
      setPicked(null);
    } else {
      setQuizIndex(0);
      setPicked(null);
      setScore(0);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">{t("lessons.eisenhower.heading")}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {t("lessons.eisenhower.hint")}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {QUADRANTS.map((quad) => {
            const Icon = quad.icon;
            const isSelected = selectedQuad === quad.id;
            return (
              <button
                key={quad.id}
                type="button"
                onClick={() => setSelectedQuad(quad.id)}
                className={`text-start rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${quad.cardStyle} ${
                  isSelected ? "ring-2 ring-primary/30 shadow-sm" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-base">{t(quad.titleKey)}</div>
                    <div className="text-xs opacity-80 mt-0.5">{t(quad.subtitleKey)}</div>
                  </div>
                  <Icon className={`h-5 w-5 shrink-0 ${quad.iconColor}`} />
                </div>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm">
          <span className="font-semibold text-foreground">{t(activeQuad.titleKey)}: </span>
          <span className="text-muted-foreground">{t(activeQuad.tipKey)}</span>
        </div>
      </div>

      <div className="lg:col-span-5 rounded-xl border border-border/60 bg-background/60 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base">{t("lessons.eisenhower.tryIt")}</h3>
          <span className="text-xs font-medium text-muted-foreground">
            {t("lessons.eisenhower.progress", {
              current: quizIndex + 1,
              total: MATRIX_QUIZ.length,
              score,
            })}
          </span>
        </div>

        <div
          key={`task-${quizIndex}`}
          className="rounded-xl border border-dashed border-primary/30 bg-card p-4 shadow-sm animate-lesson-pop"
        >
          <p className="font-medium text-sm text-foreground">{t(currentQ.taskKey)}</p>
          <p className="text-xs text-muted-foreground mt-1">{t("lessons.eisenhower.whichQuadrant")}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {QUADRANTS.map((quad) => {
            const isPicked = picked === quad.id;
            const isRightAnswer = picked && quad.id === currentQ.answer;
            let btnClass =
              "bg-secondary/60 hover:bg-secondary border-border text-foreground";
            if (isRightAnswer) {
              btnClass =
                "bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300";
            } else if (isPicked && !isCorrect) {
              btnClass =
                "bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300";
            }

            return (
              <button
                key={quad.id}
                type="button"
                onClick={() => handleAnswer(quad.id)}
                disabled={Boolean(picked)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-1 ${btnClass}`}
              >
                {isRightAnswer && <Check className="h-3.5 w-3.5" />}
                {isPicked && !isCorrect && <X className="h-3.5 w-3.5" />}
                {quad.shortKey ? t(quad.shortKey) : t(quad.titleKey)}
              </button>
            );
          })}
        </div>

        {picked && (
          <div
            key={`feedback-${quizIndex}-${picked}`}
            className={`rounded-lg border p-3 text-xs leading-relaxed animate-lesson-pop ${
              isCorrect
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-800 dark:text-emerald-200"
                : "bg-amber-500/15 border-amber-500/30 text-amber-900 dark:text-amber-200"
            }`}
          >
            <div className="font-semibold mb-0.5">
              {isCorrect ? t("lessons.eisenhower.spotOn") : t("lessons.eisenhower.notQuite")}
            </div>
            {t(currentQ.reasonKey)}
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          {picked ? (
            <Button type="button" variant="outline" size="sm" onClick={handleNext} className="gap-1">
              {quizIndex < MATRIX_QUIZ.length - 1
                ? t("lessons.eisenhower.nextTask")
                : t("lessons.eisenhower.playAgain")}
              {isRTL ? (
                <ChevronLeft className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </Button>
          ) : (
            <span className="text-xs text-muted-foreground">
              {t("lessons.eisenhower.pickQuadrant")}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default EisenhowerPlayground;
