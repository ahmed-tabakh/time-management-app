import React, { createContext, useContext, useState, useEffect } from 'react';

export const LIGHT_BACKGROUND_STYLES = [
  { id: 'silk', label: 'Silk Waves', description: 'Live flowing satin ribbons' },
  { id: 'sunbeams', label: 'Sunbeams', description: 'Morning rays & drifting dust' },
  { id: 'geometry', label: 'Solar Orbit', description: 'Morning sun & rotating orbits' },
  { id: 'leaves', label: 'Breeze Petals', description: 'Floating sunlit petals' },
  { id: 'minimal', label: 'Minimal', description: 'Clean static dot grid' },
];

export const DARK_BACKGROUND_STYLES = [
  { id: 'stars', label: 'Starry Night', description: 'Twinkling stars & shooting trails' },
  { id: 'aurora', label: 'Aurora', description: 'Flowing teal & amber aurora' },
  { id: 'fireflies', label: 'Warm Fireflies', description: 'Soft drifting golden glow' },
  { id: 'lunar', label: 'Lunar Orbit', description: 'Crescent moon & orbital rings' },
  { id: 'minimal', label: 'Minimal', description: 'Clean static dot grid' },
];

const LIGHT_STORAGE_KEY = 'timemanager_bg_style_light';
const LEGACY_STORAGE_KEY = 'timemanager_bg_style';
const DARK_STORAGE_KEY = 'timemanager_bg_style_dark';

const VALID_LIGHT_IDS = new Set(LIGHT_BACKGROUND_STYLES.map((s) => s.id));
const VALID_DARK_IDS = new Set(DARK_BACKGROUND_STYLES.map((s) => s.id));

const BackgroundContext = createContext({
  isDark: false,
  lightBgStyle: 'sunbeams',
  darkBgStyle: 'stars',
  setLightBgStyle: () => {},
  setDarkBgStyle: () => {},
  activeBgStyle: 'sunbeams',
  setActiveBgStyle: () => {},
});

export function BackgroundProvider({ children }) {
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );

  const [lightBgStyle, setLightBgStyleState] = useState(() => {
    try {
      const saved =
        localStorage.getItem(LIGHT_STORAGE_KEY) ||
        localStorage.getItem(LEGACY_STORAGE_KEY);
      if (saved && VALID_LIGHT_IDS.has(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'sunbeams';
  });

  const [darkBgStyle, setDarkBgStyleState] = useState(() => {
    try {
      const saved = localStorage.getItem(DARK_STORAGE_KEY);
      if (saved && VALID_DARK_IDS.has(saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return 'stars';
  });

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LIGHT_STORAGE_KEY, lightBgStyle);
    } catch {
      // ignore storage errors
    }
  }, [lightBgStyle]);

  useEffect(() => {
    try {
      localStorage.setItem(DARK_STORAGE_KEY, darkBgStyle);
    } catch {
      // ignore storage errors
    }
  }, [darkBgStyle]);

  const setLightBgStyle = (next) => {
    if (VALID_LIGHT_IDS.has(next)) setLightBgStyleState(next);
  };

  const setDarkBgStyle = (next) => {
    if (VALID_DARK_IDS.has(next)) setDarkBgStyleState(next);
  };

  const activeBgStyle = isDark ? darkBgStyle : lightBgStyle;
  const setActiveBgStyle = isDark ? setDarkBgStyle : setLightBgStyle;

  return (
    <BackgroundContext.Provider
      value={{
        isDark,
        lightBgStyle,
        darkBgStyle,
        setLightBgStyle,
        setDarkBgStyle,
        activeBgStyle,
        setActiveBgStyle,
      }}
    >
      {children}
    </BackgroundContext.Provider>
  );
}

export function useBackgroundStyle() {
  return useContext(BackgroundContext);
}
