"use client";

import { useState } from "react";
import { cityLabel } from "../checkout-data";
import { sizeLabel } from "../product-data";
import { card, fmt, GREEN, Icon, ICONS } from "./admin-ui";
import { STATUSES, statusOf, type AdminOrder, type OrdersStore, type Status } from "./admin-data";
import { displayPhone, itemName } from "./orders";
import { WhatsAppIcon } from "./brand-icons";
import { getProducts } from "../../lib/store-products";
import { getAdminLang, tr } from "./admin-lang";

export const dateLabel = (iso: string) =>
  new Date(iso).toLocaleString(tr("ar-MA-u-nu-latn", "fr-FR"), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export function StatusBadge({ status }: { status: Status }) {
  const s = statusOf(status);
  return (
    <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-bold" style={{ background: s.bg, color: s.fg }}>
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-current" />{s.label}
    </span>
  );
}

export default function OrdersView({ store }: { store: OrdersStore }) {
  const [filter, setFilter] = useState<Status | "all">("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState("");

  const needle = q.trim().toLowerCase();
  const shown = store.orders.filter(
    (o) =>
      (filter === "all" || o.status === filter) &&
      (!needle || [o.id, o.name, displayPhone(o.phone).replace(/ /g, ""), o.city, cityLabel(o.city, "ar")].join(" ").toLowerCase().includes(needle)),
  );
  const tabs = [{ id: "all" as const, label: tr("الكل", "Toutes") }, ...STATUSES];

  return (
    <section className={`${card} flex flex-col lg:min-h-0 lg:flex-1`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-[#1d241f]">{tr("الطلبات", "Commandes")}</h2>
        <div className="flex flex-1 items-center justify-end gap-2.5 max-sm:basis-full">
          <label className="flex h-11 min-w-0 max-w-72 flex-1 items-center gap-2 rounded-lg bg-[#F2F0EA] px-4 text-[#8a8f88]">
            <Icon d={ICONS.search} size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("رقم الطلب، الاسم، الهاتف، المدينة", "N°, nom, téléphone, ville")} aria-label={tr("بحث في الطلبات", "Rechercher une commande")} className="w-full min-w-0 bg-transparent text-sm text-[#1d241f] outline-none" />
          </label>
          <button type="button" onClick={() => void store.reload()} className="h-11 rounded-lg bg-[#F2F0EA] px-5 text-sm font-semibold text-[#1E504D]">{tr("تحديث", "Actualiser")}</button>
        </div>
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        {tabs.map((tab) => {
          const n = tab.id === "all" ? store.orders.length : store.orders.filter((o) => o.status === tab.id).length;
          const active = filter === tab.id;
          return (
            <button key={tab.id} type="button" aria-pressed={active} onClick={() => setFilter(tab.id)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold ${active ? "text-white" : "bg-[#F2F0EA] text-[#6b726c]"}`}
              style={active ? { background: GREEN } : undefined}>{tab.label} ({n})</button>
          );
        })}
      </div>

      <div className="mt-3 lg:min-h-0 lg:flex-1 lg:overflow-auto">
        {store.loading ? (
          <p className="py-8 text-center text-[#9a9f98]">{tr("جارٍ التحميل…", "Chargement…")}</p>
        ) : !shown.length ? (
          <p className="rounded-lg bg-[#F6F4EF] p-8 text-center font-semibold text-[#6b726c]">{store.orders.length ? tr("لا توجد طلبات مطابقة.", "Aucune commande ne correspond.") : tr("لا توجد طلبات بعد.", "Aucune commande pour le moment.")}</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {shown.map((o) => (
              <OrderRow key={o.key} order={o} expanded={open === o.key} onToggle={() => setOpen(open === o.key ? "" : o.key)} onStatus={(s) => void store.setStatus(o.key, s)} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

const piecesLabel = (n: number) => (getAdminLang() === "fr" ? `${n} article${n > 1 ? "s" : ""}` : n === 1 ? "قطعة واحدة" : n === 2 ? "قطعتان" : n <= 10 ? `${n} قطع` : `${n} قطعة`);

/** The shop's own picture of a product: an address sent with an order is never loaded. */
const pictureOf = (slug: string) => getProducts().find((p) => p.slug === slug)?.images[0] ?? "/assets/akal/placeholder.svg";

function Detail({ icon, label, children }: { icon: string; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF1EF] text-[#1E504D]"><Icon d={icon} size={16} /></span>
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-semibold text-[#6b726c]">{label}</dt>
        <dd className="text-[15px] font-bold leading-6 text-[#1d241f] [overflow-wrap:anywhere]">{children}</dd>
      </div>
    </div>
  );
}

/** The usual steps of an order, with cancelling kept apart. */
function StatusSteps({ status, onStatus }: { status: Status; onStatus: (s: Status) => void }) {
  const steps = STATUSES.filter((s) => s.id !== "cancelled");
  const reached = steps.findIndex((s) => s.id === status);
  const cancelled = status === "cancelled";

  return (
    <div className="rounded-lg border border-black/[0.08] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-[15px] font-bold text-[#1d241f]">{tr("حالة الطلب", "Statut de la commande")}</h4>
        <button type="button" aria-pressed={cancelled} onClick={() => !cancelled && onStatus("cancelled")}
          className={`rounded-full border px-3 py-1 text-[13px] font-bold ${cancelled ? "border-[#A93A22] bg-[#A93A22] text-white" : "border-[#A93A22]/30 text-[#A93A22] hover:bg-[#FDE8E4]"}`}>
          {cancelled ? tr("الطلب ملغى", "Commande annulée") : tr("إلغاء الطلب", "Annuler la commande")}
        </button>
      </div>
      <ol className="mt-2 grid grid-cols-4 gap-1.5 max-sm:grid-cols-2">
        {steps.map((s, i) => {
          const current = i === reached;
          const done = i < reached;
          return (
            <li key={s.id}>
              <button type="button" aria-pressed={current} onClick={() => !current && onStatus(s.id)}
                className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border px-2 text-sm font-bold transition-colors ${
                  current ? "border-[#1E504D] bg-[#1E504D] text-white" : done ? "border-[#1E504D]/25 bg-[#EAF1EF] text-[#1E504D]" : "border-black/[0.08] text-[#5f675f] hover:border-[#1E504D]/40"
                }`}>
                <span aria-hidden="true" className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs ${current ? "bg-white text-[#1E504D]" : done ? "bg-[#1E504D] text-white" : "bg-[#F2F0EA]"}`}>
                  {done ? <Icon d={ICONS.check} size={13} /> : i + 1}
                </span>
                <span className="whitespace-nowrap">{s.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function OrderRow({ order: o, expanded, onToggle, onStatus }: { order: AdminOrder; expanded: boolean; onToggle: () => void; onStatus: (s: Status) => void }) {
  const wa = `https://wa.me/${o.phone.replace(/\D/g, "")}?text=${encodeURIComponent(tr(`السلام عليكم ${o.name}، معكم متجر أكال بخصوص طلبكم رقم ${o.id}.`, `Bonjour ${o.name}, ici la boutique AKAL au sujet de votre commande n° ${o.id}.`))}`;
  const action = "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-bold";
  const pieces = o.items.reduce((n, i) => n + i.qty, 0);
  const tone = statusOf(o.status);

  return (
    <li className={`overflow-hidden rounded-lg border bg-white transition-shadow ${expanded ? "border-[#1E504D]/35 shadow-[0_10px_30px_rgba(30,80,77,0.12)]" : "border-black/[0.09] hover:shadow-[0_4px_16px_rgba(0,0,0,0.07)]"}`}>
      <button type="button" onClick={onToggle} aria-expanded={expanded} className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 text-start">
        <span className="flex min-w-0 flex-1 basis-56 items-center gap-2.5">
          <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-extrabold" style={{ background: tone.bg, color: tone.fg }}>{o.name.trim().charAt(0).toUpperCase()}</span>
          <span className="min-w-0">
            <span className="block truncate text-base font-extrabold leading-6 text-[#1d241f]">{o.name}</span>
            <span className="flex flex-wrap items-center gap-x-3 text-xs text-[#5f675f]">
              <span className="flex items-center gap-1 font-semibold"><Icon d={ICONS.pin} size={12} />{cityLabel(o.city, getAdminLang())}</span>
              <span>{piecesLabel(pieces)}</span>
              <span>{dateLabel(o.createdAt)}</span>
            </span>
          </span>
        </span>
        <span className="flex items-center gap-3 max-sm:w-full max-sm:justify-between">
          <StatusBadge status={o.status} />
          <span className="whitespace-nowrap text-lg font-extrabold text-[#1E504D]">{fmt(o.total)}</span>
          <span aria-hidden="true" className={`flex h-7 w-7 items-center justify-center rounded-full bg-[#F2F0EA] text-[#1E504D] transition-transform ${expanded ? "rotate-180" : ""}`}><Icon d={ICONS.chevron} size={15} /></span>
        </span>
      </button>

      {expanded && (
        <div className="@container flex flex-col gap-3 border-t border-black/[0.08] bg-[#F6F4EF] p-3">
          <p className="text-xs text-[#5f675f]">{tr("رقم الطلب:", "Commande n° :")} <bdi dir="ltr" className="select-all font-bold text-[#1d241f]">{o.id}</bdi></p>

          <div className="grid items-start gap-3 @xl:grid-cols-[1fr_1.2fr]">
            <section className="rounded-lg border border-black/[0.08] bg-white p-4">
              <h4 className="text-[15px] font-bold text-[#1d241f]">{tr("معلومات الزبون", "Client")}</h4>
              <dl className="mt-1 divide-y divide-black/[0.07]">
                <Detail icon={ICONS.phone} label={tr("رقم الهاتف", "Téléphone")}><bdi dir="ltr" className="text-lg tracking-wide">{displayPhone(o.phone)}</bdi></Detail>
                <Detail icon={ICONS.pin} label={tr("عنوان التوصيل", "Adresse de livraison")}>{cityLabel(o.city, getAdminLang())}<span className="block font-medium text-[#3a423b]"><bdi>{o.address}</bdi></span></Detail>
                {o.note && <Detail icon={ICONS.note} label={tr("ملاحظة الزبون", "Note du client")}><bdi className="block rounded-lg bg-[#FFF1D6] px-3 py-1.5 font-semibold text-[#6b4600]">{o.note}</bdi></Detail>}
              </dl>
              <div className="mt-1.5 flex gap-2">
                <a href={wa} target="_blank" rel="noopener noreferrer" className={`${action} bg-[#1F8F45] text-white hover:bg-[#19763a]`}><WhatsAppIcon bodyColor="#1F8F45" className="h-5 w-5" />{tr("واتساب", "WhatsApp")}</a>
                <a href={`tel:${o.phone}`} className={`${action} border border-[#1E504D]/30 text-[#1E504D] hover:bg-[#EAF1EF]`}><Icon d={ICONS.phone} size={15} />{tr("اتصال", "Appeler")}</a>
              </div>
            </section>

            <section className="rounded-lg border border-black/[0.08] bg-white p-4">
              <h4 className="text-[15px] font-bold text-[#1d241f]">{tr("المنتجات", "Articles")} <span className="font-semibold text-[#6b726c]">({piecesLabel(pieces)})</span></h4>
              <ul className="mt-1 divide-y divide-black/[0.07]">
                {o.items.map((i) => (
                  <li key={`${i.slug}-${i.size}`} className="flex items-center gap-3 py-2.5">
                    <img src={pictureOf(i.slug)} alt="" className="h-12 w-12 shrink-0 rounded-lg bg-[#F2F0EA] object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-bold leading-6 text-[#1d241f]">{itemName(i.slug, i.name, getAdminLang())}</p>
                      <p className="flex flex-wrap items-center gap-x-2 text-xs text-[#5f675f]">
                        <span className="rounded-md bg-[#F2F0EA] px-2 py-0.5 font-semibold">{sizeLabel(i.size, getAdminLang())}</span>
                        <span className="whitespace-nowrap">{tr("الكمية:", "Qté :")} <b className="text-[#1d241f]">{i.qty}</b> × {fmt(i.price)}</span>
                      </p>
                    </div>
                    <p className="shrink-0 whitespace-nowrap text-[15px] font-bold text-[#1d241f]">{fmt(i.qty * i.price)}</p>
                  </li>
                ))}
              </ul>
              <dl className="border-t border-black/[0.09] pt-2.5 text-sm">
                <div className="flex justify-between"><dt className="text-[#5f675f]">{tr("المجموع الفرعي", "Sous-total")}</dt><dd className="font-semibold">{fmt(o.subtotal)}</dd></div>
                <div className="mt-0.5 flex justify-between"><dt className="text-[#5f675f]">{tr("التوصيل", "Livraison")}</dt><dd className="font-semibold">{o.shipping ? fmt(o.shipping) : tr("مجاني", "Offerte")}</dd></div>
                <div className="mt-2 flex items-center justify-between gap-3 rounded-lg bg-[#1E504D] px-4 py-2.5 text-white">
                  <dt className="font-bold leading-5">{tr("المبلغ المطلوب عند الاستلام", "À encaisser à la livraison")}</dt>
                  <dd className="whitespace-nowrap text-lg font-extrabold">{fmt(o.total)}</dd>
                </div>
              </dl>
            </section>
          </div>

          <StatusSteps status={o.status} onStatus={onStatus} />
        </div>
      )}
    </li>
  );
}
