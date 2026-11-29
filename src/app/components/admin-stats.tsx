"use client";

import { useState } from "react";
import { cityLabel } from "../checkout-data";
import { card, fmt, GREEN } from "./admin-ui";
import type { AdminOrder, OrdersStore } from "./admin-data";
import { itemName } from "./orders";
import { getAdminLang, tr } from "./admin-lang";

const DAYS = 14;
const sum = (list: AdminOrder[]) => list.reduce((a, o) => a + o.total, 0);
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Largest first, keeping the top five. */
function topFive(entries: [string, number][]) {
  const totals = new Map<string, number>();
  for (const [label, n] of entries) totals.set(label, (totals.get(label) ?? 0) + n);
  return [...totals].sort((a, b) => b[1] - a[1]).slice(0, 5);
}

function lastDays(orders: AdminOrder[]) {
  return Array.from({ length: DAYS }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (DAYS - 1 - i));
    return {
      short: `${d.getDate()}/${d.getMonth() + 1}`,
      long: d.toLocaleDateString(tr("ar-MA-u-nu-latn", "fr-FR"), { weekday: "long", day: "numeric", month: "long" }),
      count: orders.filter((o) => dayKey(new Date(o.createdAt)) === dayKey(d)).length,
    };
  });
}

function Tile({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className={card}>
      <p className="text-sm font-semibold text-[#6b726c]">{label}</p>
      <p className="mt-1.5 text-2xl font-extrabold text-[#1d241f]">{value}</p>
      <p className="mt-1 text-xs text-[#8a8f88]">{hint}</p>
    </div>
  );
}

/** Orders per day: one series, so the title names it and no legend is needed. */
function DailyChart({ days }: { days: ReturnType<typeof lastDays> }) {
  const [active, setActive] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(1, ...days.map((d) => d.count));
  const peak = days.findIndex((d) => d.count === Math.max(...days.map((x) => x.count)));

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-[#1d241f]">{tr(`الطلبات في آخر ${DAYS} يوماً`, `Commandes des ${DAYS} derniers jours`)}</h3>
        <button type="button" onClick={() => setAsTable(!asTable)} className="rounded-full bg-[#F2F0EA] px-4 py-1.5 text-xs font-semibold text-[#1E504D]">{asTable ? tr("عرض الرسم", "Voir le graphique") : tr("عرض كجدول", "Voir le tableau")}</button>
      </div>

      {asTable ? (
        <table className="mt-3 w-full text-sm">
          <thead><tr className="text-[#8a8f88]"><th className="py-1.5 text-start font-medium">{tr("اليوم", "Jour")}</th><th className="py-1.5 text-end font-medium">{tr("عدد الطلبات", "Commandes")}</th></tr></thead>
          <tbody>{days.map((d) => <tr key={d.short} className="[&>td]:border-t [&>td]:border-solid [&>td]:border-black/[0.09]"><td className="py-1.5">{d.long}</td><td className="py-1.5 text-end font-semibold tabular-nums">{d.count}</td></tr>)}</tbody>
        </table>
      ) : (
        <>
          <p className="mt-2 h-5 text-sm text-[#6b726c]" aria-live="polite">
            {active === null ? tr("اضغط على العمود لرؤية التفاصيل", "Touchez une barre pour le détail") : <><b className="text-[#1d241f]">{days[active].count}</b> {tr("طلب", "commande(s)")} · {days[active].long}</>}
          </p>
          {/* time runs left to right */}
          <div dir="ltr" className="mt-3 flex h-44 items-stretch gap-0.5 border-b border-black/15" onMouseLeave={() => setActive(null)}>
            {days.map((d, i) => (
              <button key={d.short} type="button" aria-label={`${d.long}: ${d.count} ${tr("طلب", "commande(s)")}`} title={`${d.long}: ${d.count}`}
                onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)}
                className={`flex min-w-0 flex-1 flex-col items-center justify-end rounded-t-md ${active === i ? "bg-black/5" : ""}`}>
                {i === peak && d.count > 0 && <span className="mb-1 text-xs font-bold text-[#1d241f]">{d.count}</span>}
                <span className="w-full max-w-6 rounded-t-[4px]" style={{ height: `${(d.count / max) * 85}%`, background: GREEN }} />
              </button>
            ))}
          </div>
          <div dir="ltr" className="mt-1.5 flex gap-0.5 text-[10px] text-[#8a8f88]">
            {days.map((d, i) => <span key={d.short} className="min-w-0 flex-1 whitespace-nowrap text-center">{(DAYS - 1 - i) % 3 === 0 ? d.short : ""}</span>)}
          </div>
        </>
      )}
    </section>
  );
}

