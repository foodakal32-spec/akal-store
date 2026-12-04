"use client";

// Orders and settings for the dashboard: from Supabase, or from memory in preview mode.

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "../../lib/supabase";
import { DEFAULT_SETTINGS, fromRow, isOutdated, lacksList, lacksSections, publishSettings, toRow, type SettingsRow, type StoreSettings } from "../../lib/store-settings";
import { productDetails } from "../product-data";
import { readAll, type Order } from "./orders";
import { tr } from "./admin-lang";

/** Who is using the dashboard. */
export type Identity = { name: string; username: string; role: "owner" | "staff"; email: string };
export const roleLabel = (role: Identity["role"]) => (role === "owner" ? tr("مدير المتجر", "Gérant") : tr("موظف", "Employé"));
/** The username typed at sign-in, kept to tell apart names that share one account. */
export const SIGNED_AS = "akal-admin-user";

/** The signed-in user as the database knows them; until the newer SQL is run, what the session says. */
export function useIdentity(demo: boolean, session: { user: { email?: string } } | null): Identity {
  const [row, setRow] = useState<{ username: string; full_name: string; role: Identity["role"] } | null>(null);
  const email = session?.user.email ?? "";

  useEffect(() => {
    setRow(null);
    const sb = getSupabase();
    if (demo || !sb || !email) return;
    let typed = "";
    try { typed = window.localStorage.getItem(SIGNED_AS) ?? ""; } catch { /* storage blocked */ }
    let current = true;
    void sb.rpc("admin_me", { p_username: typed }).then(({ data }) => { if (current && data) setRow(data); });
    return () => { current = false; };
  }, [demo, email]);

  if (demo) return { name: tr("اسم المدير", "Nom du gérant"), username: "demo", role: "owner", email: "demo@akal.ma" };
  let typed = "";
  if (!row) try { typed = window.localStorage.getItem(SIGNED_AS) ?? ""; } catch { /* storage blocked */ }
  const username = row?.username || typed;
  return { name: row?.full_name || username || email.split("@")[0], username, role: row?.role ?? "owner", email };
}

export const STATUSES = [
  { id: "new", get label() { return tr("جديد", "Nouvelle"); }, bg: "#FFF1D6", fg: "#8A5A00" },
  { id: "confirmed", get label() { return tr("مؤكد", "Confirmée"); }, bg: "#E1ECFB", fg: "#1F4E8C" },
  { id: "shipped", get label() { return tr("قيد التوصيل", "En livraison"); }, bg: "#EEE4F8", fg: "#5B3A86" },
  { id: "delivered", get label() { return tr("تم التسليم", "Livrée"); }, bg: "#DFF1E3", fg: "#1F6B38" },
  { id: "cancelled", get label() { return tr("ملغى", "Annulée"); }, bg: "#FDE8E4", fg: "#A93A22" },
] as const;
export type Status = (typeof STATUSES)[number]["id"];
export const statusOf = (id: Status) => STATUSES.find((s) => s.id === id) ?? STATUSES[0];

/** `key` is unique; `id` is the order number the customer sees. */
export type AdminOrder = Order & { key: string; status: Status; tracking: string; statusAt?: string };

/** local: real orders from this browser. sample: invented ones, so the preview is not empty. */
export type OrderSource = "database" | "local" | "sample";

function sampleOrders(): AdminOrder[] {
  const people = [
    ["زبون تجريبي 1", "Rabat"], ["زبون تجريبي 2", "Salé"], ["زبون تجريبي 3", "Casablanca"], ["زبون تجريبي 4", "Rabat"],
    ["زبون تجريبي 5", "Témara"], ["زبون تجريبي 6", "Marrakech"], ["زبون تجريبي 7", "Rabat"], ["زبون تجريبي 8", "Tanger"],
  ];
  const plan: [number, Status, number, number][] = [
    // days ago, status, product index, quantity
    [0, "new", 0, 2], [0, "new", 1, 1], [1, "confirmed", 2, 3], [2, "shipped", 0, 8], [3, "delivered", 3, 2],
    [5, "delivered", 0, 3], [8, "cancelled", 1, 1], [11, "delivered", 2, 9],
  ];
  return plan.map(([daysAgo, status, productIndex, qty], i) => {
    const p = productDetails[productIndex % productDetails.length];
    const size = p.sizes[0];
    const subtotal = size.price * qty;
    const shipping = subtotal >= DEFAULT_SETTINGS.freeShippingFrom ? 0 : DEFAULT_SETTINGS.shippingFee;
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return {
      key: `sample-${i}`, id: `AK-DEMO-${1001 + i}`, createdAt: date.toISOString(), status,
      tracking: status === "shipped" ? "DEMO-000123" : "", statusAt: status === "new" ? undefined : date.toISOString(),
      name: people[i][0], city: people[i][1], phone: "+212600000000", address: "عنوان تجريبي للمعاينة", note: "",
      items: [{ slug: p.slug, name: p.name, size: size.label, price: size.price, qty, image: p.images[0] ?? "" }],
      subtotal, shipping, total: subtotal + shipping,
    };
  });
}

