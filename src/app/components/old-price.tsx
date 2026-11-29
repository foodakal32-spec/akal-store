import { formatPrice } from "../product-data";

type Priced = { price: number; oldPrice?: number };

/** The previous price crossed out, plus the saving. Renders nothing unless the size has a higher `oldPrice`. */
export default function OldPrice({ size, lang, percent = true }: { size: Priced; lang: "fr" | "ar"; percent?: boolean }) {
  if (!size.oldPrice || size.oldPrice <= size.price) return null;
  const off = Math.round((1 - size.price / size.oldPrice) * 100);
  return (
    <span className="flex items-center gap-2">
      <s className="text-base font-medium text-[#6F6F6F] decoration-[#B4533A] decoration-2">
        <span className="sr-only">{lang === "ar" ? "السعر السابق: " : "Ancien prix : "}</span>
        {formatPrice(size.oldPrice, lang)}
      </s>
      {percent && off > 0 && (
        <span dir="ltr" className="rounded-full bg-[#B4533A] px-2 py-0.5 text-sm font-bold text-[#FFFFFF]">
          −{off}%
        </span>
      )}
    </span>
  );
}
