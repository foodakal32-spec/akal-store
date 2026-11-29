"use client";

// Dashboard users: owners add and remove staff, who sign in with a username and a 6-digit code.
// The rules are enforced in the database (supabase/users.sql); this page only asks.

import { useCallback, useEffect, useState } from "react";
import { getSupabase } from "../../lib/supabase";
import { card } from "./admin-ui";
import { roleLabel, type Identity } from "./admin-data";
import { tr } from "./admin-lang";

type User = { username: string; full_name: string; role: "owner" | "staff" };

const problem = (message: string) => {
  if (/not_owner/.test(message)) return tr("فقط مدير المتجر يمكنه إدارة المستخدمين.", "Seul le gérant peut gérer les utilisateurs.");
  if (/bad_username/.test(message)) return tr("اسم المستخدم: من 3 إلى 30 حرفاً لاتينياً أو رقماً، دون مسافات (يُسمح بـ . و _ و -).", "Nom d’utilisateur : 3 à 30 lettres latines ou chiffres, sans espaces (. _ - autorisés).");
  if (/weak_pin/.test(message)) return tr("الرمز 6 أرقام، ولا يكون رقماً مكرراً ولا 123456 أو 654321.", "Code de 6 chiffres, ni un chiffre répété, ni 123456 ou 654321.");
  if (/username_taken/.test(message)) return tr("اسم المستخدم مستعمل من قبل.", "Ce nom d’utilisateur est déjà pris.");
  if (/schema cache|does not exist/i.test(message)) return tr("إدارة المستخدمين تحتاج تحديث قاعدة البيانات: شغّل أمر SQL الخاص بالمستخدمين في Supabase ثم حدّث الصفحة.", "La gestion des utilisateurs nécessite une mise à jour de la base : exécutez le SQL des utilisateurs dans Supabase puis rechargez.");
  return message;
};

const EMPTY = { username: "", pin: "" };

