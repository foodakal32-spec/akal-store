"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { getSupabase, supabaseConfigured, type ProductRow } from "../../lib/supabase";
import { productDetails } from "../product-data";
import LogoBadge from "./logo-badge";
import { GREEN, LIME, Icon, ICONS, Toggle } from "./admin-ui";
import { roleLabel, SIGNED_AS, useAdminSettings, useIdentity, useOrders } from "./admin-data";
import OrdersView from "./admin-orders";
import StatsView from "./admin-stats";
import ShippingView from "./admin-shipping";
import SettingsView from "./admin-settings";
import { adminDir, getAdminLang, setAdminLang, tr, useAdminLang } from "./admin-lang";
import LangSwitch from "./lang-switch";

const NAVY = "#0E2A3A";
const font = "[font-family:var(--font-tajawal),Inter,sans-serif]";

const emptyProduct = (): ProductRow => ({
  slug: "", name_fr: "", name_ar: "", category_fr: "", category_ar: "", badge_fr: null, badge_ar: null,
  short_fr: "", short_ar: "", description_fr: "", description_ar: "", image: "",
  sizes: [{ label: "250 g", price: 0 }], in_stock: true, position: 0,
});

/** Existing static products -> table rows (used by "import current products"). */
const staticRows = (): ProductRow[] =>
  productDetails.map((p, i) => ({
    slug: p.slug, name_fr: p.name, name_ar: p.ar?.name ?? p.nameAr ?? p.name,
    category_fr: p.category, category_ar: p.ar?.category ?? "",
    badge_fr: p.badge ?? null, badge_ar: p.ar?.badge ?? null,
    short_fr: p.short, short_ar: p.ar?.short ?? "", description_fr: p.description, description_ar: p.ar?.description ?? "",
    image: p.images[0] ?? "", sizes: p.sizes.map(({ label, price }) => ({ label, price })), in_stock: true, position: i,
  }));

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/* ───────────── data layer: Supabase, or an in-memory demo when it is not connected ───────────── */
function useStore(demo: boolean, signedIn: boolean) {
  const [rows, setRows] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    if (demo) { setRows((r) => (r.length ? r : staticRows())); setLoading(false); return; }
    const sb = getSupabase();
    if (!sb || !signedIn) return;
    setLoading(true);
    const { data, error } = await sb.from("products").select("*").order("position");
    if (error) setError(error.message); else setRows((data ?? []) as ProductRow[]);
    setLoading(false);
  }, [demo, signedIn]);

  useEffect(() => { void load(); }, [load]);

  const save = async (row: ProductRow) => {
    if (demo) { setRows((r) => (r.some((x) => x.slug === row.slug) ? r.map((x) => (x.slug === row.slug ? row : x)) : [...r, { ...row, position: r.length }])); return ""; }
    const { error } = await getSupabase()!.from("products").upsert(row);
    if (error) return error.message;
    await load(); return "";
  };
  const remove = async (slug: string) => {
    if (demo) { setRows((r) => r.filter((x) => x.slug !== slug)); return; }
    const { error } = await getSupabase()!.from("products").delete().eq("slug", slug);
    if (error) setError(error.message); else await load();
  };
  const importStatic = async () => {
    if (demo) { setRows(staticRows()); return; }
    const { error } = await getSupabase()!.from("products").upsert(staticRows());
    if (error) setError(error.message); else await load();
  };
  const upload = async (file: File): Promise<string> => {
    if (demo) return URL.createObjectURL(file);
    const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.]+/g, "-")}`;
    const sb = getSupabase()!;
    const { error } = await sb.storage.from("product-images").upload(path, file);
    if (error) throw new Error(error.message);
    return sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
  };
  return { rows, loading, error, save, remove, importStatic, upload };
}

/* ───────────── login screen ───────────── */
/** `fixed` is the dashboard itself. Both it and the sign-in screen sit on a plain colour. */
function Shell({ children, fixed }: { children: React.ReactNode; fixed?: boolean }) {
  return <div dir={adminDir()} lang={getAdminLang()} className={`relative box-border min-h-screen p-3 sm:p-5 ${fixed ? "bg-[#F6F4EF] lg:h-screen lg:overflow-hidden" : "bg-[#E9E5DB]"} ${font}`}><div className="relative z-10 h-full">{children}</div></div>;
}

const MAX_ATTEMPTS = 5;
/** Where "اتصال بالمطور" goes: a WhatsApp link (https://wa.me/212...), tel:+212... or mailto:... set in .env.local. */
const DEVELOPER_CONTACT = process.env.NEXT_PUBLIC_DEVELOPER_CONTACT ?? "";

/**
 * Local TRY-IT mode: only in `next dev` and only while Supabase is not connected (the whole branch is removed from
 * production builds). It mimics the real rules in the browser so you can test the screens: user "ahmed", code 123456.
 * It is NOT security - the real lockout lives in the database (supabase/schema.sql).
 */
const DEV_SIM = process.env.NODE_ENV !== "production" && !supabaseConfigured;
const SIM_KEY = "akal-dev-lock";
const simRead = (): { failures: number; locked: boolean } => {
  try { return JSON.parse(localStorage.getItem(SIM_KEY) ?? "") ?? { failures: 0, locked: false }; } catch { return { failures: 0, locked: false }; }
};
const simWrite = (v: { failures: number; locked: boolean }) => { try { localStorage.setItem(SIM_KEY, JSON.stringify(v)); } catch { /* ignore */ } };

function LoginScreen({ onDevLogin }: { onDevLogin: () => void }) {
  const [username, setUsername] = useState("");
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [noContact, setNoContact] = useState(false);

  // The lock lives in the database: ask it on load so a locked panel stays locked after a refresh.
  useEffect(() => {
    if (DEV_SIM) { if (simRead().locked) setLocked(true); return; }
    const sb = getSupabase();
    if (!sb) return;
    void sb.rpc("admin_is_locked").then(({ data }) => { if (data === true) setLocked(true); });
  }, []);

  function setDigit(i: number, v: string) {
    const d = v.replace(/\D/g, "");
    if (!d) { setDigits((x) => x.map((c, j) => (j === i ? "" : c))); return; }
    setDigits((x) => { const n = [...x]; d.slice(0, 6 - i).split("").forEach((c, k) => { n[i + k] = c; }); return n; });
    pinRefs.current[Math.min(i + d.length, 5)]?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const pin = digits.join("");
    if (DEV_SIM) {
      if (!username.trim()) { setErr(tr("اكتب اسم المستخدم.", "Saisissez le nom d’utilisateur.")); return; }
      if (pin.length !== 6) { setErr(tr("أدخل الرمز السري المكوّن من 6 أرقام.", "Saisissez le code secret à 6 chiffres.")); return; }
      const st = simRead();
      if (st.locked) { setLocked(true); return; }
      if (username.trim().toLowerCase() === "ahmed" && pin === "123456") { simWrite({ failures: 0, locked: false }); onDevLogin(); return; }
      const failures = st.failures + 1, isLocked = failures >= MAX_ATTEMPTS;
      simWrite({ failures, locked: isLocked });
      setDigits(["", "", "", "", "", ""]); pinRefs.current[0]?.focus();
      if (isLocked) { setLocked(true); return; }
      setRemaining(MAX_ATTEMPTS - failures); setErr(tr("الاسم أو الرمز السري غير صحيح.", "Nom ou code secret incorrect."));
      return;
    }
    const sb = getSupabase();
    if (!sb) { setErr(tr("قاعدة البيانات غير مربوطة بعد. تواصل مع مبرمج الواجهة.", "La base de données n’est pas encore connectée. Contactez le développeur.")); return; }
    if (!username.trim()) { setErr(tr("اكتب اسم المستخدم.", "Saisissez le nom d’utilisateur.")); return; }
    if (pin.length !== 6) { setErr(tr("أدخل الرمز السري المكوّن من 6 أرقام.", "Saisissez le code secret à 6 chiffres.")); return; }
    setBusy(true);
    const { data, error } = await sb.rpc("admin_login", { p_username: username, p_pin: pin });
    if (error || !data) { setErr(tr("تعذّر الاتصال بالخادم. حاول مرة أخرى.", "Connexion au serveur impossible. Réessayez.")); setBusy(false); return; }
    if (data.status === "locked") { setLocked(true); setBusy(false); return; }
    if (data.status !== "ok") {
      setRemaining(data.remaining ?? null);
      setDigits(["", "", "", "", "", ""]); pinRefs.current[0]?.focus();
      setErr(tr("الاسم أو الرمز السري غير صحيح.", "Nom ou code secret incorrect."));
      setBusy(false); return;
    }
    // Right name + code: the database handed out the real (long) Auth password.
    try { localStorage.setItem(SIGNED_AS, username.trim().toLowerCase()); } catch { /* storage blocked */ }
    const { error: authErr } = await sb.auth.signInWithPassword({ email: data.email, password: data.secret });
    if (authErr) setErr(tr("تعذّر تسجيل الدخول. تواصل مع مبرمج الواجهة.", "Connexion impossible. Contactez le développeur."));
    setBusy(false);
  }

  const wrap = "flex h-14 items-center gap-3 rounded-2xl border border-black/10 bg-white px-4 text-[#8a8f88] transition focus-within:border-[#1E504D] focus-within:text-[#1E504D] focus-within:shadow-[0_0_0_4px_rgba(30,80,77,0.12)]";
  const input = "h-full min-w-0 flex-1 bg-transparent text-base text-[#1d241f] outline-none placeholder:text-[#a3a8a1]";
  // the shop's own language button, pointed at the dashboard's language
  const langSwitch = <LangSwitch light className="self-end" value={getAdminLang()} onChange={(l) => { setErr(""); setAdminLang(l); }} />;
  const perks = [tr("إضافة المنتجات وتعديلها وحذفها", "Ajouter, modifier et supprimer des produits"), tr("تحديث الأسعار في ثوانٍ", "Mettre à jour les prix en quelques secondes"), tr("التحكم في توفر المنتجات في المخزون", "Gérer la disponibilité en stock")];

  return (
    <Shell>
      <div className="flex min-h-[calc(100vh-2.5rem)] items-center justify-center py-6">
        <div className="grid w-full max-w-[960px] overflow-hidden rounded-[28px] bg-[#F6F4EF] shadow-[0_30px_80px_rgba(0,0,0,0.35)] md:grid-cols-[1fr_1.05fr]">
          {/* Brand panel */}
          <div className="relative hidden flex-col justify-between gap-10 overflow-hidden p-10 text-white md:flex" style={{ background: NAVY }}>
            <div aria-hidden="true" className="absolute -bottom-24 -start-24 h-72 w-72 rounded-full opacity-25 blur-3xl" style={{ background: LIME }} />
            <div aria-hidden="true" className="absolute -top-20 -end-16 h-64 w-64 rounded-full opacity-40 blur-3xl" style={{ background: GREEN }} />
            <div className="relative flex items-center gap-3">
              <LogoBadge className="w-20 shrink-0 shadow-[0_0_0_2px_#C6A664]!" />
              <div><p className="text-2xl font-extrabold tracking-tight">AKAL</p><p className="text-sm text-white/60">{tr("أكال · منتجات طبيعية", "AKAL · Produits naturels")}</p></div>
            </div>
            <div className="relative">
              <h2 className="text-3xl font-extrabold leading-[1.35]">{tr("لوحة تحكم", "Tableau de bord")}<br />{tr("متجر أكال", "Boutique AKAL")}</h2>
              <p className="mt-3 text-base leading-7 text-white/70">{tr("أدر متجرك بكل سهولة، من مكان واحد.", "Gérez votre boutique simplement, au même endroit.")}</p>
              <ul className="mt-7 flex flex-col gap-3.5">
                {perks.map((p) => (
                  <li key={p} className="flex items-center gap-3 text-[15px] text-white/90">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#1a220b]" style={{ background: LIME }}><Icon d={ICONS.check} size={14} /></span>{p}
                  </li>
                ))}
              </ul>
            </div>
            <p className="relative text-xs text-white/40">{tr("© AKAL — الدخول مخصص للمسؤولين فقط", "© AKAL — Accès réservé aux responsables")}</p>
          </div>

          {locked ? (
            <div className="flex flex-col items-center justify-center gap-4 p-7 text-center sm:p-12">
              {langSwitch}
              <div className="flex h-20 w-20 items-center justify-center rounded-[22px] bg-[#FDE8E4] text-red-600"><Icon d={ICONS.lock} size={36} /></div>
              <h1 className="text-2xl font-extrabold text-[#1d241f]">{tr("تم إقفال لوحة التحكم", "Tableau de bord verrouillé")}</h1>
              <p className="max-w-xs text-base leading-7 text-[#6b726c]">{tr(`تجاوزتَ عدد المحاولات المسموح به (${MAX_ATTEMPTS}). للحفاظ على أمان المتجر لن يمكن الدخول حتى تتواصل مع مبرمج الواجهة لإعادة فتحها.`, `Nombre d’essais dépassé (${MAX_ATTEMPTS}). Pour la sécurité de la boutique, contactez le développeur pour rouvrir l’accès.`)}</p>
              {DEVELOPER_CONTACT ? (
                <a href={DEVELOPER_CONTACT} target="_blank" rel="noopener noreferrer" className="akal-btn mt-3 h-12 gap-2.5 px-8 text-base"><Icon d={ICONS.phone} size={19} />{tr("اتصال بالمطور", "Contacter le développeur")}</a>
              ) : (
                <>
                  <button type="button" onClick={() => setNoContact(true)} className="akal-btn mt-3 h-12 gap-2.5 px-8 text-base"><Icon d={ICONS.phone} size={19} />{tr("اتصال بالمطور", "Contacter le développeur")}</button>
                  {noContact && <p className="max-w-xs text-sm text-[#6b726c]">{tr("لم يُضبط رابط التواصل بعد. ضع", "Le lien de contact n’est pas encore défini. Ajoutez")} <code dir="ltr" className="rounded bg-white px-1">NEXT_PUBLIC_DEVELOPER_CONTACT</code> {tr("في ملف", "dans le fichier")} <code dir="ltr" className="rounded bg-white px-1">.env.local</code>.</p>}
                </>
              )}
              {DEV_SIM && (
                <button type="button" onClick={() => { simWrite({ failures: 0, locked: false }); setLocked(false); setRemaining(null); setErr(""); }} className="text-sm font-semibold text-[#7a5a00] underline">
                  {tr("(وضع التجربة) إعادة فتح اللوحة", "(Mode essai) Rouvrir l’accès")}
                </button>
              )}
            </div>
          ) : (
          <form onSubmit={submit} className="flex flex-col justify-center p-7 sm:p-12">
            {langSwitch}
            <div className="h-6" />
            <div className="mb-8 flex items-center gap-3 md:hidden">
              <LogoBadge className="w-16 shrink-0 shadow-[0_0_0_2px_#C6A664]!" />
              <p className="text-xl font-extrabold" style={{ color: GREEN }}>AKAL</p>
            </div>
            {DEV_SIM && (
              <p className="mb-5 rounded-2xl bg-[#FFF4D6] px-4 py-3 text-sm font-semibold leading-6 text-[#7a5a00]">
                {tr("وضع التجربة المحلي — اسم المستخدم:", "Essai local — utilisateur :")} <b dir="ltr">ahmed</b> · {tr("الرمز:", "code :")} <b dir="ltr">123456</b>
              </p>
            )}
            <h1 className="text-3xl font-extrabold text-[#1d241f]">{tr("مرحباً بعودتك", "Ravi de vous revoir")}</h1>
            <p className="mt-2 text-base text-[#6b726c]">{tr("أدخل اسم المستخدم والرمز السري", "Saisissez le nom d’utilisateur et le code secret")}</p>

            <div className="mt-8 flex flex-col gap-5">
              <div>
                <label htmlFor="adm-user" className="mb-2 block text-sm font-semibold text-[#3a4a3f]">{tr("اسم المستخدم", "Nom d’utilisateur")}</label>
                <div className={wrap}>
                  <Icon d={ICONS.user} size={20} />
                  <input id="adm-user" autoComplete="username" autoCapitalize="none" placeholder={tr("اسم المستخدم", "Nom d’utilisateur")} value={username} onChange={(e) => setUsername(e.target.value)} className={input} />
                </div>
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="adm-pin-0" className="text-sm font-semibold text-[#3a4a3f]">{tr("الرمز السري (6 أرقام)", "Code secret (6 chiffres)")}</label>
                  <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? tr("إخفاء الرمز", "Masquer le code") : tr("إظهار الرمز", "Afficher le code")} className="text-[#8a8f88] hover:text-[#1E504D]"><Icon d={show ? ICONS.eyeoff : ICONS.eye} size={19} /></button>
                </div>
                <div dir="ltr" className="flex justify-between gap-2">
                  {digits.map((d, i) => (
                    <input key={i} id={`adm-pin-${i}`} ref={(el) => { pinRefs.current[i] = el; }}
                      type={show ? "text" : "password"} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={6}
                      aria-label={tr(`الرقم ${i + 1}`, `Chiffre ${i + 1}`)} value={d}
                      onChange={(e) => setDigit(i, e.target.value)}
                      onFocus={(e) => e.target.select()}
                      onKeyDown={(e) => { if (e.key === "Backspace" && !digits[i] && i > 0) pinRefs.current[i - 1]?.focus(); }}
                      className="h-14 w-full min-w-0 rounded-2xl border border-black/10 bg-white text-center text-2xl font-bold text-[#1d241f] outline-none transition focus:border-[#1E504D] focus:shadow-[0_0_0_4px_rgba(30,80,77,0.12)]" />
                  ))}
                </div>
              </div>
            </div>

            {err && (
              <p role="alert" className="mt-4 rounded-2xl bg-[#FDE8E4] px-4 py-3 text-sm font-semibold text-red-700">
                {err}{remaining !== null && <span className="mt-1 block">{remaining === 1 ? tr("تبقّت لك محاولة واحدة فقط قبل إقفال اللوحة.", "Il ne vous reste qu’un essai avant le blocage.") : tr(`تبقّى لك ${remaining} محاولات قبل إقفال اللوحة.`, `Il vous reste ${remaining} essais avant le blocage.`)}</span>}
              </p>
            )}

            <button disabled={busy} className="akal-btn mt-6 h-14 w-full text-lg disabled:opacity-60">{busy ? tr("جارٍ الدخول…", "Connexion…") : tr("تسجيل الدخول", "Se connecter")}</button>

            <a href="/" className="mt-5 flex items-center justify-center gap-2 text-sm font-semibold text-[#6b726c] hover:text-[#1E504D]">
              <Icon d={ICONS.store} size={18} />{tr("العودة إلى المتجر", "Retour à la boutique")}
            </a>
          </form>
          )}
        </div>
      </div>
    </Shell>
  );
}

/* ───────────── product editor ───────────── */
function Editor({ initial, isNew, onClose, onSave, upload }: {
  initial: ProductRow; isNew: boolean; onClose: () => void;
  onSave: (r: ProductRow) => Promise<string>; upload: (f: File) => Promise<string>;
}) {
  const [p, setP] = useState<ProductRow>(initial);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof ProductRow>(k: K, v: ProductRow[K]) => setP((x) => ({ ...x, [k]: v }));
  const field = "box-border h-10 w-full min-w-0 rounded-lg border border-black/10 bg-white px-3 text-sm outline-none focus:border-[#1E504D]";
  const area = `${field} block h-28 resize-none py-2 leading-6`;
  const label = "mb-1 block text-[13px] font-semibold text-[#3a4a3f]";
  const panel = "rounded-lg border border-black/[0.08] bg-white p-3 sm:p-4";
  const heading = "text-sm font-bold text-[#1d241f]";
  /** French and Arabic side by side; each is written in its own direction. */
  const pairs = [
    ["name_fr", "name_ar", tr("الاسم بالفرنسية *", "Nom en français *"), tr("الاسم بالعربية", "Nom en arabe"), false],
    ["category_fr", "category_ar", tr("الفئة (فرنسية)", "Catégorie (français)"), tr("الفئة (عربية)", "Catégorie (arabe)"), false],
    ["short_fr", "short_ar", tr("وصف قصير (فرنسية)", "Description courte (français)"), tr("وصف قصير (عربية)", "Description courte (arabe)"), false],
    ["description_fr", "description_ar", tr("الوصف الكامل (فرنسية)", "Description complète (français)"), tr("الوصف الكامل (عربية)", "Description complète (arabe)"), true],
  ] as const;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const slug = isNew ? slugify(p.slug || p.name_fr) : p.slug;
    if (!slug) return setErr(tr("أدخل اسم المنتج بالفرنسية.", "Saisissez le nom du produit en français."));
    if (!p.sizes.length || p.sizes.some((s) => !s.label.trim())) return setErr(tr("أضف حجماً واحداً على الأقل مع سعره.", "Ajoutez au moins un format avec son prix."));
    setBusy(true); setErr("");
    const msg = await onSave({ ...p, slug, badge_fr: p.badge_fr || null, badge_ar: p.badge_ar || null });
    setBusy(false);
    if (msg) setErr(msg); else onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-6" onClick={onClose}>
      {/* the title and the buttons stay in place; only the fields between them scroll */}
      <form dir={adminDir()} onClick={(e) => e.stopPropagation()} onSubmit={submit} className={`flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-[#F6F4EF] shadow-[0_24px_60px_rgba(0,0,0,0.3)] ${font}`}>
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-black/[0.08] bg-white px-4 py-3">
          <h2 className="text-lg font-bold text-[#1d241f]">{isNew ? tr("إضافة منتج", "Ajouter un produit") : tr("تعديل المنتج", "Modifier le produit")}</h2>
          <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F2F0EA] p-0 text-[#3a4a3f] hover:bg-[#e9e6dd]" aria-label={tr("إغلاق", "Fermer")}><Icon d="M6 6l12 12M18 6 6 18" size={18} /></button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 sm:p-4">
          <div className={`${panel} grid shrink-0 gap-3 sm:grid-cols-2`}>
            {pairs.map(([fr, ar, frLabel, arLabel, long]) =>
              [[fr, frLabel, "ltr"], [ar, arLabel, "rtl"]].map(([key, text, dir]) => (
                <label key={key} className="block min-w-0">
                  <span className={label}>{text}</span>
                  {long
                    ? <textarea dir={dir} className={area} value={p[key as typeof fr | typeof ar]} onChange={(e) => set(key as typeof fr | typeof ar, e.target.value)} />
                    : <input dir={dir} className={field} value={p[key as typeof fr | typeof ar]} onChange={(e) => set(key as typeof fr | typeof ar, e.target.value)} />}
                </label>
              )),
            )}
          </div>

          <div className={`${panel} shrink-0`}>
            <p className={heading}>{tr("الصورة", "Image")}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {p.image && <img src={p.image} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-[#F2F0EA] object-cover" />}
              <input dir="ltr" className={`${field} flex-1 basis-48`} placeholder={tr("رابط الصورة", "Lien de l’image")} aria-label={tr("رابط الصورة", "Lien de l’image")} value={p.image} onChange={(e) => set("image", e.target.value)} />
              <label className="flex h-10 shrink-0 cursor-pointer items-center rounded-lg border border-[#1E504D]/30 px-4 text-sm font-semibold text-[#1E504D] hover:bg-[#EAF1EF]">
                {tr("رفع صورة", "Importer une image")}
                <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                  const f = e.target.files?.[0]; if (!f) return;
                  try { set("image", await upload(f)); } catch (x) { setErr((x as Error).message); }
                }} />
              </label>
            </div>
          </div>

          <div className={`${panel} shrink-0`}>
            <p className={heading}>{tr("الأحجام والأسعار (بالدرهم)", "Formats et prix (en DH)")}</p>
            <div className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem] items-center gap-2">
              <span className="text-xs font-semibold text-[#6b726c]">{tr("الحجم", "Format")}</span>
              <span className="text-xs font-semibold text-[#6b726c]">{tr("السعر (درهم)", "Prix (DH)")}</span>
              <span />
              {p.sizes.map((s, i) => (
                <Fragment key={i}>
                  <input dir="ltr" className={field} placeholder="250 g" aria-label={tr("الحجم", "Format")} value={s.label} onChange={(e) => set("sizes", p.sizes.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                  <input dir="ltr" type="number" min={0} className={field} aria-label={tr("السعر (درهم)", "Prix (DH)")} value={s.price} onChange={(e) => set("sizes", p.sizes.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) } : x)))} />
                  <button type="button" aria-label={tr("حذف الحجم", "Supprimer le format")} onClick={() => set("sizes", p.sizes.filter((_, j) => j !== i))} className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FDE8E4] p-0 text-red-600"><Icon d={ICONS.trash} size={17} /></button>
                </Fragment>
              ))}
            </div>
            <button type="button" onClick={() => set("sizes", [...p.sizes, { label: "", price: 0 }])} className="mt-3 text-sm font-semibold text-[#1E504D]">{tr("+ إضافة حجم", "+ Ajouter un format")}</button>
          </div>

          <div className={`${panel} flex shrink-0 items-center justify-between gap-3`}>
            <span className={heading}>{tr("متوفر في المخزون", "En stock")}</span>
            <Toggle label={tr("متوفر في المخزون", "En stock")} on={p.in_stock} onChange={() => set("in_stock", !p.in_stock)} />
          </div>
        </div>

        <footer className="shrink-0 border-t border-black/[0.08] bg-white px-4 py-3">
          {err && <p role="alert" className="mb-2 text-sm font-semibold text-red-600">{err}</p>}
          <div className="flex gap-2">
            <button disabled={busy} className="akal-btn rounded-lg! h-11 flex-1 text-sm disabled:opacity-60">{isNew ? tr("إضافة المنتج", "Ajouter le produit") : tr("حفظ التعديلات", "Enregistrer")}</button>
            <button type="button" onClick={onClose} className="h-11 rounded-lg bg-[#F2F0EA] px-5 text-sm font-semibold">{tr("إلغاء", "Annuler")}</button>
          </div>
        </footer>
      </form>
    </div>
  );
}

