"use client";

// Following each order's delivery: where it stands, since when, and the carrier's tracking number.

import { useEffect, useState } from "react";
import { cityLabel } from "../checkout-data";
import { card, fmt, GREEN, Icon, ICONS } from "./admin-ui";
import { STATUSES, type AdminOrder, type OrdersStore, type Status } from "./admin-data";
import { dateLabel, StatusBadge } from "./admin-orders";
import { displayPhone } from "./orders";
import { WhatsAppIcon } from "./brand-icons";
import { getAdminLang, tr } from "./admin-lang";

type Filter = "active" | "delivered" | "all";

const steps = () => STATUSES.filter((s) => s.id !== "cancelled");

/** What the current step means, in a sentence. */
const describe = (status: Status) =>
  ({
    new: tr("وصل الطلب وينتظر التأكيد.", "Commande reçue, en attente de confirmation."),
    confirmed: tr("تم تأكيد الطلب، وهو ينتظر الإرسال.", "Commande confirmée, en attente d’expédition."),
    shipped: tr("الطلب في طريقه إلى الزبون.", "La commande est en route vers le client."),
    delivered: tr("تم تسليم الطلب إلى الزبون.", "Commande remise au client."),
    cancelled: tr("الطلب ملغى.", "Commande annulée."),
  })[status];

