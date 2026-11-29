"use client";

// The products the store shows. With Supabase connected and its products table filled, the table decides
// what is on sale; otherwise (not connected, empty table, or no answer) the products in product-data.ts are used.

import { useEffect, useSyncExternalStore } from "react";
import { addDemoOldPrices, productDetails, type ProductDetail } from "../app/product-data";
import { supabaseConfigured, type ProductRow } from "./supabase";

export type ProductsState = {
  products: ProductDetail[];
  /** false while the database has not answered yet. */
  ready: boolean;
};

const CACHE = "akal-products-v1";
const TIMEOUT_MS = 6000;
const PLACEHOLDER = "/assets/akal/placeholder.svg";

const builtIn = new Map(productDetails.map((p) => [p.slug, p]));

/** Products that existed when the site was built have their own page; newer ones share /produit. */
export const productHref = (slug: string) => (builtIn.has(slug) ? `/produits/${slug}` : `/produit?p=${encodeURIComponent(slug)}`);

/** A table row as a store product. Usage, ingredients and shelf life are not in the table, so they come from the built-in product. */
function fromRow(r: ProductRow): ProductDetail {
  const base = builtIn.get(r.slug);
  const ar: NonNullable<ProductDetail["ar"]> = { ...base?.ar };
  const arabic = { name: r.name_ar, category: r.category_ar, badge: r.badge_ar, short: r.short_ar, description: r.description_ar };
  for (const [key, value] of Object.entries(arabic) as [keyof typeof arabic, string | null][]) {
    if (value) ar[key] = value;
    else delete ar[key];
  }
  // Old prices are left out on purpose: the dashboard has no field for them, so none in the table was ever typed by the shop.
  const sizes: ProductDetail["sizes"] = (Array.isArray(r.sizes) ? r.sizes : [])
    .filter((s) => s && s.label && Number(s.price) > 0)
    .map((s) => ({ label: s.label, price: Number(s.price) }));
  addDemoOldPrices(sizes);
  const extraImages = base && base.images[0] === r.image ? base.images.slice(1) : [];

  return {
    ...base,
    slug: r.slug,
    name: r.name_fr,
    nameAr: !base || base.nameAr ? r.name_ar || undefined : undefined,
    category: r.category_fr,
    badge: r.badge_fr || undefined,
    short: r.short_fr,
    description: r.description_fr,
    images: [r.image || PLACEHOLDER, ...extraImages],
    sizes,
    ar,
    inStock: r.in_stock,
  };
}

const SERVER: ProductsState = { products: productDetails, ready: false };
let state: ProductsState = { products: productDetails, ready: !supabaseConfigured };
let requested = false;
const listeners = new Set<() => void>();

function publish(next: ProductsState) {
  state = next;
  listeners.forEach((l) => l());
}

async function fetchRows(): Promise<ProductRow[]> {
  const { getSupabase } = await import("./supabase");
  const { data, error } = await getSupabase()!.from("products").select("*").order("position").abortSignal(AbortSignal.timeout(TIMEOUT_MS));
  if (error) throw new Error(error.message);
  return (data ?? []) as ProductRow[];
}

async function loadOnce() {
  if (requested || !supabaseConfigured) return;
  requested = true;
  // show the last known list while asking, so old prices do not flash on every visit
  try {
    const cached = JSON.parse(window.localStorage.getItem(CACHE) || "null") as ProductRow[] | null;
    if (cached?.length) publish({ products: cached.map(fromRow), ready: false });
  } catch {
    /* ignore a broken cache */
  }
  try {
    const rows = await fetchRows();
    publish({ products: rows.length ? rows.map(fromRow) : productDetails, ready: true });
    try {
      window.localStorage.setItem(CACHE, JSON.stringify(rows));
    } catch {
      /* storage full or blocked */
    }
  } catch (e) {
    console.error("Products could not be loaded from the database:", (e as Error).message);
    publish({ products: state.products, ready: true });
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The current list, for code that is not a component. */
export const getProducts = () => state.products;

export function useProducts(): ProductsState {
  const value = useSyncExternalStore(subscribe, () => state, () => SERVER);
  useEffect(() => void loadOnce(), []);
  return value;
}
