import React, { createContext, useContext } from 'react';
import { usePomodoroStore } from '../store/pomodoroStore';
import { playChime, primeAudio } from '../lib/chime';

const MODE_TO_STORE = { focus: 'work', short: 'shortBreak', long: 'longBreak' };
const STORE_TO_MODE = { work: 'focus', shortBreak: 'short', longBreak: 'long' };

const clampMinutes = (value, fallback) =>
  Math.min(180, Math.max(1, parseInt(value, 10) || fallback));

const PomodoroContext = createContext(null);

export function PomodoroProvider({ children }) {
  const store = usePomodoroStore();

  const mode = STORE_TO_MODE[store.mode] || 'focus';
  const timeLeft = store.minutes * 60 + store.seconds;
  const durations = {
    focus: store.workMinutes,
    short: store.shortBreakMinutes,
    long: store.longBreakMinutes,
  };
  const totalDuration = durations[mode] * 60;
  const isRunning = store.isActive;

  const start = () => {
    if (!store.isActive) store.toggleTimer();
  };

  const pause = () => {
    if (store.isActive) store.toggleTimer();
  };

  const reset = () => {
    store.resetTimer();
  };

  const switchMode = (next) => {
    const storeMode = MODE_TO_STORE[next];
    if (!storeMode) return;
    store.switchMode(storeMode);
  };

  const setSelectedTask = (id, title) => {
    if (id == null || id === '') {
      store.clearActiveTask();
    } else {
      store.setActiveTask(id, null, title ?? null);
    }
  };

  const updateSettings = ({ durations: nextDurations, soundPreset, volume }) => {
    store.saveSettings({
      work:
        nextDurations?.focus === undefined
          ? undefined
          : clampMinutes(nextDurations.focus, store.workMinutes),
      shortBreak:
        nextDurations?.short === undefined
          ? undefined
          : clampMinutes(nextDurations.short, store.shortBreakMinutes),
      longBreak:
        nextDurations?.long === undefined
          ? undefined
          : clampMinutes(nextDurations.long, store.longBreakMinutes),
      soundType: soundPreset,
      soundVolume:
        volume === undefined ? undefined : Math.min(1, Math.max(0, volume / 100)),
    });
  };

  const previewSound = (preset, overrideVolume) => {
    primeAudio();
    const volume =
      overrideVolume === undefined
        ? store.soundVolume
        : Math.min(1, Math.max(0, overrideVolume / 100));
    if (volume <= 0) return;
    playChime({
      soundType: preset || store.soundType,
      volume,
      kind: 'work',
    });
  };

  const value = {
    mode,
    timeLeft,
    totalDuration,
    isRunning,
    selectedTaskId: store.activeTaskId,
    selectedTaskTitle: store.activeTaskTitle,
    sessionsToday: store.sessionsToday,
    durations,
    soundPreset: store.soundType,
    volume: Math.round(store.soundVolume * 100),
    updateSettings,
    previewSound,
    start,
    pause,
    reset,
    switchMode,
    setSelectedTask,
  };

  return <PomodoroContext.Provider value={value}>{children}</PomodoroContext.Provider>;
}

export function usePomodoro() {
  const context = useContext(PomodoroContext);
  if (!context) {
    throw new Error('usePomodoro must be used within a PomodoroProvider');
  }
  return context;
}
