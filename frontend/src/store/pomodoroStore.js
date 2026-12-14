import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { api } from "../lib/api";
import { playChime, primeAudio } from "../lib/chime";

const LEGACY_SETTINGS_KEY = "pomodoroSettings";
const SESSIONS_KEY = "pomodoroSessionsToday";

const clampVolume = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0.7;
  return Math.min(1, Math.max(0, numeric));
};

// One-time fallback: older builds wrote settings under a separate key before
// zustand `persist` owned them. Read it only to seed first-run defaults; the
// persisted store takes over from then on.
const readLegacySettings = () => {
  try {
    const saved = localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        work: parseInt(parsed.work, 10) || 25,
        shortBreak: parseInt(parsed.shortBreak, 10) || 5,
        longBreak: parseInt(parsed.longBreak, 10) || 15,
        soundType: typeof parsed.soundType === "string" ? parsed.soundType : "chime",
        soundVolume:
          parsed.soundVolume === undefined ? 0.7 : clampVolume(parsed.soundVolume),
      };
    }
  } catch {
    // ignore malformed legacy settings
  }
  return { work: 25, shortBreak: 5, longBreak: 15, soundType: "chime", soundVolume: 0.7 };
};

const todayKey = () => new Date().toISOString().slice(0, 10);

const readSessionsToday = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSIONS_KEY));
    if (saved && saved.date === todayKey()) return saved.count || 0;
  } catch {
    // ignore storage errors
  }
  return 0;
};

const writeSessionsToday = (count) => {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify({ date: todayKey(), count }));
  } catch {
    // ignore storage errors
  }
};

const legacy = readLegacySettings();

let intervalRef = null; // Keep intervalRef outside the store, manage it via actions

