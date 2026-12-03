"use client";

import { createContext, useCallback, useContext, useEffect, useSyncExternalStore } from "react";
import { dictionary, type Bilingual, type Key, type Lang } from "./dictionary";

const STORAGE_KEY = "mpf-lang";
const listeners = new Set<() => void>();

function readLang(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === "ms" ? "ms" : "en";
  } catch {
    return "en";
  }
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn); // a switch in another tab
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

type Ctx = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: Key) => string;
  pick: (text: Bilingual) => string;
};

const LanguageContext = createContext<Ctx | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  // The server always renders English; the browser switches to the saved choice after loading.
  const lang = useSyncExternalStore(subscribe, readLang, () => "en" as Lang);

  const setLang = useCallback((next: Lang) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be blocked; the switch still works until the page reloads.
    }
    listeners.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value: Ctx = {
    lang,
    setLang,
    t: (key) => dictionary[lang][key],
    pick: (text) => text[lang],
  };
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): Ctx {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
