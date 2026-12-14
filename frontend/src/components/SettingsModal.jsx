// src/components/SettingsModal.jsx
import React, { useEffect, useRef, useState } from "react";
import { useTheme } from "./theme-provider";
import { useAuthStore } from "../store/authStore";
import { usePomodoro } from "../context/PomodoroContext";
import { useLanguage } from "../context/LanguageContext";
import { SOUND_OPTIONS } from "../lib/chime";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Circle, Leaf, LogOut, Minus, Monitor, Moon, Sparkles, Star, Sun, Volume2, Waves } from "lucide-react";
import {
  DARK_BACKGROUND_STYLES,
  LIGHT_BACKGROUND_STYLES,
  useBackgroundStyle,
} from "../context/BackgroundContext";

const LIGHT_BG_ICONS = {
  sunbeams: Sun,
  silk: Waves,
  geometry: Circle,
  leaves: Leaf,
  minimal: Minus,
};

const DARK_BG_ICONS = {
  stars: Star,
  aurora: Waves,
  fireflies: Sparkles,
  lunar: Moon,
  minimal: Minus,
};

const THEME_OPTIONS = [
  { value: "light", labelKey: "theme.light", icon: Sun },
  { value: "dark", labelKey: "theme.dark", icon: Moon },
  { value: "system", labelKey: "theme.system", icon: Monitor },
];

const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
];

const DURATION_FIELDS = [
  { key: "work", labelKey: "duration.work" },
  { key: "shortBreak", labelKey: "duration.shortBreak" },
  { key: "longBreak", labelKey: "duration.longBreak" },
];

const clampMinutes = (value, fallback) =>
  Math.min(180, Math.max(1, parseInt(value, 10) || fallback));

