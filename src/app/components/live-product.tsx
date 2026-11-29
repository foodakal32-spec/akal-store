"use client";

import ProductMobile from "./product-mobile";
import SiteLink from "./site-link";
import { useT } from "./i18n";
import { useProducts } from "../../lib/store-products";

/** The product page content, following the database. */
export default function LiveProduct({ slug }: { slug: string }) {
  const { products, ready } = useProducts();
  const t = useT();
  const product = products.find((p) => p.slug === slug);

  if (product) return <ProductMobile key={slug} product={product} />;
  if (!ready) return <p className="py-24 text-center text-base text-[#4A4A4A]">{t("Chargement…", "جارٍ التحميل…")}</p>;

  return (
    <div className="flex flex-col items-center gap-6 px-5 py-24 text-center">
      <h1 className="text-2xl font-bold text-[#2B2B2B]">{t("Ce produit n'est plus disponible", "هذا المنتج لم يعد متوفراً")}</h1>
      <SiteLink href="/produits" className="keep-dark flex h-14 items-center rounded-[99px] bg-[#344E2F] px-10 text-base font-semibold text-[#FFFFFF]">
        {t("Découvrir nos produits", "اكتشف منتجاتنا")}
      </SiteLink>
    </div>
  );
}
