// src/pages/ScheduleWizardPage.jsx
import React, { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import Step2TaskInput from "../components/wizard/Step2TaskInput";
import Step3EisenhowerMatrix from "../components/wizard/Step3EisenhowerMatrix";
import Step4ScheduleBuilder from "../components/wizard/Step4ScheduleBuilder";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { api, toApiError } from "../lib/api";
import { useLanguage } from "../context/LanguageContext";

const STEPS = [
  { number: 1, labelKey: "wizard.stepAddTasks" },
  { number: 2, labelKey: "wizard.stepPrioritize" },
  { number: 3, labelKey: "wizard.stepSchedule" },
];

const SCHEDULE_TYPES = [
  { value: "Weekly", labelKey: "wizard.weekly" },
  { value: "Monthly", labelKey: "wizard.monthly" },
];

function ScheduleWizardPage() {
  const { t, isRTL } = useLanguage();
  const [currentStep, setCurrentStep] = useState(1);
  const [tasks, setTasks] = useState([]);
  const [scheduleType, setScheduleType] = useState("Weekly");
  const [scheduledTasksData, setScheduledTasksData] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  const { toast } = useToast();
  const navigate = useNavigate();

  const handleTasksUpdate = useCallback((updatedTasks) => {
    setTasks(updatedTasks);
  }, []);

  const handleScheduleDataUpdate = useCallback((newScheduleData) => {
    setScheduledTasksData(newScheduleData);
  }, []);

  const handleScheduleTypeChange = (type) => {
    if (type === scheduleType) return;
    setScheduleType(type);
    // A different calendar range invalidates the in-progress schedule.
    setScheduledTasksData({});
  };

  const nextStep = () => {
    if (currentStep < STEPS.length && (currentStep !== 1 || tasks.length > 0)) {
      setCurrentStep((step) => step + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((step) => step - 1);
    }
  };

  const handleFinish = async () => {
    setIsSaving(true);
    try {
      const transformedData = {};
      for (const dateStr in scheduledTasksData) {
        if (Object.hasOwnProperty.call(scheduledTasksData, dateStr)) {
          const instances = scheduledTasksData[dateStr];
          if (!Array.isArray(instances) || instances.length === 0) continue;
          transformedData[dateStr] = instances.map((taskInstance) => ({
            originalId: parseInt(taskInstance.originalId, 10),
            instanceNumber: taskInstance.instanceNumber ?? null,
          }));
        }
      }

      const response = await api.post("/schedule/save/", {
        schedule_data: transformedData,
      });

      toast({
        title: t("wizard.success"),
        description: response.data?.message || t("wizard.savedDescription"),
      });
      navigate("/dashboard");
    } catch (error) {
      console.error("Error saving schedule:", error);
      const errorDetails = toApiError(error).details;
      const errorDetail =
        errorDetails?.schedule_data?.[0] ||
        errorDetails?.detail ||
        errorDetails?.error ||
        toApiError(error).message;
      toast({
        title: t("toast.error"),
        description: t("wizard.saveFailed", {
          error: errorDetail || t("wizard.saveFailedFallback"),
        }),
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <Step2TaskInput tasks={tasks} onTasksUpdate={handleTasksUpdate} />;
      case 2:
        return <Step3EisenhowerMatrix tasks={tasks} onTasksUpdate={handleTasksUpdate} />;
      case 3:
        return (
          <Step4ScheduleBuilder
            tasks={tasks}
            scheduleType={scheduleType}
            initialScheduledTasks={scheduledTasksData}
            onScheduleUpdate={handleScheduleDataUpdate}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-bold tracking-tight">{t("wizard.title")}</h1>
      </div>

      {/* Stepper + schedule range */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {STEPS.map((step, index) => {
            const isCompleted = step.number < currentStep;
            const isActive = step.number === currentStep;

            return (
              <React.Fragment key={step.number}>
                {index > 0 && (
                  <span
                    className={`h-0.5 w-6 rounded-full ${
                      currentStep > index + 1 ? "bg-primary" : "bg-border"
                    }`}
                  />
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isCompleted) setCurrentStep(step.number);
                  }}
                  disabled={!isCompleted && !isActive}
                  className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? "border-primary bg-primary text-primary-foreground shadow-sm dark:border-[#efe6cf]/30 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf] dark:shadow-none dark:hover:bg-[#efe6cf]/20 dark:hover:text-[#efe6cf]"
                      : isCompleted
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300"
                      : "border-transparent text-muted-foreground"
                  } ${isCompleted ? "cursor-pointer" : "cursor-default"}`}
                >
                  {isCompleted ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <span
                      className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
                        isActive
                          ? "bg-primary-foreground/20"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {step.number}
                    </span>
                  )}
                  {t(step.labelKey)}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        {currentStep === 1 && (
          <div className="inline-flex w-fit rounded-full border border-border bg-secondary/60 p-0.5">
            {SCHEDULE_TYPES.map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => handleScheduleTypeChange(type.value)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  scheduleType === type.value
                    ? "bg-primary text-primary-foreground shadow-sm dark:bg-[#efe6cf]/15 dark:text-[#efe6cf] dark:shadow-none dark:hover:bg-[#efe6cf]/20 dark:hover:text-[#efe6cf]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t(type.labelKey)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Step content */}
      <div className="min-h-[420px]">{renderStep()}</div>

      {/* Action bar */}
      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        {currentStep > 1 ? (
          <Button
            type="button"
            variant="outline"
            onClick={prevStep}
            disabled={isSaving}
            className="gap-1.5"
          >
            <span aria-hidden="true">{isRTL ? "→" : "←"}</span> {t("wizard.back")}
          </Button>
        ) : (
          <span />
        )}

        {currentStep < STEPS.length ? (
          <Button
            type="button"
            onClick={nextStep}
            disabled={(currentStep === 1 && tasks.length === 0) || isSaving}
            className="gap-1.5 shadow-sm"
          >
            {currentStep === 1 ? t("wizard.continuePrioritize") : t("wizard.continueSchedule")}
            <span aria-hidden="true">{isRTL ? "←" : "→"}</span>
          </Button>
        ) : (
          <Button
            type="button"
            onClick={handleFinish}
            disabled={isSaving}
            className="gap-1.5 shadow-sm"
          >
            {isSaving ? t("wizard.saving") : t("wizard.finishSave")}
            {!isSaving && <span aria-hidden="true">✓</span>}
          </Button>
        )}
      </div>
    </div>
  );
}

export default ScheduleWizardPage;
