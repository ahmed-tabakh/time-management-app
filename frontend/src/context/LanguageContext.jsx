import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { translate } from "../i18n/translations";

const STORAGE_KEY = "timemanager_lang";

const normalize = (value) => (value === "ar" ? "ar" : "en");

const LanguageContext = createContext(null);

function readStoredLang() {
  try {
    return normalize(localStorage.getItem(STORAGE_KEY));
  } catch {
    return "en";
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readStoredLang);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  const setLang = useCallback((next) => setLangState(normalize(next)), []);
  const toggleLang = useCallback(
    () => setLangState((prev) => (prev === "ar" ? "en" : "ar")),
    []
  );

  const value = useMemo(() => {
    const isRTL = lang === "ar";
    const t = (key, vars) => translate(lang, key, vars);
    return {
      lang,
      setLang,
      toggleLang,
      isRTL,
      t,
      dateLocale: isRTL ? "ar-u-nu-latn" : "en-US",
    };
  }, [lang, setLang, toggleLang]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
