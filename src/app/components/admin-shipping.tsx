"use client";

import { useEffect, useState } from "react";
import { card, fmt, GREEN } from "./admin-ui";
import type { OrdersStore, SettingsStore } from "./admin-data";
import TrackingList from "./admin-tracking";
import { tr } from "./admin-lang";

const asAmount = (v: string, max: number) => (/^\d+$/.test(v.trim()) && Number(v) <= max ? Number(v) : null);

export default function ShippingView({ settings, orders, demo, onOpenOrders }: { settings: SettingsStore; orders: OrdersStore; demo: boolean; onOpenOrders: () => void }) {
  const [fee, setFee] = useState(String(settings.settings.shippingFee));
  const [from, setFrom] = useState(String(settings.settings.freeShippingFrom));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"tracking" | "prices">("tracking");

  // follow the saved values once they arrive from the database
  useEffect(() => {
    setFee(String(settings.settings.shippingFee));
    setFrom(String(settings.settings.freeShippingFrom));
  }, [settings.settings.shippingFee, settings.settings.freeShippingFrom]);

  const feeValue = asAmount(fee, 1000);
  const fromValue = asAmount(from, 100000);
  const changed = feeValue !== settings.settings.shippingFee || fromValue !== settings.settings.freeShippingFrom;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (feeValue === null || fromValue === null) return setMessage({ ok: false, text: tr("أدخل أرقاماً صحيحة (ثمن التوصيل حتى 1000 درهم).", "Saisissez des nombres entiers (frais de livraison jusqu’à 1000 DH).") });
    setBusy(true);
    const error = await settings.save({ ...settings.settings, shippingFee: feeValue, freeShippingFrom: fromValue });
    setBusy(false);
    setMessage(error ? { ok: false, text: error } : { ok: true, text: demo ? tr("تم الحفظ للمعاينة فقط، ولن يتغير المتجر.", "Enregistré pour l’aperçu seulement : la boutique ne change pas.") : tr("تم الحفظ. يظهر التغيير في المتجر عند تحديث الصفحة.", "Enregistré. Le changement apparaît en rechargeant la boutique.") });
  }

  const field = "h-12 w-full rounded-lg border border-black/10 bg-white px-4 text-lg font-bold outline-none focus:border-[#1E504D]";
  const tabs = [["tracking", tr("متابعة الطلبات", "Suivi des commandes")], ["prices", tr("أسعار التوصيل", "Tarifs de livraison")]] as const;

  return (
    <div className="flex flex-col gap-4 lg:min-h-0 lg:flex-1 lg:overflow-auto">
      <div className="flex shrink-0 gap-2">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === id ? "text-white" : "bg-white text-[#6b726c]"}`}
            style={tab === id ? { background: GREEN } : undefined}>{label}</button>
        ))}
      </div>

      {tab === "tracking" ? <TrackingList orders={orders} onOpenOrders={onOpenOrders} /> : (
      <form onSubmit={submit} className={`${card} shrink-0`}>
        <h2 className="text-lg font-bold text-[#1d241f]">{tr("أسعار التوصيل", "Tarifs de livraison")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold text-[#3a4a3f]">{tr("ثمن التوصيل (بالدرهم)", "Frais de livraison (DH)")}
            <input dir="ltr" inputMode="numeric" value={fee} onChange={(e) => { setFee(e.target.value); setMessage(null); }} className={`${field} mt-1.5`} />
          </label>
          <label className="text-sm font-semibold text-[#3a4a3f]">{tr("التوصيل مجاني ابتداءً من (بالدرهم)", "Livraison offerte à partir de (DH)")}
            <input dir="ltr" inputMode="numeric" value={from} onChange={(e) => { setFrom(e.target.value); setMessage(null); }} className={`${field} mt-1.5`} />
          </label>
        </div>
        {feeValue !== null && fromValue !== null && (
          <p className="mt-4 rounded-lg bg-[#F6F4EF] p-4 text-sm text-[#3a4a3f]">
            {feeValue === 0 || fromValue === 0
              ? tr("التوصيل سيكون مجانياً لجميع الطلبات.", "La livraison sera offerte pour toutes les commandes.")
              : tr(`الطلب الأقل من ${fmt(fromValue)} يدفع ${fmt(feeValue)} للتوصيل، ومن ${fmt(fromValue)} فما فوق يكون التوصيل مجانياً.`, `En dessous de ${fmt(fromValue)}, la livraison coûte ${fmt(feeValue)} ; à partir de ${fmt(fromValue)}, elle est offerte.`)}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button disabled={busy || !changed || !settings.loaded} className="akal-btn h-11 px-8 text-sm disabled:opacity-50">{busy ? tr("جارٍ الحفظ…", "Enregistrement…") : tr("حفظ", "Enregistrer")}</button>
          {(message || settings.error) && <p role="status" className={`text-sm font-semibold ${message?.ok ? "text-[#2F8A4C]" : "text-red-600"}`}>{message?.text ?? settings.error}</p>}
        </div>
        <p className="mt-3 text-xs text-[#8a8f88]">{tr("تُطبَّق هذه الأسعار على السلة وصفحة الطلب والشريط العلوي.", "Ces tarifs s’appliquent au panier, à la page de commande et au bandeau.")}</p>
      </form>
      )}
    </div>
  );
}