export const usePomodoroStore = create(
  persist(
    (set, get) => ({
      // Settings (durable, persisted below)
      workMinutes: legacy.work,
      shortBreakMinutes: legacy.shortBreak,
      longBreakMinutes: legacy.longBreak,
      soundType: legacy.soundType,
      soundVolume: legacy.soundVolume,

      // Timer State (volatile, not persisted across browser close, but across navigation)
      minutes: legacy.work, // Initialize with work duration
      seconds: 0,
      isActive: false,
      mode: "work", // work, shortBreak, longBreak

      // Completed focus sessions today (separate daily key, not part of persist)
      sessionsToday: readSessionsToday(),

      // Optional task/scheduled task linking for the current/next work session
      activeTaskId: null, // Task ID from /api/tasks/
      activeScheduledTaskId: null, // ScheduledTask ID from /api/scheduled-tasks/
      activeTaskTitle: null, // Display label for the linked task

      // Actions
      _tick: () => {
        if (get().seconds > 0) {
          set((state) => ({ seconds: state.seconds - 1 }));
        } else if (get().minutes > 0) {
          set((state) => ({ minutes: state.minutes - 1, seconds: 59 }));
        } else {
          get()._stopInterval(); // Stop before handling end
          get().handleTimerEnd();
        }
      },

      _startInterval: () => {
        if (intervalRef) clearInterval(intervalRef); // Clear any existing interval
        intervalRef = setInterval(get()._tick, 1000);
      },

      _stopInterval: () => {
        if (intervalRef) {
          clearInterval(intervalRef);
          intervalRef = null;
        }
      },

      toggleTimer: () => {
        if (get().isActive) {
          get()._stopInterval();
        } else {
          // The click is a user gesture: unlock audio now so the completion
          // chime can play later even if the user has navigated away.
          primeAudio();
          get()._startInterval();
        }
        set((state) => ({ isActive: !state.isActive }));
      },

      resetTimer: () => {
        get()._stopInterval();
        const currentMode = get().mode;
        let newMinutes;
        if (currentMode === "shortBreak") {
          newMinutes = get().shortBreakMinutes;
        } else if (currentMode === "longBreak") {
          newMinutes = get().longBreakMinutes;
        } else {
          newMinutes = get().workMinutes;
        }
        set({
          isActive: false,
          minutes: newMinutes,
          seconds: 0,
        });
      },

      switchMode: (newMode) => {
        get()._stopInterval();
        let newMinutes;
        if (newMode === "shortBreak") {
          newMinutes = get().shortBreakMinutes;
        } else if (newMode === "longBreak") {
          newMinutes = get().longBreakMinutes;
        } else {
          newMinutes = get().workMinutes;
        }
        set({
          isActive: false,
          mode: newMode,
          minutes: newMinutes,
          seconds: 0,
        });
      },

      // Set the task/scheduled task to link with the next completed work session
      setActiveTask: (taskId, scheduledTaskId = null, title = null) => {
        set({
          activeTaskId: taskId,
          activeScheduledTaskId: scheduledTaskId,
          activeTaskTitle: title,
        });
      },

      clearActiveTask: () => {
        set({ activeTaskId: null, activeScheduledTaskId: null, activeTaskTitle: null });
      },

      handleTimerEnd: async () => {
        const { mode, workMinutes, activeTaskId, activeScheduledTaskId, soundType, soundVolume } =
          get();

        // The store owns the timer, so this fires even when the user is on
        // another page and the Pomodoro component is unmounted.
        playChime({
          soundType,
          volume: soundVolume,
          kind: mode === "work" ? "work" : "break",
        });

        // If a work session just completed, persist it to the backend
        if (mode === "work") {
          try {
            const durationMinutes = workMinutes; // The configured work duration
            await api.post("/pomodoro/", {
              duration_minutes: durationMinutes,
              task: activeTaskId,
              scheduled_task: activeScheduledTaskId,
            });
          } catch (error) {
            console.error("Failed to save Pomodoro session:", error);
            // Don't throw - the timer should continue working even if save fails
          }

          const sessionsToday = readSessionsToday() + 1;
          writeSessionsToday(sessionsToday);
          set({
            sessionsToday,
            activeTaskId: null,
            activeScheduledTaskId: null,
            activeTaskTitle: null,
          });

          if (sessionsToday % 4 === 0) {
            get().switchMode("longBreak");
          } else {
            get().switchMode("shortBreak");
          }
        } else {
          // Break session ended
          get().switchMode("work");
        }
      },

      saveSettings: (newSettings) => {
        const nextSettings = {
          work: newSettings.work ?? get().workMinutes,
          shortBreak: newSettings.shortBreak ?? get().shortBreakMinutes,
          longBreak: newSettings.longBreak ?? get().longBreakMinutes,
          soundType: newSettings.soundType ?? get().soundType,
          soundVolume:
            newSettings.soundVolume === undefined
              ? get().soundVolume
              : clampVolume(newSettings.soundVolume),
        };

        set({
          workMinutes: nextSettings.work,
          shortBreakMinutes: nextSettings.shortBreak,
          longBreakMinutes: nextSettings.longBreak,
          soundType: nextSettings.soundType,
          soundVolume: nextSettings.soundVolume,
        });
        // If timer is not active, update current mode display to new settings
        if (!get().isActive) {
          if (get().mode === "work") set({ minutes: nextSettings.work, seconds: 0 });
          else if (get().mode === "shortBreak") set({ minutes: nextSettings.shortBreak, seconds: 0 });
          else if (get().mode === "longBreak") set({ minutes: nextSettings.longBreak, seconds: 0 });
        }
      },
    }),
    {
      name: "pomodoro-timer-storage", // name of the item in the storage (must be unique)
      storage: createJSONStorage(() => localStorage), // (optional) by default, 'localStorage' is used
      partialize: (state) => ({
        // Only persist settings, not the active timer state like minutes, seconds, isActive
        workMinutes: state.workMinutes,
        shortBreakMinutes: state.shortBreakMinutes,
        longBreakMinutes: state.longBreakMinutes,
        soundType: state.soundType,
        soundVolume: state.soundVolume,
      }),
    }
  )
);
