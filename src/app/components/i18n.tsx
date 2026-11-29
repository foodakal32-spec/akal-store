"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { useStoreSettings } from "../../lib/store-settings";

export type Lang = "fr" | "ar";

const KEY = "akal-lang";
const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "fr", setLang: () => {} });

/**
 * Site language: the visitor's choice, stored in the browser; until then the shop's default
 * (set in the dashboard, French otherwise). Sets <html lang>.
 * The text direction is NOT set on <html>: Chromium renders the page-transition
 * snapshots blank when the root is right-to-left. <LangDir> applies it inside
 * the transition wrapper instead.
 */
export function LangProvider({ children }: { children: ReactNode }) {
  const { defaultLang } = useStoreSettings();
  const [choice, setChoice] = useState<Lang | null>(null);
  const lang: Lang = choice ?? defaultLang;

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      if (saved === "ar" || saved === "fr") setChoice(saved);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = "ltr";
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setChoice(l);
    try {
      window.localStorage.setItem(KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** Wraps the page content with the language's direction (rtl for Arabic). */
export function LangDir({ children }: { children: ReactNode }) {
  const { lang } = useLang();
  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
      {children}
    </div>
  );
}

/** Picks the French or Arabic text. */
export function useT() {
  const { lang } = useLang();
  return (fr: string, ar?: string) => (lang === "ar" && ar ? ar : fr);
}

/** Inline translated text, usable from server components. */
export function T({ fr, ar }: { fr: string; ar?: string }) {
  const { lang } = useLang();
  return <>{lang === "ar" && ar ? ar : fr}</>;
}