const missingTable = (message: string) =>
  /schema cache|does not exist/i.test(message) ? tr("جداول الطلبات والإعدادات غير موجودة بعد. شغّل ملف SQL من جديد (من صفحة خصائص المتجر).", "Les tables des commandes et des réglages n’existent pas encore. Relancez le fichier SQL (page Boutique).") : message;

/** `tracking` and `status_updated_at` are missing until the newer SQL has been run. */
type OrderDbRow = Omit<Order, "createdAt"> & { uid: number; created_at: string; status: Status; tracking?: string; status_updated_at?: string | null };

export function useOrders(demo: boolean, signedIn: boolean) {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [source, setSource] = useState<OrderSource>("database");
  const [noTracking, setNoTracking] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    if (demo) {
      const local = readAll();
      setSource(local.length ? "local" : "sample");
      setOrders(local.length ? local.map((o) => ({ ...o, key: o.id, status: "new" as Status, tracking: "" })) : sampleOrders());
      setLoading(false);
      return;
    }
    const sb = getSupabase();
    if (!sb || !signedIn) return;
    setLoading(true);
    const { data, error } = await sb.from("orders").select("*").order("created_at", { ascending: false }).limit(1000);
    if (error) setError(missingTable(error.message));
    else {
      const rows = (data ?? []) as OrderDbRow[];
      setNoTracking(rows.length > 0 && rows[0].tracking === undefined);
      setOrders(rows.map(({ uid, created_at, status_updated_at, tracking, ...o }) => ({
        ...o, key: String(uid), createdAt: created_at, tracking: tracking ?? "", statusAt: status_updated_at ?? undefined,
        subtotal: Number(o.subtotal), shipping: Number(o.shipping), total: Number(o.total),
      })));
    }
    setLoading(false);
  }, [demo, signedIn]);

  useEffect(() => { void load(); }, [load]);

  const setStatus = async (key: string, status: Status) => {
    setError("");
    if (!demo) {
      const { error, count } = await getSupabase()!.from("orders").update({ status }, { count: "exact" }).eq("uid", Number(key));
      if (error || !count) return setError(error ? missingTable(error.message) : tr("لم يتم حفظ الحالة: هذا الحساب لا يملك صلاحية المدير.", "Statut non enregistré : ce compte n’a pas les droits d’administrateur."));
    }
    setOrders((list) => list.map((o) => (o.key === key ? { ...o, status, statusAt: new Date().toISOString() } : o)));
  };

  /** Returns an error message, or "" once saved. */
  const setTracking = async (key: string, tracking: string) => {
    if (!demo) {
      const { error, count } = await getSupabase()!.from("orders").update({ tracking }, { count: "exact" }).eq("uid", Number(key));
      if (error) return error.message;
      if (!count) return tr("لم يتم الحفظ: هذا الحساب لا يملك صلاحية المدير.", "Non enregistré : ce compte n’a pas les droits d’administrateur.");
    }
    setOrders((list) => list.map((o) => (o.key === key ? { ...o, tracking } : o)));
    return "";
  };

  return { orders, source, loading, error, reload: load, setStatus, setTracking, noTracking: !demo && noTracking };
}
export type OrdersStore = ReturnType<typeof useOrders>;

export function useAdminSettings(demo: boolean, signedIn: boolean) {
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(demo);
  const [error, setError] = useState("");
  const [outdated, setOutdated] = useState(false);
  const [noList, setNoList] = useState(false);
  const [noSections, setNoSections] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    if (demo || !sb || !signedIn) return;
    void sb.from("store_settings").select("*").eq("id", 1).maybeSingle().then(({ data, error }) => {
      if (error) setError(missingTable(error.message));
      else if (data) { setSettings(fromRow(data as SettingsRow)); setOutdated(isOutdated(data as SettingsRow)); setNoList(lacksList(data as SettingsRow)); setNoSections(lacksSections(data as SettingsRow)); setLoaded(true); }
    });
  }, [demo, signedIn]);

  /** Returns an error message, or "" once saved. */
  const save = async (next: StoreSettings) => {
    if (!demo) {
      const { error, count } = await getSupabase()!.from("store_settings").update(toRow(next, outdated, noList, noSections), { count: "exact" }).eq("id", 1);
      if (error) return missingTable(error.message);
      if (!count) return tr("لم يتم الحفظ: هذا الحساب لا يملك صلاحية المدير.", "Non enregistré : ce compte n’a pas les droits d’administrateur.");
      publishSettings(next);
      // a language picked earlier on this device would hide the new default from the admin
      if (next.defaultLang !== settings.defaultLang) {
        try { window.localStorage.removeItem("akal-lang"); } catch { /* storage blocked */ }
      }
    }
    setSettings(next);
    return "";
  };

  return { settings, loaded, error, outdated: !demo && outdated, noList: !demo && noList, noSections: !demo && noSections, save };
}
export type SettingsStore = ReturnType<typeof useAdminSettings>;
