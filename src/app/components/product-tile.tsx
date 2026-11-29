"use client";

import SiteLink from "./site-link";
import { useLang, useT } from "./i18n";
import { formatPrice, localize, type ProductDetail } from "../product-data";
import { productHref } from "../../lib/store-products";

/** The see-through version of a product picture, so it sits straight on the page background. */
function cutout(src: string) {
  if (src.endsWith("/placeholder.svg")) return src.replace("placeholder.svg", "placeholder-cut.svg");
  return src.replace(/\/photos\/([^/]+)\.webp$/, "/photos/$1-cut.webp");
}

const font = "[font-family:Inter,_'Inter_Placeholder',_sans-serif]";

/** Product tile without a card: the cut-out product stands on the page, name and price below. All of it opens the product page. */
export default function ProductTile({ product }: { product: ProductDetail }) {
  const { lang } = useLang();
  const t = useT();
  const p = localize(product, lang);
  const prices = product.sizes.map((s) => s.price);
  const min = prices.length ? Math.min(...prices) : null;
  const soldOut = product.inStock === false;

  return (
    <SiteLink
      href={productHref(product.slug)}
      aria-label={p.name}
      className="group flex h-full flex-col gap-3 pb-2 transition-transform duration-300 active:scale-[0.98]"
    >
      <div className="relative aspect-square w-full">
        {/* soft contact shadow on the "floor" under the product */}
        <span aria-hidden="true" className="absolute inset-x-[14%] bottom-0 h-[7%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(43,43,43,0.28),rgba(43,43,43,0))]" />
        {product.images[0] && (
          <img
            src={cutout(product.images[0])}
            alt=""
            loading="lazy"
            className="relative h-full w-full object-contain [filter:drop-shadow(0_10px_12px_rgba(43,43,43,0.22))] transition-transform duration-500 group-hover:-translate-y-1.5 group-hover:scale-105"
          />
        )}
      </div>
      <div className="flex flex-col items-start gap-1.5 px-1 text-start">
        <h3 className={`text-[1.15rem] font-bold leading-6 text-[#2B2B2B] ${font}`}>{p.name}</h3>
        {min !== null && (
          <p className={`text-lg font-bold leading-6 text-[#344E2F] ${font}`}>
            {formatPrice(min, lang)}
          </p>
        )}
        <p className={`flex items-center gap-2 text-[0.9rem] ${soldOut ? "text-[#B3261E]" : "text-[#6B8F4E]"} ${font}`}>
          <span className="h-2 w-2 shrink-0 rounded-full bg-current" aria-hidden="true" />
          {soldOut ? t("Épuisé", "نفد من المخزون") : t("En stock", "متوفر في المخزون")}
        </p>
      </div>
    </SiteLink>
  );
}