/** The four steps on one line: done ones are ticked, the current one is ringed. */
function Timeline({ status }: { status: Status }) {
  const list = steps();
  const reached = list.findIndex((s) => s.id === status);
  const line = (on: boolean, hidden: boolean) => <span className={`h-0.5 flex-1 ${hidden ? "invisible" : ""}`} style={{ background: on ? GREEN : "#DDD9D0" }} />;

  return (
    <ol className="flex items-start">
      {list.map((s, i) => {
        const current = i === reached;
        const done = i <= reached;
        return (
          <li key={s.id} aria-current={current ? "step" : undefined} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <span aria-hidden="true" className="flex h-6 w-full items-center">
              {line(done, i === 0)}
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${current ? "shadow-[0_0_0_4px_#DCE9E5]" : ""}`}>
                {done
                  ? <span className="flex h-5 w-5 items-center justify-center rounded-full text-white" style={{ background: GREEN }}><Icon d={ICONS.check} size={12} /></span>
                  : <span className="box-border h-3.5 w-3.5 rounded-full border-2 border-solid border-[#CFCAC0] bg-white" />}
              </span>
              {line(i < reached, i === list.length - 1)}
            </span>
            <span className={`px-0.5 text-center text-xs leading-4 ${current ? "font-extrabold text-[#1E504D]" : done ? "font-semibold text-[#1E504D]" : "text-[#8a8f88]"}`}>{s.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function TrackingCard({ order: o, store }: { order: AdminOrder; store: OrdersStore }) {
  const [number, setNumber] = useState(o.tracking);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setNumber(o.tracking), [o.tracking]);

  const list = steps();
  const next = list[list.findIndex((s) => s.id === o.status) + 1];
  // a new order has not changed yet, so its date is the order's own
  const since = o.status === "new" ? o.createdAt : o.statusAt;
  const message = [
    tr(`السلام عليكم ${o.name}، معكم متجر أكال.`, `Bonjour ${o.name}, ici la boutique AKAL.`),
    tr(`طلبكم رقم ${o.id}: ${describe(o.status)}`, `Votre commande n° ${o.id} : ${describe(o.status)}`),
    ...(o.tracking ? [tr(`رقم التتبع: ${o.tracking}`, `Numéro de suivi : ${o.tracking}`)] : []),
  ].join("\n");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const error = await store.setTracking(o.key, number.trim());
    setBusy(false);
    setNote(error ? { ok: false, text: error } : { ok: true, text: tr("تم حفظ رقم التتبع ✓", "Numéro de suivi enregistré ✓") });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(o.tracking);
      setNote({ ok: true, text: tr("تم النسخ ✓", "Copié ✓") });
    } catch {
      setNote({ ok: false, text: tr("تعذّر النسخ.", "Copie impossible.") });
    }
  }

  const button = "flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-bold";

  return (
    <li className={`${card} flex flex-col gap-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-extrabold text-[#1d241f]">{o.name}</p>
          <p className="flex flex-wrap gap-x-3 text-xs text-[#6b726c]">
            <bdi dir="ltr" className="select-all font-semibold">{o.id}</bdi>
            <span>{cityLabel(o.city, getAdminLang())}</span>
            <bdi dir="ltr">{displayPhone(o.phone)}</bdi>
            <span className="font-semibold">{fmt(o.total)}</span>
          </p>
        </div>
        <StatusBadge status={o.status} />
      </div>

      <div className="rounded-lg bg-[#F6F4EF] px-2 py-3">
        <Timeline status={o.status} />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-solid border-black/[0.08] px-2 pt-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1d241f]">{describe(o.status)}</p>
            {since && <p className="mt-0.5 text-xs text-[#8a8f88]">{dateLabel(since)}</p>}
          </div>
          {next && (
            <button type="button" onClick={() => void store.setStatus(o.key, next.id)} className={`${button} border border-solid border-[#1E504D]/30 bg-white text-[#1E504D] hover:bg-[#EAF1EF]`}>
              {tr("نقل إلى:", "Passer à :")} {next.label}
            </button>
          )}
        </div>
      </div>

      <form onSubmit={save} className="flex flex-wrap items-end gap-2">
        <label className="min-w-0 flex-1 basis-48 text-xs font-semibold text-[#6b726c]">
          {tr("رقم التتبع", "Numéro de suivi")}
          <input dir="ltr" value={number} maxLength={60} disabled={store.noTracking} onChange={(e) => { setNumber(e.target.value); setNote(null); }}
            placeholder={tr("الرقم من شركة التوصيل", "Numéro donné par le transporteur")}
            className="mt-1 box-border block h-10 w-full rounded-lg border border-solid border-black/10 bg-white px-3 text-sm font-bold text-[#1d241f] outline-none placeholder:font-normal focus:border-[#1E504D]" />
        </label>
        <button disabled={busy || store.noTracking || number.trim() === o.tracking} className={`${button} text-white disabled:opacity-40`} style={{ background: GREEN }}>{tr("حفظ", "Enregistrer")}</button>
        {o.tracking && <button type="button" onClick={() => void copy()} className={`${button} bg-[#F2F0EA] text-[#1E504D]`}>{tr("نسخ", "Copier")}</button>}
        <a href={`https://wa.me/${o.phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={`${button} bg-[#1F8F45] text-white hover:bg-[#19763a]`}>
          <WhatsAppIcon bodyColor="#1F8F45" className="h-5 w-5" />{tr("إرسال الحالة للزبون", "Envoyer le suivi")}
        </a>
      </form>
      {note && <p role="status" className={`text-xs font-semibold ${note.ok ? "text-[#1F6B38]" : "text-red-600"}`}>{note.text}</p>}
    </li>
  );
}

export default function TrackingList({ orders: store, onOpenOrders }: { orders: OrdersStore; onOpenOrders: () => void }) {
  const [filter, setFilter] = useState<Filter>("active");
  const [q, setQ] = useState("");

  const live = store.orders.filter((o) => o.status !== "cancelled");
  const matches = (o: AdminOrder, f: Filter) => f === "all" || (f === "delivered") === (o.status === "delivered");
  const needle = q.trim().toLowerCase();
  const shown = live.filter(
    (o) => matches(o, filter) && (!needle || [o.id, o.name, o.tracking, displayPhone(o.phone).replace(/ /g, ""), o.city, cityLabel(o.city, "ar")].join(" ").toLowerCase().includes(needle)),
  );
  const filters: [Filter, string][] = [["active", tr("قيد التنفيذ", "En cours")], ["delivered", tr("تم التسليم", "Livrées")], ["all", tr("الكل", "Toutes")]];

  return (
    <>
      <section className={`${card} shrink-0`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex h-11 min-w-0 max-w-80 flex-1 basis-56 items-center gap-2 rounded-lg bg-[#F2F0EA] px-4 text-[#8a8f88]">
            <Icon d={ICONS.search} size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("الاسم، رقم الطلب، رقم التتبع", "Nom, n° de commande, suivi")} aria-label={tr("بحث", "Rechercher")} className="w-full min-w-0 bg-transparent text-sm text-[#1d241f] outline-none" />
          </label>
          <button type="button" onClick={onOpenOrders} className="rounded-lg bg-[#F2F0EA] px-4 py-2 text-sm font-semibold text-[#1E504D]">{tr("فتح صفحة الطلبات", "Voir les commandes")}</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {filters.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${filter === id ? "text-white" : "bg-[#F2F0EA] text-[#6b726c]"}`}
              style={filter === id ? { background: GREEN } : undefined}>{label} ({live.filter((o) => matches(o, id)).length})</button>
          ))}
        </div>
        {store.noTracking && <p className="mt-3 rounded-lg bg-[#FFF1D6] px-4 py-3 text-sm font-semibold leading-6 text-[#6b4600]">{tr("رقم التتبع يحتاج تحديث قاعدة البيانات: انسخ ملف SQL من «خصائص المتجر» ← «الحساب والربط»، وشغّله في Supabase، ثم حدّث الصفحة.", "Le numéro de suivi nécessite une mise à jour de la base : copiez le fichier SQL (Boutique > Compte et connexion), exécutez-le dans Supabase puis rechargez la page.")}</p>}
      </section>

      {store.loading ? (
        <p className={`${card} text-center text-[#9a9f98]`}>{tr("جارٍ التحميل…", "Chargement…")}</p>
      ) : !shown.length ? (
        <p className={`${card} text-center font-semibold text-[#6b726c]`}>{tr("لا توجد طلبات هنا.", "Aucune commande ici.")}</p>
      ) : (
        <ul className="flex shrink-0 flex-col gap-3">
          {shown.map((o) => <TrackingCard key={o.key} order={o} store={store} />)}
        </ul>
      )}
    </>
  );
}
