"use client";

// The messages of the shop's announcement bar: change, remove, add, then save them together.

import { useEffect, useRef, useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  AMOUNT_TOKEN, DEFAULT_ANNOUNCEMENTS, MAX_ANNOUNCEMENTS, announcementList,
  type Announcement, type StoreSettings,
} from "../../lib/store-settings";
import { tr } from "./admin-lang";

type Draft = Announcement & { id: number };

/** What would be saved: trimmed, without the rows left empty. */
const clean = (list: Announcement[]): Announcement[] =>
  list.map(({ fr, ar }) => ({ fr: fr.trim(), ar: ar.trim() })).filter((m) => m.fr || m.ar);

type Props = { settings: StoreSettings; locked: boolean; onSave: (list: Announcement[]) => void };

export default function AnnouncementEditor({ settings, locked, onSave }: Props) {
  const { announcements, announcementFr, announcementAr } = settings;
  const nextId = useRef(0);
  const withIds = (list: Announcement[]): Draft[] => list.map((m) => ({ ...m, id: ++nextId.current }));
  const saved = () => announcementList({ announcements, announcementFr, announcementAr });
  const [drafts, setDrafts] = useState<Draft[]>(() => withIds(saved()));

  // the saved messages arrive after the first render
  useEffect(() => { setDrafts(withIds(saved())); }, [announcements, announcementFr, announcementAr]);

  const changed = JSON.stringify(clean(drafts)) !== JSON.stringify(clean(saved()));
  const edit = (id: number, patch: Partial<Announcement>) => setDrafts((list) => list.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const field = "mt-1 box-border block h-11 w-full rounded-lg border border-solid border-black/10 bg-white px-3 text-sm font-normal outline-none focus:border-[#1E504D]";
  const quiet = "flex h-11 items-center gap-2 rounded-lg border border-solid border-[#1E504D]/30 bg-white px-4 text-sm font-bold text-[#1E504D] disabled:opacity-50";

  return (
    <form className="mt-5" onSubmit={(e) => { e.preventDefault(); onSave(clean(drafts)); }}>
      <h3 className="font-bold text-[#1d241f]">{tr("رسائل الشريط", "Messages du bandeau")}</h3>
      <p className="text-sm leading-6 text-[#6b726c]">
        {tr("تظهر في المتجر بهذا الترتيب. إن كتبت لغة واحدة ظهرت في اللغتين. اكتب ", "Ils s’affichent dans cet ordre. Rempli dans une seule langue, un message s’affiche dans les deux. Écrivez ")}
        <bdi dir="ltr" className="rounded bg-[#F2F0EA] px-1.5 font-mono text-xs">{AMOUNT_TOKEN}</bdi>
        {tr(" مكان مبلغ التوصيل المجاني، فيتغير وحده عند تغيير المبلغ.", " à la place du seuil de livraison offerte : il suivra vos changements.")}
      </p>

      <ol className="mt-3 flex flex-col gap-3">
        {drafts.map((m, i) => (
          <li key={m.id} className="rounded-lg bg-[#F6F4EF] p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-[#1d241f]">{tr(`الرسالة ${i + 1}`, `Message ${i + 1}`)}</p>
              <button type="button" onClick={() => setDrafts((list) => list.filter((x) => x.id !== m.id))}
                className="flex items-center gap-1.5 rounded-lg bg-[#FDE8E4] px-3 py-1.5 text-xs font-bold text-red-600">
                <Trash2 size={14} aria-hidden="true" />{tr("حذف", "Supprimer")}
              </button>
            </div>
            <div className="mt-2 grid gap-2 lg:grid-cols-2">
              <label className="text-xs font-semibold text-[#6b726c]">{tr("بالعربية", "En arabe")}
                <input value={m.ar} dir="rtl" maxLength={120} onChange={(e) => edit(m.id, { ar: e.target.value })} className={field} />
              </label>
              <label className="text-xs font-semibold text-[#6b726c]">{tr("بالفرنسية", "En français")}
                <input value={m.fr} dir="ltr" maxLength={120} onChange={(e) => edit(m.id, { fr: e.target.value })} className={field} />
              </label>
            </div>
          </li>
        ))}
      </ol>
      {!clean(drafts).length && <p className="mt-3 text-sm font-semibold text-[#7a5a00]">{tr("لا توجد رسائل: لن يظهر الشريط في المتجر.", "Aucun message : le bandeau ne s’affichera pas.")}</p>}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={drafts.length >= MAX_ANNOUNCEMENTS} onClick={() => setDrafts((list) => [...list, ...withIds([{ fr: "", ar: "" }])])} className={quiet}>
          <Plus size={16} aria-hidden="true" />{tr("إضافة رسالة", "Ajouter un message")}
        </button>
        <button type="button" onClick={() => setDrafts(withIds(DEFAULT_ANNOUNCEMENTS))} className={quiet}>
          <RotateCcw size={16} aria-hidden="true" />{tr("استرجاع الرسائل الأصلية", "Messages d’origine")}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={locked || !changed} className="akal-btn rounded-lg! h-11 px-6 text-sm disabled:opacity-50">{tr("حفظ الرسائل", "Enregistrer les messages")}</button>
        {changed && <p className="text-sm font-semibold text-[#7a5a00]">{tr("تغييرات لم تُحفظ بعد.", "Modifications non enregistrées.")}</p>}
      </div>
    </form>
  );
}
