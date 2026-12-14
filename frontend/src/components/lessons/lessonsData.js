// frontend/src/components/lessons/lessonsData.js
import {
  Target,
  LayoutGrid,
  CalendarClock,
  Timer,
  AlertCircle,
  Calendar,
  Users,
  Trash2,
  Zap,
  BellOff,
  Flame,
} from "lucide-react";

export const LESSONS = [
  { id: "smart", titleKey: "lessons.smart.title", icon: Target, shortKey: "lessons.smart.short" },
  {
    id: "eisenhower",
    titleKey: "lessons.eisenhower.title",
    icon: LayoutGrid,
    shortKey: "lessons.eisenhower.short",
  },
  {
    id: "timeblocking",
    titleKey: "lessons.timeblocking.title",
    icon: CalendarClock,
    shortKey: "lessons.timeblocking.short",
  },
  {
    id: "pomodoro",
    titleKey: "lessons.pomodoro.title",
    icon: Timer,
    shortKey: "lessons.pomodoro.short",
  },
];

export const SMART_STEPS = [
  {
    key: "S",
    labelKey: "lessons.smart.specific",
    color: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    pillActive: "bg-sky-500 text-white border-sky-500",
    phraseKey: "lessons.smart.phraseSpecific",
    descKey: "lessons.smart.descSpecific",
  },
  {
    key: "M",
    labelKey: "lessons.smart.measurable",
    color: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    pillActive: "bg-emerald-500 text-white border-emerald-500",
    phraseKey: "lessons.smart.phraseMeasurable",
    descKey: "lessons.smart.descMeasurable",
  },
  {
    key: "A",
    labelKey: "lessons.smart.achievable",
    color: "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30",
    pillActive: "bg-violet-500 text-white border-violet-500",
    phraseKey: "lessons.smart.phraseAchievable",
    descKey: "lessons.smart.descAchievable",
  },
  {
    key: "R",
    labelKey: "lessons.smart.relevant",
    color: "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30",
    pillActive: "bg-amber-500 text-white border-amber-500",
    phraseKey: "lessons.smart.phraseRelevant",
    descKey: "lessons.smart.descRelevant",
  },
  {
    key: "T",
    labelKey: "lessons.smart.timeBound",
    color: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
    pillActive: "bg-rose-500 text-white border-rose-500",
    phraseKey: "lessons.smart.phraseTimeBound",
    descKey: "lessons.smart.descTimeBound",
  },
];

