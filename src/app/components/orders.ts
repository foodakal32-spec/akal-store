"use client";

// Orders are kept in the customer's browser and, once Supabase is connected, also sent to the shop's database.
// The customer finishes the order by sending its summary on WhatsApp (see order-confirmation.tsx).

import { getSupabase } from "../../lib/supabase";
import type { CartItem } from "./cart-provider";
import type { Lang } from "./i18n";
import { cityLabel } from "../checkout-data";
import { formatPrice, localize, sizeLabel } from "../product-data";
import { getProducts } from "../../lib/store-products";

export type Order = {
  id: string;
  createdAt: string;
  name: string;
  phone: string; // normalized +2126XXXXXXXX
  city: string; // French city name (canonical)
  address: string;
  note: string;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
};

const KEY = "akal-orders-v1";

export function newOrderId() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `AK-${ymd}-${rand}`;
}

/** Sends the order to the shop's database so it appears in the dashboard. Does nothing until Supabase is connected. */
export async function sendOrder(order: Order) {
  const sb = getSupabase();
  if (!sb) return;
  // the date and the status are set by the database
  const { createdAt: _, ...row } = order;
  const { error } = await sb.from("orders").insert(row);
  // the customer still confirms on WhatsApp, so a failure must not block the order
  if (error) console.error("Order not saved in the database:", error.message);
}

/** The orders placed from this browser. */
export function readAll(): Order[] {
  try {
    const list = JSON.parse(window.localStorage.getItem(KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveOrder(order: Order) {
  const list = readAll().filter((o) => o.id !== order.id);
  list.unshift(order);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    /* ignore */
  }
}

export function getOrder(id: string): Order | undefined {
  return readAll().find((o) => o.id === id);
}

export function itemName(slug: string, fallback: string, lang: Lang) {
  const p = getProducts().find((d) => d.slug === slug);
  return p ? localize(p, lang).name : fallback;
}

export function displayPhone(normalized: string) {
  return normalized.replace(/^\+212/, "0").replace(/(\d{2})(?=\d)/g, "$1 ").trim();
}

/** WhatsApp message summarizing the order, in the page language. */
export function orderMessage(o: Order, lang: Lang) {
  const items = o.items.map((i) => `▫️ ${i.qty} × ${itemName(i.slug, i.name, lang)} (${sizeLabel(i.size, lang)}) : ${formatPrice(i.qty * i.price, lang)}`);
  const ship = o.shipping === 0 ? (lang === "ar" ? "مجاني ✓" : "Offerte ✓") : formatPrice(o.shipping, lang);

  if (lang === "ar") {
    return [
      `🌿 *طلب جديد من متجر أكال | AKAL*`,
      `━━━━━━━━━━━━━━━━━━`,
      `📦 *رقم الطلب:* ${o.id}`,
      `👤 *الاسم:* ${o.name}`,
      `📱 *الهاتف:* ${displayPhone(o.phone)}`,
      `📍 *المدينة:* ${cityLabel(o.city, "ar")}`,
      `🏡 *العنوان:* ${o.address}`,
      ...(o.note ? [`📝 *ملاحظة:* ${o.note}`] : []),
      `━━━━━━━━━━━━━━━━━━`,
      `🛍️ *تفاصيل المنتجات:*`,
      ...items,
      `━━━━━━━━━━━━━━━━━━`,
      `🚚 *التوصيل:* ${ship}`,
      `💰 *المجموع الكلي:* ${formatPrice(o.total, lang)}`,
      `💵 *طريقة الدفع:* الدفع نقداً عند الاستلام`,
      `━━━━━━━━━━━━━━━━━━`,
      `✨ مرحباً، أود تأكيد هذا الطلب. شكراً لكم!`,
    ].join("\n");
  }

  return [
    `🌿 *Nouvelle commande sur AKAL*`,
    `━━━━━━━━━━━━━━━━━━`,
    `📦 *N° de commande :* ${o.id}`,
    `👤 *Nom :* ${o.name}`,
    `📱 *Téléphone :* ${displayPhone(o.phone)}`,
    `📍 *Ville :* ${o.city}`,
    `🏡 *Adresse :* ${o.address}`,
    ...(o.note ? [`📝 *Note :* ${o.note}`] : []),
    `━━━━━━━━━━━━━━━━━━`,
    `🛍️ *Articles commandés :*`,
    ...items,
    `━━━━━━━━━━━━━━━━━━`,
    `🚚 *Livraison :* ${ship}`,
    `💰 *Total à payer :* ${formatPrice(o.total, lang)}`,
    `💵 *Mode de paiement :* Paiement à la livraison`,
    `━━━━━━━━━━━━━━━━━━`,
    `✨ Bonjour, je confirme ma commande. Merci !`,
  ].join("\n");
}
