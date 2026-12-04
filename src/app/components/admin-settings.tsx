"use client";

// Store properties: everything about the shop the admin can customise.
// A new option goes in its tab; a new group of options gets its own entry in TABS.

import { useEffect, useState } from "react";
import { Languages, LayoutList, Megaphone, MessageCircle, UserCog, Users } from "lucide-react";
import { supabaseConfigured } from "../../lib/supabase";
import { SCHEMA_SQL } from "../../lib/schema-sql";
import type { StoreSettings } from "../../lib/store-settings";
import { HOME_SECTIONS, isSectionShown } from "../../lib/home-sections";
import { card, GREEN, Toggle } from "./admin-ui";
import { roleLabel, type Identity, type SettingsStore } from "./admin-data";
import AdminUsers from "./admin-users";
import AnnouncementEditor from "./admin-announcements";
import { getAdminLang, setAdminLang, tr } from "./admin-lang";

const TABS = [
  { id: "language", icon: Languages, get label() { return tr("اللغة", "Langue"); } },
  { id: "announcements", icon: Megaphone, get label() { return tr("شريط الإعلانات", "Bandeau"); } },
  { id: "sections", icon: LayoutList, get label() { return tr("أقسام الصفحة", "Sections"); } },
  { id: "contact", icon: MessageCircle, get label() { return tr("التواصل", "Contact"); } },
  { id: "users", icon: Users, get label() { return tr("المستخدمون", "Utilisateurs"); } },
  { id: "system", icon: UserCog, get label() { return tr("الحساب والربط", "Compte et connexion"); } },
] as const;
type Tab = (typeof TABS)[number]["id"];

const LANGUAGES = [
  { id: "fr", get label() { return tr("الفرنسية", "Français"); }, sample: "Français", dir: "ltr" },
  { id: "ar", get label() { return tr("العربية", "Arabe"); }, sample: "العربية", dir: "rtl" },
] as const;

const outdatedText = () => tr("هذا الخيار يحتاج تحديث قاعدة البيانات: افتح «الحساب والربط»، انسخ ملف SQL وشغّله في Supabase، ثم حدّث الصفحة.", "Cette option nécessite une mise à jour de la base : ouvrez « Compte et connexion », copiez le fichier SQL, exécutez-le dans Supabase puis rechargez la page.");

const listText = () => tr("حفظ الرسائل يحتاج تحديثاً صغيراً لقاعدة البيانات: شغّل أمر SQL الخاص برسائل الشريط في Supabase ثم حدّث الصفحة.", "Pour enregistrer les messages, exécutez dans Supabase le SQL des messages du bandeau, puis rechargez la page.");

const sectionsText = () => tr("إخفاء الأقسام يحتاج تحديثاً صغيراً لقاعدة البيانات: شغّل أمر SQL الخاص بالأقسام في Supabase ثم حدّث الصفحة.", "Pour masquer des sections, exécutez dans Supabase le SQL des sections, puis rechargez la page.");

type Props = {
  settings: SettingsStore;
  demo: boolean;
  admin: Identity;
};

