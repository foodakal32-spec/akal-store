"use client";

// The dashboard's own language (Arabic unless changed), kept on this device.
// It is separate from the shop's language, which visitors see.
// AdminDashboard calls useAdminLang(), so everything under it re-renders on a change and can simply call tr().

import { useEffect, useSyncExternalStore } from "react";

export type AdminLang = "ar" | "fr";

const KEY = "akal-admin-lang";
let current: AdminLang = "ar";
const listeners = new Set<() => void>();

export function setAdminLang(next: AdminLang) {
  current = next;
  listeners.forEach((l) => l());
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    /* storage blocked */
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useAdminLang(): AdminLang {
  const lang = useSyncExternalStore(subscribe, () => current, () => "ar" as const);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      if ((saved === "ar" || saved === "fr") && saved !== current) setAdminLang(saved);
    } catch {
      /* storage blocked */
    }
  }, []);
  return lang;
}

export const getAdminLang = () => current;
export const adminDir = () => (current === "ar" ? "rtl" : "ltr");
/** The Arabic or French text, following the dashboard's language. */
export const tr = (ar: string, fr: string) => (current === "ar" ? ar : fr);
