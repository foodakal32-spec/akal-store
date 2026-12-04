"use client";

// Shop settings the admin can change from the dashboard (delivery prices, language, announcement bar, WhatsApp button).
// Without Supabase the store keeps the default values below.

import { useEffect, useSyncExternalStore } from "react";
import { FREE_SHIPPING_FROM, SHIPPING_FEE } from "../app/product-data";
import { supabaseConfigured } from "./supabase";

/** One message of the announcement bar. One language is enough: it is then shown in both. */
export type Announcement = { fr: string; ar: string };

/** Written in a message where the free-delivery amount goes. */
export const AMOUNT_TOKEN = "{montant}";
export const MAX_ANNOUNCEMENTS = 10;

/** What the bar says until the dashboard saves its own list. */
export const DEFAULT_ANNOUNCEMENTS: Announcement[] = [
  { fr: "Livraison offerte dès {montant} DH d'achat", ar: "توصيل مجاني للطلبات ابتداءً من {montant} درهم" },
  { fr: "Paiement à la livraison", ar: "الدفع عند الاستلام" },
  { fr: "Produits marocains préparés à la main", ar: "منتجات مغربية محضّرة يدوياً" },
  { fr: "À partir de {montant} DH, la livraison est pour nous", ar: "اطلب بـ{montant} درهم أو أكثر، والتوصيل علينا" },
  { fr: "Commandez facilement sur WhatsApp", ar: "اطلب بسهولة عبر واتساب" },
];

export type StoreSettings = {
  shippingFee: number; // MAD
  freeShippingFrom: number; // MAD, subtotal from which delivery is free
  announcement: boolean;
  defaultLang: "fr" | "ar"; // shown to visitors who have not picked a language
  announcements: Announcement[] | null; // null until the list is edited in the dashboard
  announcementFr: string; // the single own message of older versions, now part of the list once saved
  announcementAr: string;
  whatsappFloat: boolean;
  hiddenSections: string[]; // home-page sections hidden from the dashboard (ids from lib/home-sections.ts)
};

export const DEFAULT_SETTINGS: StoreSettings = {
  shippingFee: SHIPPING_FEE,
  freeShippingFrom: FREE_SHIPPING_FROM,
  announcement: true,
  defaultLang: "fr",
  announcements: null,
  announcementFr: "",
  announcementAr: "",
  whatsappFloat: true,
  hiddenSections: [],
};

/** The last four columns are missing until the newer SQL has been run. */
export type SettingsRow = {
  shipping_fee: number;
  free_shipping_from: number;
  announcement: boolean;
  default_lang?: "fr" | "ar";
  announcement_fr?: string;
  announcement_ar?: string;
  whatsapp_float?: boolean;
  announcements?: unknown; // its own, later column (supabase/announcements.sql)
  hidden_sections?: unknown; // its own, later column (supabase/sections.sql)
};
const readList = (v: unknown): Announcement[] | null =>
  Array.isArray(v) ? v.map((m) => ({ fr: String(m?.fr ?? ""), ar: String(m?.ar ?? "") })) : null;
export const lacksList = (r: SettingsRow) => r.announcements === undefined;
const readSections = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
export const lacksSections = (r: SettingsRow) => r.hidden_sections === undefined;

/** The messages in force: the saved list, or the built-in ones after the older single message. */
export function announcementList(s: Pick<StoreSettings, "announcements" | "announcementFr" | "announcementAr">): Announcement[] {
  if (s.announcements) return s.announcements;
  const own = { fr: s.announcementFr.trim(), ar: s.announcementAr.trim() };
  return own.fr || own.ar ? [own, ...DEFAULT_ANNOUNCEMENTS] : DEFAULT_ANNOUNCEMENTS;
}
export const isOutdated = (r: SettingsRow) => r.default_lang === undefined;
export const fromRow = (r: SettingsRow): StoreSettings => ({
  shippingFee: r.shipping_fee,
  freeShippingFrom: r.free_shipping_from,
  announcement: r.announcement,
  defaultLang: r.default_lang ?? DEFAULT_SETTINGS.defaultLang,
  announcements: readList(r.announcements),
  announcementFr: r.announcement_fr ?? "",
  announcementAr: r.announcement_ar ?? "",
  whatsappFloat: r.whatsapp_float ?? true,
  hiddenSections: readSections(r.hidden_sections),
});
/** An outdated table only gets the columns it has, so the older settings can still be saved. */
export const toRow = (s: StoreSettings, outdated = false, noList = false, noSections = false): SettingsRow => ({
  shipping_fee: s.shippingFee,
  free_shipping_from: s.freeShippingFrom,
  announcement: s.announcement,
  ...(outdated
    ? {}
    : { default_lang: s.defaultLang, announcement_fr: s.announcementFr, announcement_ar: s.announcementAr, whatsapp_float: s.whatsappFloat }),
  ...(outdated || noList ? {} : { announcements: s.announcements }),
  ...(outdated || noSections ? {} : { hidden_sections: s.hiddenSections }),
});

export const shippingCost = (subtotal: number, s: StoreSettings) => (subtotal >= s.freeShippingFrom ? 0 : s.shippingFee);

const CACHE = "akal-settings-v1";

let current = DEFAULT_SETTINGS;
let requested = false;
const listeners = new Set<() => void>();

/** Also used by the dashboard right after saving, so the open store pages follow. */
export function publishSettings(next: StoreSettings) {
  current = next;
  listeners.forEach((l) => l());
  try {
    window.localStorage.setItem(CACHE, JSON.stringify(next));
  } catch {
    /* storage full or blocked */
  }
}

async function loadOnce() {
  if (requested || !supabaseConfigured) return;
  requested = true;
  // start from the last known settings, so a returning visitor does not see the language switch
  try {
    const cached = JSON.parse(window.localStorage.getItem(CACHE) || "null");
    if (cached) publishSettings({ ...DEFAULT_SETTINGS, ...cached });
  } catch {
    /* ignore a broken cache */
  }
  const { getSupabase } = await import("./supabase");
  const { data } = await getSupabase()!.from("store_settings").select("*").eq("id", 1).maybeSingle();
  if (data) publishSettings(fromRow(data as SettingsRow));
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useStoreSettings(): StoreSettings {
  const value = useSyncExternalStore(subscribe, () => current, () => DEFAULT_SETTINGS);
  useEffect(() => {
    // offline or table missing: keep the defaults
    loadOnce().catch(() => {});
  }, []);
  return value;
}