function RankBars({ title, rows, unit }: { title: string; rows: [string, number][]; unit: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className={card}>
      <h3 className="font-bold text-[#1d241f]">{title}</h3>
      {!rows.length && <p className="mt-4 text-sm text-[#8a8f88]">{tr("لا توجد بيانات بعد.", "Pas encore de données.")}</p>}
      <ul className="mt-2 flex flex-col divide-y divide-black/[0.09]">
        {rows.map(([label, n]) => (
          <li key={label} className="py-3 text-sm">
            <div className="flex justify-between gap-3"><span className="min-w-0 truncate text-[#1d241f]">{label}</span><span className="shrink-0 font-bold text-[#1d241f]">{n} {unit}</span></div>
            <div className="mt-1.5 h-2"><div className="h-full rounded-e-[4px]" style={{ width: `${(n / max) * 100}%`, background: GREEN }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function StatsView({ store }: { store: OrdersStore }) {
  if (store.loading) return <p className={`${card} text-center text-[#9a9f98]`}>{tr("جارٍ التحميل…", "Chargement…")}</p>;

  const valid = store.orders.filter((o) => o.status !== "cancelled");
  const delivered = valid.filter((o) => o.status === "delivered");
  const pending = valid.filter((o) => o.status !== "delivered");
  const cancelled = store.orders.length - valid.length;

  return (
    <div className="flex flex-col gap-4 lg:min-h-0 lg:flex-1 lg:overflow-auto">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Tile label={tr("عدد الطلبات", "Commandes")} value={String(valid.length)} hint={cancelled ? tr(`دون احتساب الملغاة (${cancelled})`, `Hors annulées (${cancelled})`) : tr("لا توجد طلبات ملغاة", "Aucune commande annulée")} />
        <Tile label={tr("المبيعات المحصّلة", "Ventes encaissées")} value={fmt(sum(delivered))} hint={tr(`من ${delivered.length} طلب تم تسليمه`, `Commandes livrées : ${delivered.length}`)} />
        <Tile label={tr("مبالغ في الانتظار", "Montants en attente")} value={fmt(sum(pending))} hint={tr(`من ${pending.length} طلب لم يُسلّم بعد`, `Commandes non livrées : ${pending.length}`)} />
        <Tile label={tr("متوسط قيمة الطلب", "Panier moyen")} value={fmt(valid.length ? Math.round(sum(valid) / valid.length) : 0)} hint={tr("يشمل مصاريف التوصيل", "Livraison comprise")} />
      </div>
      <DailyChart days={lastDays(valid)} />
      <div className="grid gap-4 md:grid-cols-2">
        <RankBars title={tr("المنتجات الأكثر طلباً", "Produits les plus commandés")} unit={tr("قطعة", "u.")} rows={topFive(valid.flatMap((o) => o.items.map((i): [string, number] => [itemName(i.slug, i.name, getAdminLang()), i.qty])))} />
        <RankBars title={tr("المدن الأكثر طلباً", "Villes qui commandent le plus")} unit={tr("طلب", "cmd.")} rows={topFive(valid.map((o): [string, number] => [cityLabel(o.city, getAdminLang()), 1]))} />
      </div>
      {store.orders.length >= 1000 && <p className="text-xs text-[#8a8f88]">{tr("الأرقام محسوبة على آخر 1000 طلب.", "Chiffres calculés sur les 1000 dernières commandes.")}</p>}
    </div>
  );
}