function SettingsModal({ open, onOpenChange, onLogout }) {
  const { theme, setTheme } = useTheme();
  const { t, lang, setLang } = useLanguage();
  const {
    lightBgStyle,
    darkBgStyle,
    setLightBgStyle,
    setDarkBgStyle,
  } = useBackgroundStyle();
  const user = useAuthStore((state) => state.user);
  const { durations, soundPreset, volume, updateSettings, previewSound } = usePomodoro();

  const workMinutes = durations.focus;
  const shortBreakMinutes = durations.short;
  const longBreakMinutes = durations.long;
  const soundType = soundPreset;
  const [form, setForm] = useState({
    theme,
    work: workMinutes,
    shortBreak: shortBreakMinutes,
    longBreak: longBreakMinutes,
    soundType,
    volume,
  });

  // Snapshot the saved appearance so Cancel / close can undo any live preview.
  const savedAppearance = useRef({ theme, lightBgStyle, darkBgStyle });
  const savedLang = useRef(lang);

  // Refresh the form from the stores each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    savedAppearance.current = { theme, lightBgStyle, darkBgStyle };
    savedLang.current = lang;
    setForm({
      theme,
      work: workMinutes,
      shortBreak: shortBreakMinutes,
      longBreak: longBreakMinutes,
      soundType,
      volume,
    });
    // Only on open: live theme previews also change `theme`, which must not reset the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const update = (key, value) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const draftTheme = form.theme;
  const previewIsDark =
    draftTheme === "dark" ||
    (draftTheme === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  const selectTheme = (value) => {
    update("theme", value);
    setTheme(value); // live preview; restored on cancel/close
  };

  const handlePreview = () => {
    previewSound(form.soundType);
  };

  // Hear the exact level while sliding; debounced during drag, immediate on release.
  const volumePreviewTimer = useRef(null);
  const previewVolume = (value, { immediate = false } = {}) => {
    clearTimeout(volumePreviewTimer.current);
    const play = () => previewSound(form.soundType, value);
    if (immediate) play();
    else volumePreviewTimer.current = setTimeout(play, 180);
  };
  useEffect(() => () => clearTimeout(volumePreviewTimer.current), []);

  const VOLUME_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"];

  const handleSave = () => {
    updateSettings({
      durations: {
        focus: clampMinutes(form.work, workMinutes),
        short: clampMinutes(form.shortBreak, shortBreakMinutes),
        long: clampMinutes(form.longBreak, longBreakMinutes),
      },
      soundPreset: form.soundType,
      volume: form.volume,
    });
    setTheme(form.theme);
    onOpenChange(false);
  };

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen) {
      // Cancel / dismiss: undo any unsaved appearance or language preview.
      const saved = savedAppearance.current;
      setTheme(saved.theme);
      setLightBgStyle(saved.lightBgStyle);
      setDarkBgStyle(saved.darkBgStyle);
      setLang(savedLang.current);
    }
    onOpenChange(nextOpen);
  };

  const handleLogout = () => {
    onOpenChange(false);
    onLogout();
  };

  const initial = (user?.username || "U").charAt(0).toUpperCase();

  const bgStyles = previewIsDark ? DARK_BACKGROUND_STYLES : LIGHT_BACKGROUND_STYLES;
  const bgIcons = previewIsDark ? DARK_BG_ICONS : LIGHT_BG_ICONS;
  const activeBgStyle = previewIsDark ? darkBgStyle : lightBgStyle;
  const handleBgStyle = previewIsDark ? setDarkBgStyle : setLightBgStyle;
  const bgLabel = t(
    previewIsDark ? "settings.backgroundStyleDark" : "settings.backgroundStyleLight"
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="rounded-2xl sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>{t("settings.title")}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("settings.description")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Appearance */}
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("settings.appearance")}
            </h3>
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-secondary/50 p-1">
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = form.theme === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => selectTheme(option.value)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground shadow-sm dark:border dark:border-[#efe6cf]/40 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf] dark:shadow-none dark:hover:bg-[#efe6cf]/20 dark:hover:text-[#efe6cf]"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {t(option.labelKey)}
                  </button>
                );
              })}
            </div>

            <div className="mt-4">
              <Label className="mb-1.5 block text-xs text-foreground">{bgLabel}</Label>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {bgStyles.map((style) => {
                  const Icon = bgIcons[style.id] || Minus;
                  const active = activeBgStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => handleBgStyle(style.id)}
                      aria-pressed={active}
                      title={style.description}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? "border-amber-500 bg-amber-500/10 text-foreground dark:border-[#efe6cf]/40 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf] dark:hover:bg-[#efe6cf]/20"
                          : "border-border bg-background/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{t(`bg.${style.id}`)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Language */}
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("settings.language")}
            </h3>
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-secondary/50 p-1">
              {LANGUAGE_OPTIONS.map((option) => {
                const active = lang === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setLang(option.value)}
                    className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground shadow-sm dark:border dark:border-[#efe6cf]/40 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf] dark:shadow-none dark:hover:bg-[#efe6cf]/20 dark:hover:text-[#efe6cf]"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Pomodoro & Sound */}
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("settings.pomodoroSound")}
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {DURATION_FIELDS.map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <Label htmlFor={`settings-${field.key}`} className="text-xs text-foreground">
                    {t(field.labelKey)}
                  </Label>
                  <Input
                    id={`settings-${field.key}`}
                    type="number"
                    min="1"
                    max="180"
                    value={form[field.key]}
                    onChange={(event) => update(field.key, event.target.value)}
                    className="h-9 border-border bg-background text-foreground placeholder:text-muted-foreground dark:border-border dark:bg-background dark:text-foreground"
                  />
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="settings-sound" className="text-xs text-foreground">
                  {t("sound.label")}
                </Label>
                <div className="flex items-center gap-2">
                  <Select
                    value={form.soundType}
                    onValueChange={(value) => update("soundType", value)}
                  >
                    <SelectTrigger
                      id="settings-sound"
                      className="h-9 flex-1 border-border bg-background text-foreground dark:border-border dark:bg-background dark:text-foreground"
                    >
                      <SelectValue placeholder={t("sound.choose")} />
                    </SelectTrigger>
                    <SelectContent>
                      {SOUND_OPTIONS.map((option) => (
                        <SelectItem key={option.id} value={option.id}>
                          {t(`sound.${option.id}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handlePreview}
                    aria-label={t("sound.preview")}
                    className="h-9 w-9 shrink-0 border-border bg-secondary/60 text-foreground hover:bg-secondary hover:text-foreground dark:border-border dark:bg-secondary/60 dark:text-foreground dark:hover:bg-secondary"
                  >
                    <Volume2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Label htmlFor="settings-volume" className="shrink-0 text-xs text-foreground">
                  {t("sound.volume")}
                </Label>
                <input
                  id="settings-volume"
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={form.volume}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    update("volume", next);
                    previewVolume(next);
                  }}
                  onPointerUp={(event) =>
                    previewVolume(Number(event.currentTarget.value), { immediate: true })
                  }
                  onKeyUp={(event) => {
                    if (VOLUME_KEYS.includes(event.key)) {
                      previewVolume(Number(event.currentTarget.value), { immediate: true });
                    }
                  }}
                  className="h-1.5 w-full cursor-pointer accent-primary dark:accent-[#efe6cf]"
                />
                <span className="w-10 text-end text-xs tabular-nums text-muted-foreground">
                  {form.volume}%
                </span>
              </div>
            </div>
          </section>

          {/* Account */}
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("settings.account")}
            </h3>
            <div className="flex items-center gap-3 rounded-xl bg-secondary/50 p-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                {initial}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {user?.username || t("common.account")}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {user?.email || t("settings.noEmail")}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="shrink-0 gap-1.5 border-border bg-background text-destructive hover:bg-destructive/10 hover:text-destructive dark:border-border dark:bg-background dark:text-destructive dark:hover:bg-destructive/10 dark:hover:text-destructive"
              >
                <LogOut className="h-3.5 w-3.5" />
                {t("common.logout")}
              </Button>
            </div>
          </section>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            className="border-border bg-background text-foreground hover:bg-secondary hover:text-foreground dark:border-border dark:bg-background dark:text-foreground dark:hover:bg-secondary dark:hover:text-foreground"
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            className="bg-primary text-primary-foreground hover:bg-primary/90 dark:bg-[#efe6cf] dark:text-[#0c1322] dark:hover:bg-[#f6efe0]"
          >
            {t("common.saveChanges")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default SettingsModal;
