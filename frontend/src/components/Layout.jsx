// src/components/Layout.jsx
import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/authStore";
import { usePomodoro } from "../context/PomodoroContext";
import { useLanguage } from "../context/LanguageContext";
import SettingsModal from "./SettingsModal";
import AmbientBackground from "./AmbientBackground";
import { BookOpen, CalendarPlus, Clock, LayoutGrid, LogOut, Menu, PanelLeftClose, Settings, Timer } from "lucide-react";

const SIDEBAR_COLLAPSED_KEY = "timemanager_sidebar_collapsed";

const navLinks = [
  { to: "/dashboard", labelKey: "nav.dashboard", icon: LayoutGrid },
  { to: "/create-schedule", labelKey: "nav.createSchedule", icon: CalendarPlus },
  { to: "/pomodoro", labelKey: "nav.pomodoro", icon: Timer },
  { to: "/lessons", labelKey: "nav.lessons", icon: BookOpen },
];

const isLinkActive = (pathname, to) =>
  pathname.startsWith(to) || (to === "/dashboard" && pathname === "/");

const desktopLinkBase =
  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors";
const desktopLinkActive =
  "bg-amber-500/15 text-amber-800 font-medium dark:bg-[#efe6cf]/15 dark:text-[#efe6cf]";
const desktopLinkInactive =
  "text-muted-foreground hover:text-foreground hover:bg-muted/60";

const dockLinkBase =
  "relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors";
const dockLinkActive =
  "bg-amber-500/15 text-amber-700 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf]";
const dockLinkInactive =
  "text-muted-foreground hover:text-foreground hover:bg-muted/60";

const RunningDot = () => (
  <span className="relative ms-auto flex h-1.5 w-1.5 shrink-0">
    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-500/70 dark:bg-[#efe6cf]/70" />
    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-[#efe6cf]" />
  </span>
);

const DockRunningDot = () => (
  <span className="absolute end-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-500 dark:bg-[#efe6cf]" />
);

function Layout({ children }) {
  const { isAuthenticated, user, logout, fetchUserProfile } = useAuthStore((state) => state);
  const navigate = useNavigate();
  const location = useLocation();
  const { t, isRTL } = useLanguage();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "true";
    } catch {
      return false;
    }
  });

  const setSidebarCollapsed = (collapsed) => {
    setIsSidebarCollapsed(collapsed);
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
    } catch {
      // ignore storage errors
    }
  };

  const { isRunning } = usePomodoro();
  const isZenMode = location.pathname === "/pomodoro" && isRunning;
  const showRunningDot = (to) => isRunning && location.pathname !== to;

  useEffect(() => {
    if (isAuthenticated && !user) {
      fetchUserProfile();
    }
  }, [isAuthenticated, user, fetchUserProfile]);

  const handleLogout = () => {
    setSettingsOpen(false);
    logout();
    navigate("/login");
  };

  const openSettings = () => setSettingsOpen(true);

  if (location.pathname === "/login" || location.pathname === "/register") {
    return <main className="bg-background text-foreground min-h-screen">{children}</main>;
  }

  return (
    <div className="relative flex min-h-screen bg-background text-foreground">
      <AmbientBackground />

      {/* Desktop sidebar */}
      {!isZenMode && !isSidebarCollapsed && (
        <aside className="sticky top-0 z-40 hidden h-screen w-[220px] shrink-0 flex-col justify-between border-e border-border/60 bg-card/85 px-3 py-4 backdrop-blur-md dark:bg-card/80 md:flex">
          <div>
            <div className="flex items-center justify-between gap-2 px-2">
              <Link
                to="/dashboard"
                aria-label={t("sidebar.home")}
                className="flex min-w-0 items-center gap-2 text-amber-500 transition-opacity hover:opacity-80 dark:text-[#efe6cf]"
              >
                <Clock className="h-5 w-5 shrink-0" />
                <span className="truncate text-[15px] font-semibold tracking-tight">TimeManager</span>
              </Link>
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                title={t("sidebar.collapse")}
                aria-label={t("sidebar.collapse")}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
              >
                <PanelLeftClose className={`h-4 w-4 ${isRTL ? "-scale-x-100" : ""}`} />
              </button>
            </div>

            <nav className="mt-6 space-y-1">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const label = t(link.labelKey);
                const active = isLinkActive(location.pathname, link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    aria-current={active ? "page" : undefined}
                    className={`${desktopLinkBase} ${active ? desktopLinkActive : desktopLinkInactive}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
                    {link.to === "/pomodoro" && showRunningDot(link.to) && <RunningDot />}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-3">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-xs font-semibold text-amber-700 dark:bg-[#efe6cf]/15 dark:text-[#efe6cf]">
                {(user?.username || "U").charAt(0).toUpperCase()}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {user?.username || t("common.account")}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={openSettings}
                aria-label={t("common.settings")}
                title={t("common.settings")}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
              >
                <Settings className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleLogout}
                aria-label={t("common.logout")}
                title={t("common.logout")}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>
      )}

      {!isZenMode && isSidebarCollapsed && (
        <button
          type="button"
          onClick={() => setSidebarCollapsed(false)}
          title={t("sidebar.open")}
          aria-label={t("sidebar.open")}
          className="fixed start-4 top-4 z-30 hidden h-9 w-9 items-center justify-center rounded-xl border border-border/60 bg-card/80 text-muted-foreground shadow-sm backdrop-blur-md transition-colors hover:text-foreground md:flex"
        >
          <Menu className="h-4 w-4" />
        </button>
      )}

      <div className="relative z-10 flex min-h-screen min-w-0 flex-1 flex-col">
        <main
          className={
            isZenMode
              ? "flex min-h-screen w-full flex-1 items-center justify-center"
              : "flex-1 px-4 pb-24 pt-6 sm:px-6 md:px-8 md:pb-6 md:pt-8"
          }
        >
          {children}
        </main>

        {!isZenMode && (
          <footer className="hidden py-2 text-center md:block">
            <p className="text-[11px] text-muted-foreground/60">
              {t("common.footer", { year: new Date().getFullYear() })}
            </p>
          </footer>
        )}
      </div>

      {/* Mobile floating dock */}
      {!isZenMode && (
        <nav className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-2xl border border-border/60 bg-card/90 px-2 py-1.5 shadow-xl backdrop-blur-lg md:hidden">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const label = t(link.labelKey);
            const active = isLinkActive(location.pathname, link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                aria-label={label}
                title={label}
                aria-current={active ? "page" : undefined}
                className={`${dockLinkBase} ${active ? dockLinkActive : dockLinkInactive}`}
              >
                <Icon className="h-5 w-5" />
                {link.to === "/pomodoro" && showRunningDot(link.to) && <DockRunningDot />}
              </Link>
            );
          })}
          <span className="mx-0.5 h-5 w-px bg-border/60" />
          <button
            type="button"
            onClick={openSettings}
            aria-label={t("common.settings")}
            title={t("common.settings")}
            className={`${dockLinkBase} ${dockLinkInactive}`}
          >
            <Settings className="h-5 w-5" />
          </button>
        </nav>
      )}

      <SettingsModal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onLogout={handleLogout}
      />
    </div>
  );
}

export default Layout;