/* ───────────── dashboard ───────────── */
type View = "products" | "orders" | "stats" | "shipping" | "settings";
const SECTIONS: { id: View; label: string; icon: string }[] = [
  { id: "products", get label() { return tr("المنتجات", "Produits"); }, icon: ICONS.box },
  { id: "orders", get label() { return tr("الطلبات", "Commandes"); }, icon: ICONS.orders },
  { id: "stats", get label() { return tr("الإحصائيات", "Statistiques"); }, icon: ICONS.chart },
  { id: "shipping", get label() { return tr("التوصيل", "Livraison"); }, icon: ICONS.truck },
  { id: "settings", get label() { return tr("خصائص المتجر", "Boutique"); }, icon: ICONS.gear },
];
function Dashboard({ demo, session, onLogout }: { demo: boolean; session: Session | null; onLogout: () => void }) {
  const store = useStore(demo, demo || !!session);
  const [q, setQ] = useState("");
  const [view, setView] = useState<View>("products");
  const orders = useOrders(demo, demo || !!session);
  const settings = useAdminSettings(demo, demo || !!session);
  const mainRef = useRef<HTMLElement>(null);
  const open = (next: View) => {
    setView(next);
    // on small screens the menu sits above the page, so bring the page into view
    if (window.matchMedia("(max-width: 1024px)").matches) requestAnimationFrame(() => mainRef.current?.scrollIntoView({ behavior: "smooth" }));
  };
  const admin = useIdentity(demo, session);
  const [editing, setEditing] = useState<{ row: ProductRow; isNew: boolean } | null>(null);
  const [toDelete, setToDelete] = useState<ProductRow | null>(null);

  const rows = store.rows;
  const shown = useMemo(() => rows.filter((r) => (r.name_ar + r.name_fr + r.slug).toLowerCase().includes(q.toLowerCase())), [rows, q]);

  const quickPrice = (r: ProductRow, i: number, v: number) => store.save({ ...r, sizes: r.sizes.map((s, j) => (j === i ? { ...s, price: v } : s)) });

  return (
    <Shell fixed>
      <div className="mx-auto box-border max-w-[1280px] lg:h-full">
        <div className="grid gap-4 lg:h-full lg:grid-cols-[230px_1fr] lg:grid-rows-[minmax(0,1fr)]">
          {/* Sidebar */}
          <aside className="flex min-w-0 flex-col gap-5 overflow-y-auto rounded-lg bg-white p-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex flex-col items-center gap-1 text-center">
              <LogoBadge alt="AKAL أكال" className="w-28 shrink-0 shadow-[0_0_0_3px_#C6A664]!" />
              <p className="mt-2 max-w-full truncate text-lg font-extrabold text-[#1d241f]">{admin.name}</p>
              <span className="rounded-full px-3 py-1 text-xs font-bold text-[#1a220b]" style={{ background: LIME }}>{roleLabel(admin.role)}</span>
              {/* the username when it differs from the name above; staff accounts have no real address to show */}
              {admin.username && admin.username !== admin.name
                ? <p dir="ltr" className="mt-1 max-w-full truncate text-xs text-[#8a8f88]">@{admin.username}</p>
                : !admin.email.endsWith(".invalid") && <p dir="ltr" className="mt-1 max-w-full truncate text-xs text-[#8a8f88]">{admin.email}</p>}
            </div>            <nav className="flex flex-col gap-2.5 text-[15px] font-semibold [&>*]:relative [&>*+*]:before:absolute [&>*+*]:before:inset-x-3 [&>*+*]:before:-top-[5.5px] [&>*+*]:before:h-px [&>*+*]:before:bg-black/[0.09]">
              {SECTIONS.map((sec) => (
                <button key={sec.id} type="button" onClick={() => open(sec.id)} aria-current={view === sec.id ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-4 py-3 text-start ${view === sec.id ? "text-white" : "text-[#6b726c] hover:bg-black/5"}`}
                  style={view === sec.id ? { background: GREEN } : undefined}><Icon d={sec.icon} />{sec.label}</button>
              ))}
              <a href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-4 py-3 text-[#6b726c] hover:bg-black/5"><Icon d={ICONS.store} />{tr("عرض المتجر", "Voir la boutique")}</a>
            </nav>
            <button onClick={onLogout} className="mt-auto flex items-center justify-center gap-2 rounded-lg border border-black/10 py-3 text-sm font-semibold text-[#6b726c]">
              <Icon d={ICONS.logout} size={18} />{demo ? tr("خروج من المعاينة", "Quitter l’aperçu") : tr("تسجيل الخروج", "Se déconnecter")}
            </button>
          </aside>

          {/* Main */}
          <main ref={mainRef} className="flex min-w-0 scroll-mt-3 flex-col gap-4 lg:min-h-0">
            {view !== "products" ? (<>
              {demo && view !== "settings" && (
                <div className="shrink-0 rounded-lg bg-[#FFE9DF] px-4 py-3 text-sm font-semibold text-[#B24A1E]">
                  {orders.source === "sample"
                    ? tr("وضع المعاينة: هذه طلبات تجريبية وليست طلبات حقيقية، والتعديلات لا تُحفظ.", "Aperçu : ces commandes sont fictives et les modifications ne sont pas enregistrées.")
                    : tr("وضع المعاينة: تظهر الطلبات التي سُجّلت من هذا المتصفح فقط، والتعديلات لا تُحفظ. لاستقبال طلبات الزبائن اربط Supabase.", "Aperçu : seules les commandes passées depuis ce navigateur s’affichent, sans enregistrement. Connectez Supabase pour recevoir celles des clients.")}
                </div>
              )}
              {orders.error && view !== "settings" && <div role="alert" className="shrink-0 rounded-lg bg-red-100 px-4 py-3 text-sm text-red-700">{orders.error}</div>}
              {view === "orders" && <OrdersView store={orders} />}
              {view === "stats" && <StatsView store={orders} />}
              {view === "shipping" && <ShippingView settings={settings} orders={orders} demo={demo} onOpenOrders={() => open("orders")} />}
              {view === "settings" && <SettingsView settings={settings} demo={demo} admin={admin} />}
            </>
            ) : (<>
            {demo && <div className="shrink-0 rounded-lg bg-[#FFE9DF] px-4 py-3 text-sm font-semibold text-[#B24A1E]">{tr("وضع المعاينة: التعديلات هنا مؤقتة ولا تُحفظ. اربط Supabase لتفعيل الحفظ الحقيقي.", "Aperçu : les modifications sont temporaires. Connectez Supabase pour les enregistrer.")}</div>}
            {store.error && <div className="rounded-lg bg-red-100 px-4 py-3 text-sm text-red-700">{store.error}</div>}

            {/* Products table */}
            <section className="flex flex-col rounded-lg bg-white p-4 sm:p-5 lg:min-h-0 lg:flex-1">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#1d241f]">{tr("المنتجات", "Produits")}</h2>
                <div className="flex flex-1 items-center justify-end gap-2.5">
                  <label className="flex h-11 min-w-0 max-w-64 flex-1 items-center gap-2 rounded-lg bg-[#F2F0EA] px-4 text-[#8a8f88]">
                    <Icon d={ICONS.search} size={18} />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("بحث", "Rechercher")} className="w-full bg-transparent text-sm text-[#1d241f] outline-none" />
                  </label>
                  <button onClick={() => setEditing({ row: { ...emptyProduct(), position: rows.length }, isNew: true })} className="akal-btn rounded-lg! flex h-11 items-center gap-2 px-5 text-sm">
                    <Icon d={ICONS.plus} size={18} />{tr("إضافة منتج", "Ajouter un produit")}
                  </button>
                </div>
              </div>

              {!store.loading && !rows.length && (
                <div className="mt-6 rounded-lg bg-[#F6F4EF] p-6 text-center">
                  <p className="font-semibold">{tr("لا توجد منتجات في قاعدة البيانات بعد.", "Aucun produit dans la base de données pour le moment.")}</p>
                  <button onClick={store.importStatic} className="akal-btn mt-3 h-11 px-6 text-sm">{tr("استيراد منتجات المتجر الحالية", "Importer les produits actuels")} ({productDetails.length})</button>
                </div>
              )}

              <div className="mt-3 max-h-[70vh] overflow-auto lg:max-h-none lg:min-h-0 lg:flex-1">
                <table className="w-full min-w-[720px] text-start text-sm">
                  <thead className="sticky top-0 z-10 bg-white [&_th]:bg-white [&_th]:py-3">
                    <tr className="text-[#9a9f98]">
                      <th className="w-10 pb-3 text-start font-medium">#</th>
                      <th className="pb-3 text-start font-medium">{tr("المنتج", "Produit")}</th>
                      <th className="pb-3 text-start font-medium">{tr("الأحجام والأسعار (درهم)", "Formats et prix (DH)")}</th>
                      <th className="pb-3 text-start font-medium">{tr("المخزون", "Stock")}</th>
                      <th className="pb-3 text-start font-medium">{tr("إجراءات", "Actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r, idx) => (
                      <tr key={r.slug} className="align-middle [&>td]:border-t [&>td]:border-solid [&>td]:border-black/[0.09]">
                        <td className="py-3 text-[#9a9f98]">{idx + 1}</td>
                        <td className="py-3">
                          <div className="flex items-center gap-3">
                            {r.image ? <img src={r.image} alt="" className="h-12 w-12 rounded-xl object-cover" /> : <div className="h-12 w-12 rounded-xl bg-[#E4EDE0]" />}
                            <div className="min-w-0"><p className="truncate font-bold text-[#1d241f]">{tr(r.name_ar || r.name_fr, r.name_fr)}</p><p dir="auto" className="truncate text-xs text-[#9a9f98]">{tr(r.name_fr, r.name_ar)}</p></div>
                          </div>
                        </td>
                        <td className="py-3">
                          {/* every size takes the same width, so they line up from one product to the next; three to a line */}
                          <div className="inline-grid grid-cols-[repeat(3,4.75rem)] gap-y-1 align-middle">
                            {r.sizes.map((s, i) => {
                              const first = i % 3 === 0, last = i % 3 === 2 || i === r.sizes.length - 1;
                              return (
                                <label key={i} className={`relative box-border flex cursor-text flex-col items-center border border-solid border-black/[0.12] bg-white py-1 hover:bg-[#F6F4EF] focus-within:z-[1] focus-within:border-[#1E504D] focus-within:bg-[#EAF1EF] ${first ? "rounded-s-lg" : "-ms-px"} ${last ? "rounded-e-lg" : ""}`}>
                                  <span dir="ltr" className="max-w-full truncate px-1 text-[11px] leading-4 text-[#6b726c]">{s.label}</span>
                                  <input dir="ltr" type="number" min={0} aria-label={`${tr("سعر", "Prix")} ${s.label}`} defaultValue={s.price} key={`${r.slug}-${i}-${s.price}`}
                                    onBlur={(e) => { const v = Number(e.target.value); if (v !== s.price && v >= 0) void quickPrice(r, i, v); }}
                                    onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                                    className="h-5 w-full border-0 bg-transparent p-0 text-center text-sm font-bold text-[#1d241f] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
                                </label>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-2.5">
                            <Toggle on={r.in_stock} onChange={() => store.save({ ...r, in_stock: !r.in_stock })} />
                            <span className={`text-xs font-semibold ${r.in_stock ? "text-[#2F8A4C]" : "text-red-600"}`}>{r.in_stock ? tr("متوفر", "En stock") : tr("نفد", "Épuisé")}</span>
                          </div>
                        </td>
                        <td className="py-3">
                          <div className="flex gap-2">
                            <button onClick={() => setEditing({ row: r, isNew: false })} aria-label={tr("تعديل", "Modifier")} className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2F0EA] text-[#1E504D]"><Icon d={ICONS.edit} size={17} /></button>
                            <button onClick={() => setToDelete(r)} aria-label={tr("حذف", "Supprimer")} className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDE8E4] text-red-600"><Icon d={ICONS.trash} size={17} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {store.loading && <p className="py-6 text-center text-[#9a9f98]">{tr("جارٍ التحميل…", "Chargement…")}</p>}
              </div>
              <p className="mt-3 text-xs text-[#9a9f98]">{tr("غيّر السعر مباشرة في الخانة ثم اضغط Enter أو اخرج منها ليُحفظ.", "Modifiez un prix dans sa case, puis appuyez sur Entrée ou cliquez ailleurs pour l’enregistrer.")}</p>
            </section>
            </>)}
          </main>
        </div>
      </div>

      {editing && <Editor initial={editing.row} isNew={editing.isNew} onClose={() => setEditing(null)} onSave={store.save} upload={store.upload} />}

      {toDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" onClick={() => setToDelete(null)}>
          <div dir={adminDir()} onClick={(e) => e.stopPropagation()} className={`w-full max-w-sm rounded-[24px] bg-white p-6 text-center ${font}`}>
            <p className="text-lg font-bold">{tr(`حذف «${toDelete.name_ar || toDelete.name_fr}»؟`, `Supprimer « ${toDelete.name_fr} » ?`)}</p>
            <p className="mt-2 text-sm text-[#6b726c]">{tr("لا يمكن التراجع عن هذا الإجراء.", "Cette action est irréversible.")}</p>
            <div className="mt-5 flex gap-3">
              <button onClick={async () => { await store.remove(toDelete.slug); setToDelete(null); }} className="h-11 flex-1 rounded-2xl bg-red-600 font-bold text-white">{tr("نعم، احذف", "Oui, supprimer")}</button>
              <button onClick={() => setToDelete(null)} className="h-11 flex-1 rounded-2xl bg-[#F2F0EA] font-semibold">{tr("إلغاء", "Annuler")}</button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}

/* ───────────── entry ───────────── */
export default function AdminDashboard() {
  const [demo, setDemo] = useState(false);
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const lang = useAdminLang();

  useEffect(() => { document.title = tr("لوحة التحكم — AKAL", "Tableau de bord — AKAL"); }, [lang]);

  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    if (qs.has("demo")) setDemo(true);
    const sb = getSupabase();
    if (!sb) { setReady(true); return; }
    void sb.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!ready) return <Shell><p className="mt-24 text-center text-[#6b726c]">…</p></Shell>;
  if (demo) return <Dashboard demo session={null} onLogout={() => { setDemo(false); window.history.replaceState(null, "", "/admin"); }} />;
  if (!session) return <LoginScreen onDevLogin={() => setDemo(true)} />;
  return <Dashboard demo={false} session={session} onLogout={() => void getSupabase()!.auth.signOut()} />;
}