export default function AdminUsers({ demo, me }: { demo: boolean; me: Identity }) {
  const [users, setUsers] = useState<User[]>(() => (demo ? [{ username: "demo", full_name: me.name, role: "owner" }] : []));
  const [form, setForm] = useState(EMPTY);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState("");
  const [showPin, setShowPin] = useState(false);

  const load = useCallback(async () => {
    if (demo) return;
    const { data, error } = await getSupabase()!.rpc("admin_list_users");
    if (error) setLoadError(problem(error.message));
    else { setLoadError(""); setUsers((data ?? []) as User[]); }
  }, [demo]);
  useEffect(() => { void load(); }, [load]);

  const field = "mt-1.5 box-border block h-11 w-full rounded-lg border border-solid border-black/10 bg-white px-3 text-sm outline-none focus:border-[#1E504D]";
  const set = (k: keyof typeof EMPTY, v: string) => { setForm((f) => ({ ...f, [k]: v })); setNote(null); };

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const username = form.username.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) return setNote({ ok: false, text: problem("bad_username") });
    if (!/^\d{6}$/.test(form.pin) || /^(\d)\1{5}$/.test(form.pin) || ["123456", "654321"].includes(form.pin)) return setNote({ ok: false, text: problem("weak_pin") });
    if (users.some((u) => u.username === username)) return setNote({ ok: false, text: problem("username_taken") });

    setBusy(true);
    if (demo) setUsers((list) => [...list, { username, full_name: username, role: "staff" }]);
    else {
      // the database also wants a display name: the username serves as one
      const { error } = await getSupabase()!.rpc("admin_add_user", { p_username: username, p_pin: form.pin, p_full_name: username });
      if (error) { setBusy(false); return setNote({ ok: false, text: problem(error.message) }); }
      await load();
    }
    setBusy(false);
    setForm(EMPTY);
    setShowPin(false);
    setNote({ ok: true, text: demo ? tr("أُضيف في المعاينة فقط، ولا يمكنه الدخول.", "Ajouté dans l’aperçu seulement : il ne peut pas se connecter.") : tr(`تم إنشاء المستخدم «${username}». أعطه اسم المستخدم والرمز.`, `Utilisateur « ${username} » créé. Donnez-lui son nom d’utilisateur et son code.`) });
  }

  async function remove(username: string) {
    setNote(null);
    if (demo) setUsers((list) => list.filter((u) => u.username !== username));
    else {
      const { error } = await getSupabase()!.rpc("admin_remove_user", { p_username: username });
      if (error) setNote({ ok: false, text: problem(error.message) });
      await load();
    }
    setRemoving("");
  }

  if (me.role !== "owner")
    return <section className={card}><p className="font-semibold text-[#6b726c]">{problem("not_owner")}</p></section>;
  if (loadError)
    return <section className={card}><p role="alert" className="text-sm font-semibold leading-6 text-red-600">{loadError}</p></section>;

  return (
    <>
      <section className={card}>
        <h2 className="text-lg font-bold text-[#1d241f]">{tr("المستخدمون", "Utilisateurs")}</h2>
        <p className="mt-1 text-sm text-[#6b726c]">{tr("من يمكنه الدخول إلى لوحة التحكم.", "Qui peut entrer dans le tableau de bord.")}</p>
        <ul className="mt-3 flex flex-col divide-y divide-black/[0.09]">
          {users.map((u) => (
            <li key={u.username} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-40">
                <p className="truncate font-bold text-[#1d241f]">{u.full_name || u.username}</p>
                {u.full_name && u.full_name !== u.username && <p className="text-xs text-[#6b726c]"><bdi dir="ltr">{u.username}</bdi></p>}
              </div>
              <span className={`rounded-lg px-3 py-1 text-xs font-bold ${u.role === "owner" ? "bg-[#d8ff7c] text-[#1a220b]" : "bg-[#F2F0EA] text-[#3a4a3f]"}`}>{roleLabel(u.role)}</span>
              {u.role === "staff" && (removing === u.username ? (
                <span className="flex gap-2">
                  <button type="button" onClick={() => void remove(u.username)} className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white">{tr("تأكيد الحذف", "Confirmer")}</button>
                  <button type="button" onClick={() => setRemoving("")} className="rounded-lg bg-[#F2F0EA] px-3 py-1.5 text-xs font-semibold">{tr("إلغاء", "Annuler")}</button>
                </span>
              ) : (
                <button type="button" onClick={() => setRemoving(u.username)} className="rounded-lg bg-[#FDE8E4] px-3 py-1.5 text-xs font-bold text-red-600">{tr("حذف", "Supprimer")}</button>
              ))}
            </li>
          ))}
        </ul>
      </section>

      <form onSubmit={add} className={card}>
        <h2 className="text-lg font-bold text-[#1d241f]">{tr("إضافة مستخدم جديد", "Ajouter un utilisateur")}</h2>
        <p className="mt-1 text-sm leading-6 text-[#6b726c]">{tr("يُنشأ بصفة «موظف»: يستعمل كل صفحات اللوحة، لكنه لا يستطيع إضافة المستخدمين أو حذفهم.", "Il est créé comme « Employé » : il utilise toutes les pages, mais ne peut ni ajouter ni supprimer des utilisateurs.")}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">{tr("اسم المستخدم (بالحروف اللاتينية)", "Nom d’utilisateur")}
            <input dir="ltr" value={form.username} maxLength={30} autoComplete="off" autoCapitalize="none" onChange={(e) => set("username", e.target.value)} className={field} />
          </label>
          <div className="text-sm font-semibold">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="new-user-pin">{tr("الرمز السري (6 أرقام)", "Code secret (6 chiffres)")}</label>
              <button type="button" aria-pressed={showPin} onClick={() => setShowPin((v) => !v)} className="text-xs font-bold text-[#1E504D] underline">{showPin ? tr("إخفاء الرمز", "Masquer le code") : tr("إظهار الرمز", "Afficher le code")}</button>
            </div>
            <input id="new-user-pin" dir="ltr" type={showPin ? "text" : "password"} inputMode="numeric" value={form.pin} maxLength={6} autoComplete="new-password" onChange={(e) => set("pin", e.target.value.replace(/\D/g, ""))} className={field} />
          </div>
        </div>
        <button type="submit" disabled={busy} className="akal-btn rounded-lg! mt-4 h-11 px-6 text-sm disabled:opacity-50">{busy ? tr("جارٍ الإنشاء…", "Création…") : tr("إنشاء المستخدم", "Créer l’utilisateur")}</button>
        {note && <p role="status" className={`mt-3 text-sm font-semibold leading-6 ${note.ok ? "text-[#1F6B38]" : "text-red-600"}`}>{note.text}</p>}
      </form>
    </>
  );
}