function Row({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 flex items-center justify-between gap-4 rounded-lg bg-[#F6F4EF] p-4">
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-[#6b726c]">{hint}</p>
      </div>
      {children}
    </div>
  );
}

function Choice({ label, sample, dir, active, disabled, onPick }: { label: string; sample: string; dir: "ltr" | "rtl"; active: boolean; disabled?: boolean; onPick: () => void }) {
  return (
    <button type="button" aria-pressed={active} disabled={disabled} onClick={onPick}
      className={`flex items-center justify-between gap-3 rounded-lg border-2 p-4 text-start ${active ? "border-[#1E504D] bg-[#EAF1EF]" : "border-black/[0.08] hover:border-[#1E504D]/40"}`}>
      <span>
        <span className="block font-bold text-[#1d241f]">{label}</span>
        <bdi dir={dir} className="text-sm text-[#6b726c]">{sample}</bdi>
      </span>
      <span aria-hidden="true" className={`h-5 w-5 shrink-0 rounded-full border-2 ${active ? "border-[6px] border-[#1E504D] bg-white" : "border-black/20"}`} />
    </button>
  );
}

const Title = ({ children, hint }: { children: React.ReactNode; hint: string }) => (
  <>
    <h2 className="text-lg font-bold text-[#1d241f]">{children}</h2>
    <p className="mt-1 text-sm text-[#6b726c]">{hint}</p>
  </>
);

export default function SettingsView({ settings, demo, admin }: Props) {
  const [tab, setTab] = useState<Tab>("language");
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState<"" | "ok" | "failed">("");
  const s = settings.settings;
  async function change(patch: Partial<StoreSettings>) {
    // an older table cannot keep the newer options: say so instead of pretending
    const newer = (["defaultLang", "announcementFr", "announcementAr", "whatsappFloat"] as const).some((k) => k in patch);
    if (newer && settings.outdated) return setMessage({ text: outdatedText(), ok: false });
    if ("announcements" in patch && settings.noList) return setMessage({ text: listText(), ok: false });
    if ("hiddenSections" in patch && settings.noSections) return setMessage({ text: sectionsText(), ok: false });
    setSaving(true);
    setMessage(null);
    const error = await settings.save({ ...s, ...patch });
    setSaving(false);
    setMessage(error ? { text: error, ok: false } : { text: demo ? tr("وضع المعاينة: التغيير لا يصل إلى المتجر.", "Aperçu : le changement n’atteint pas la boutique.") : tr("تم الحفظ ✓", "Enregistré ✓"), ok: true });
  }

  async function copySql() {
    try { await navigator.clipboard.writeText(SCHEMA_SQL); setCopied("ok"); } catch { setCopied("failed"); }
  }

  const connected = supabaseConfigured && !demo;
  const rows: [string, string][] = [[tr("الاسم", "Nom"), admin.name], [tr("اسم المستخدم", "Nom d’utilisateur"), admin.username || "—"], [tr("الدور", "Rôle"), roleLabel(admin.role)], ...(admin.email.endsWith(".invalid") ? [] : [[tr("البريد", "E-mail"), admin.email] as [string, string]])];
  // nothing can be changed before the saved values are known, or they would be overwritten by the defaults
  const locked = saving || !settings.loaded;

  return (
    <div className="flex flex-col gap-4 lg:min-h-0 lg:flex-1 lg:overflow-auto">
      <section className={`${card} shrink-0`}>
        <h2 className="text-lg font-bold text-[#1d241f]">{tr("خصائص المتجر", "Propriétés de la boutique")}</h2>
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => { setTab(t.id); setMessage(null); }}
              className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold ${tab === t.id ? "text-white" : "bg-[#F2F0EA] text-[#6b726c]"}`}
              style={tab === t.id ? { background: GREEN } : undefined}>
              <t.icon size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" />
              {t.label}
            </button>
          ))}
        </div>
        {settings.outdated && <p className="mt-3 rounded-lg bg-[#FFF1D6] px-4 py-3 text-sm font-semibold leading-6 text-[#6b4600]">{outdatedText()}</p>}
        {settings.error && <p role="alert" className="mt-3 text-sm font-semibold text-red-600">{settings.error}</p>}
        {message && <p role="status" className={`mt-3 text-sm font-semibold leading-6 ${message.ok ? "text-[#1F6B38]" : "text-red-600"}`}>{message.text}</p>}
      </section>

      {tab === "language" && (
        <>
        <section className={card}>
          <Title hint={tr("لغة هذه اللوحة. تتغيّر فوراً، وتُحفظ على هذا الجهاز.", "La langue de ce tableau de bord. Le changement est immédiat et gardé sur cet appareil.")}>{tr("لغة لوحة التحكم", "Langue du tableau de bord")}</Title>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {LANGUAGES.map((l) => (
              <Choice key={l.id} label={l.label} sample={l.sample} dir={l.dir} active={getAdminLang() === l.id} onPick={() => { setMessage(null); setAdminLang(l.id); }} />
            ))}
          </div>
        </section>
        <section className={card}>
          <Title hint={tr("اللغة التي يظهر بها المتجر للزائر الذي لم يختر لغة. يبقى بإمكان كل زائر تغييرها، ويُحفظ اختياره.", "La langue affichée aux visiteurs qui n’ont rien choisi. Chacun peut la changer, et son choix est gardé.")}>{tr("لغة المتجر الافتراضية", "Langue par défaut de la boutique")}</Title>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {LANGUAGES.map((l) => (
              <Choice key={l.id} label={l.label} sample={l.sample} dir={l.dir} active={s.defaultLang === l.id} disabled={locked} onPick={() => s.defaultLang !== l.id && void change({ defaultLang: l.id })} />
            ))}
          </div>
        </section>
        </>
      )}

      {tab === "announcements" && (
        <section className={card}>
          <Title hint={tr("الشريط الذي يتحرك أعلى المتجر.", "Le bandeau qui défile en haut de la boutique.")}>{tr("شريط الإعلانات", "Bandeau d’annonces")}</Title>
          <Row title={tr("إظهار الشريط", "Afficher le bandeau")} hint={tr("يظهر بالرسائل المكتوبة أدناه.", "Il affiche les messages ci-dessous.")}>
            <Toggle label={tr("إظهار شريط الإعلانات", "Afficher le bandeau d’annonces")} on={s.announcement} onChange={() => !locked && void change({ announcement: !s.announcement })} />
          </Row>
          {settings.noList && <p className="mt-4 rounded-lg bg-[#FFF1D6] px-4 py-3 text-sm font-semibold leading-6 text-[#6b4600]">{listText()}</p>}
          {/* the older single message is folded into the saved list */}
          <AnnouncementEditor settings={s} locked={locked} onSave={(list) => void change({ announcements: list, announcementFr: "", announcementAr: "" })} />
        </section>
      )}

      {tab === "sections" && (
        <section className={card}>
          <Title hint={tr("أظهر أو أخفِ أقسام الصفحة الرئيسية للمتجر. القسم المخفي لا يظهر للزوار، ويمكنك إرجاعه في أي وقت.", "Affichez ou masquez les sections de la page d’accueil. Une section masquée disparaît pour les visiteurs, et revient quand vous voulez.")}>{tr("أقسام الصفحة الرئيسية", "Sections de la page d’accueil")}</Title>
          {settings.noSections && <p className="mt-4 rounded-lg bg-[#FFF1D6] px-4 py-3 text-sm font-semibold leading-6 text-[#6b4600]">{sectionsText()}</p>}
          {HOME_SECTIONS.map((sec) => {
            const shown = isSectionShown(s.hiddenSections, sec.id);
            return (
              <Row key={sec.id} title={tr(sec.ar, sec.fr)} hint={tr(sec.hintAr, sec.hintFr)}>
                <Toggle label={tr(sec.ar, sec.fr)} on={shown} onChange={() => !locked && void change({ hiddenSections: shown ? [...s.hiddenSections, sec.id] : s.hiddenSections.filter((x) => x !== sec.id) })} />
              </Row>
            );
          })}
          <p className="mt-4 text-sm leading-6 text-[#6b726c]">{tr("الواجهة العلوية (مع القائمة) والتذييل يظهران دائماً. لإضافة قسم جديد، يُضاف عبر الكود فيظهر هنا تلقائياً.", "La bannière du haut (avec le menu) et le pied de page restent toujours. Une nouvelle section ajoutée par le code apparaît ici automatiquement.")}</p>
        </section>
      )}

      {tab === "contact" && (
        <section className={card}>
          <Title hint={tr("طرق تواصل الزبائن معك من المتجر.", "Comment les clients vous contactent depuis la boutique.")}>{tr("التواصل", "Contact")}</Title>
          <Row title={tr("زر واتساب العائم", "Bouton WhatsApp flottant")} hint={tr("الزر الأخضر الثابت أسفل صفحات المتجر. باقي روابط واتساب لا تتأثر.", "Le bouton vert fixe en bas des pages. Les autres liens WhatsApp restent.")}>
            <Toggle label={tr("زر واتساب العائم", "Bouton WhatsApp flottant")} on={s.whatsappFloat} onChange={() => !locked && void change({ whatsappFloat: !s.whatsappFloat })} />
          </Row>
        </section>
      )}

      {tab === "users" && <AdminUsers demo={demo} me={admin} />}

      {tab === "system" && (
        <>
          <section className={card}>
            <h2 className="text-lg font-bold text-[#1d241f]">{tr("قاعدة البيانات (Supabase)", "Base de données (Supabase)")}</h2>
            <p className={`mt-3 inline-block rounded-lg px-4 py-1.5 text-sm font-bold ${connected ? "bg-[#DFF1E3] text-[#1F6B38]" : "bg-[#FDE8E4] text-[#A93A22]"}`}>
              {connected ? tr("مربوطة", "Connectée") : supabaseConfigured ? tr("مفاتيح الربط موجودة، لكنك في وضع المعاينة", "Clés présentes, mais vous êtes en aperçu") : tr("غير مربوطة", "Non connectée")}
            </p>
            <ol className="mt-4 list-decimal space-y-2 ps-5 text-sm leading-6 text-[#3a4a3f]">
              <li>{tr("انسخ ملف SQL بالزر أدناه، ثم الصقه في Supabase داخل SQL Editor واضغط Run. إذا سبق أن شغّلته، فشغّله من جديد لإضافة الجداول والخيارات الجديدة.", "Copiez le fichier SQL avec le bouton ci-dessous, collez-le dans SQL Editor de Supabase puis cliquez sur Run. Déjà exécuté ? Relancez-le pour ajouter les nouvelles tables et options.")}</li>
              <li>{tr("ضع", "Ajoutez")} <bdi dir="ltr" className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_URL</bdi> {tr("و", "et")} <bdi dir="ltr" className="font-mono text-xs">NEXT_PUBLIC_SUPABASE_ANON_KEY</bdi> {tr("في ملف", "dans")} <bdi dir="ltr">.env.local</bdi> {tr("وفي إعدادات Vercel، ثم أعد النشر.", "et dans les réglages Vercel, puis redéployez.")}</li>
              <li>{tr("لمتجر جديد: أنشئ في Supabase مستخدماً بكلمة مرور طويلة وعشوائية، ثم اربطه باسم ورمز عبر الدالة admin_create في SQL Editor، وعطّل التسجيل العمومي.", "Nouvelle boutique : créez dans Supabase un utilisateur avec un mot de passe long et aléatoire, liez-le à un nom et un code avec la fonction admin_create dans SQL Editor, puis désactivez l’inscription publique.")}</li>
            </ol>
            <button type="button" onClick={() => void copySql()} className="akal-btn rounded-lg! mt-4 h-11 px-6 text-sm">{copied === "ok" ? tr("تم النسخ ✓", "Copié ✓") : tr("نسخ ملف SQL", "Copier le fichier SQL")}</button>
            {copied === "failed" && <p className="mt-2 text-sm text-red-600">{tr("تعذّر النسخ. افتح الملف", "Copie impossible. Ouvrez le fichier")} <bdi dir="ltr">supabase/schema.sql</bdi> {tr("وانسخه يدوياً.", "et copiez-le à la main.")}</p>}
          </section>

          <section className={card}>
            <h2 className="text-lg font-bold text-[#1d241f]">{tr("الحساب", "Compte")}</h2>
            <dl className="mt-3 flex flex-col text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-t border-black/[0.06] py-2.5 first:border-0"><dt className="text-[#8a8f88]">{k}</dt><dd className="min-w-0 truncate font-semibold"><bdi>{v}</bdi></dd></div>
              ))}
            </dl>
          </section>
        </>
      )}
    </div>
  );
}