export const QUADRANTS = [
  {
    id: "DO_FIRST",
    shortKey: "lessons.eisenhower.doFirstShort",
    titleKey: "lessons.eisenhower.doFirstTitle",
    subtitleKey: "lessons.eisenhower.doFirstSub",
    tipKey: "lessons.eisenhower.doFirstTip",
    icon: AlertCircle,
    cardStyle:
      "bg-rose-500/15 hover:bg-rose-500/20 border-rose-500/30 text-rose-950 dark:text-rose-100",
    iconColor: "text-rose-600 dark:text-rose-400",
  },
  {
    id: "SCHEDULE",
    shortKey: "lessons.eisenhower.scheduleShort",
    titleKey: "lessons.eisenhower.scheduleTitle",
    subtitleKey: "lessons.eisenhower.scheduleSub",
    tipKey: "lessons.eisenhower.scheduleTip",
    icon: Calendar,
    cardStyle:
      "bg-sky-500/15 hover:bg-sky-500/20 border-sky-500/30 text-sky-950 dark:text-sky-100",
    iconColor: "text-sky-600 dark:text-sky-400",
  },
  {
    id: "DELEGATE",
    shortKey: "lessons.eisenhower.delegateShort",
    titleKey: "lessons.eisenhower.delegateTitle",
    subtitleKey: "lessons.eisenhower.delegateSub",
    tipKey: "lessons.eisenhower.delegateTip",
    icon: Users,
    cardStyle:
      "bg-amber-500/15 hover:bg-amber-500/20 border-amber-500/30 text-amber-950 dark:text-amber-100",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
  {
    id: "ELIMINATE",
    shortKey: "lessons.eisenhower.eliminateShort",
    titleKey: "lessons.eisenhower.eliminateTitle",
    subtitleKey: "lessons.eisenhower.eliminateSub",
    tipKey: "lessons.eisenhower.eliminateTip",
    icon: Trash2,
    cardStyle:
      "bg-slate-500/15 hover:bg-slate-500/20 border-slate-500/30 text-slate-900 dark:text-slate-100",
    iconColor: "text-slate-600 dark:text-slate-400",
  },
];

export const MATRIX_QUIZ = [
  {
    taskKey: "lessons.eisenhower.quiz1Task",
    answer: "DO_FIRST",
    reasonKey: "lessons.eisenhower.quiz1Reason",
  },
  {
    taskKey: "lessons.eisenhower.quiz2Task",
    answer: "SCHEDULE",
    reasonKey: "lessons.eisenhower.quiz2Reason",
  },
  {
    taskKey: "lessons.eisenhower.quiz3Task",
    answer: "DELEGATE",
    reasonKey: "lessons.eisenhower.quiz3Reason",
  },
  {
    taskKey: "lessons.eisenhower.quiz4Task",
    answer: "ELIMINATE",
    reasonKey: "lessons.eisenhower.quiz4Reason",
  },
];

export const TIME_SLOTS = [
  { id: "09:00", time: "09:00 – 11:00", labelKey: "lessons.timeblocking.slotPeak" },
  { id: "11:30", time: "11:30 – 12:30", labelKey: "lessons.timeblocking.slotMidday" },
  { id: "14:00", time: "14:00 – 15:00", labelKey: "lessons.timeblocking.slotAfternoon" },
];

export const SAMPLE_BLOCKS = [
  {
    id: "deep",
    titleKey: "lessons.timeblocking.blockDeepTitle",
    tagKey: "lessons.timeblocking.blockDeepTag",
    badge: "bg-primary/15 text-primary border-primary/30",
    accent: "bg-amber-500 dark:bg-[#efe6cf]",
  },
  {
    id: "study",
    titleKey: "lessons.timeblocking.blockStudyTitle",
    tagKey: "lessons.timeblocking.blockStudyTag",
    badge: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    accent: "bg-sky-500",
  },
  {
    id: "admin",
    titleKey: "lessons.timeblocking.blockAdminTitle",
    tagKey: "lessons.timeblocking.blockAdminTag",
    badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    accent: "bg-emerald-500",
  },
];

export const RHYTHM_PRESETS = [
  { id: "25/5", label: "25m / 5m", focus: 25, short: 5, long: 15 },
  { id: "45/10", label: "45m / 10m", focus: 45, short: 10, long: 20 },
  { id: "60/15", label: "60m / 15m", focus: 60, short: 15, long: 30 },
];

export const POMODORO_PHASES = [
  {
    key: "focus-1",
    labelKey: "pomodoro.focus",
    type: "focus",
    descKey: "lessons.pomodoro.phaseFocus1",
  },
  {
    key: "short-1",
    labelKey: "pomodoro.short",
    type: "short",
    descKey: "lessons.pomodoro.phaseShort",
  },
  {
    key: "focus-2",
    labelKey: "pomodoro.focus",
    type: "focus",
    descKey: "lessons.pomodoro.phaseFocus2",
  },
  {
    key: "long-1",
    labelKey: "pomodoro.long",
    type: "long",
    descKey: "lessons.pomodoro.phaseLong",
  },
];

export const PRODUCTIVITY_TIPS = [
  {
    id: "multitasking",
    titleKey: "lessons.tip.multitaskingTitle",
    categoryKey: "lessons.tip.multitaskingCategory",
    categoryClass:
      "bg-amber-500/15 text-amber-800 border-amber-500/30 dark:text-amber-200",
    whyKey: "lessons.tip.multitaskingWhy",
    exampleKey: "lessons.tip.multitaskingExample",
    icon: Target,
  },
  {
    id: "frog",
    titleKey: "lessons.tip.frogTitle",
    categoryKey: "lessons.tip.frogCategory",
    categoryClass:
      "bg-rose-500/15 text-rose-700 border-rose-500/30 dark:text-rose-200",
    whyKey: "lessons.tip.frogWhy",
    exampleKey: "lessons.tip.frogExample",
    icon: Flame,
  },
  {
    id: "two-minute",
    titleKey: "lessons.tip.twoMinuteTitle",
    categoryKey: "lessons.tip.twoMinuteCategory",
    categoryClass:
      "bg-sky-500/15 text-sky-700 border-sky-500/30 dark:text-sky-200",
    whyKey: "lessons.tip.twoMinuteWhy",
    exampleKey: "lessons.tip.twoMinuteExample",
    icon: Zap,
  },
  {
    id: "distractions",
    titleKey: "lessons.tip.distractionsTitle",
    categoryKey: "lessons.tip.distractionsCategory",
    categoryClass:
      "bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-200",
    whyKey: "lessons.tip.distractionsWhy",
    exampleKey: "lessons.tip.distractionsExample",
    icon: BellOff,
  },
];
