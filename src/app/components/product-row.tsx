"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "./i18n";

/**
 * One horizontal row of tiles under a heading. Touch screens swipe it; the two arrows move it one screen at a time.
 * Part of the next tile always shows, so it reads as scrollable.
 * The children must be the <li> items themselves: the row cannot count tiles hidden inside one component.
 */
export default function ProductRow({ heading, children }: { heading: ReactNode; children: ReactNode }) {
  const t = useT();
  const row = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = row.current;
    if (!el) return;
    const position = Math.abs(el.scrollLeft); // negative in right-to-left
    setEdge({ start: position < 2, end: position > el.scrollWidth - el.clientWidth - 2 });
  }, []);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    // the shop's own products arrive later and change how far the row scrolls
    const items = new MutationObserver(measure);
    items.observe(el, { childList: true });
    return () => { observer.disconnect(); items.disconnect(); };
  }, [measure]);

  const move = (step: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const direction = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: step * direction * el.clientWidth * 0.8, behavior: calm ? "auto" : "smooth" });
  };

  const arrow =
    "flex h-11 w-11 items-center justify-center rounded-full border border-[#344E2F] text-[#344E2F] transition-colors enabled:hover:bg-[#344E2F] enabled:hover:text-[#F5F1E8] disabled:opacity-30";

  return (
    <>
      <div className="flex w-full items-center justify-between gap-4">
        {heading}
        <div className="flex shrink-0 gap-2">
          {([-1, 1] as const).map((step) => (
            <button
              key={step}
              type="button"
              onClick={() => move(step)}
              disabled={step === -1 ? edge.start : edge.end}
              aria-label={step === -1 ? t("Produits précédents", "المنتجات السابقة") : t("Produits suivants", "المنتجات التالية")}
              className={arrow}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="rtl:-scale-x-100">
                <path d={step === -1 ? "M19 12H5M11 6l-6 6 6 6" : "M5 12h14M13 6l6 6-6 6"} />
              </svg>
            </button>
          ))}
        </div>
      </div>
      {/* the padding leaves room for the hover lift and shadows, which the scroll area would otherwise cut */}
      <ul
        ref={row}
        onScroll={measure}
        className="-my-3 flex w-full snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain py-3 [scrollbar-width:none] max-md:gap-3 max-lg:-mx-5 max-lg:w-[calc(100%+2.5rem)] max-lg:scroll-px-5 max-lg:px-5 [&::-webkit-scrollbar]:hidden [&>li]:w-[23%] [&>li]:shrink-0 [&>li]:snap-start max-lg:[&>li]:w-[31%] max-md:[&>li]:w-[46%]"
      >
        {children}
      </ul>
    </>
  );
}
