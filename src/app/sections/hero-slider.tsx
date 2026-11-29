"use client";

import { Children, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { bandFrames } from "@/components/animate-ui/components/page-transition";
import { useLang, useT } from "../components/i18n";

const DELAY = 6000;

/**
 * Home hero carousel. Slides are stacked in one grid cell (the hero takes the tallest one, so nothing jumps)
 * and change with the same "bands" reveal as page navigation. Auto-advances, supports finger swipe and dots; pauses while the visitor is using it
 * and does not auto-play for people who prefer reduced motion.
 */
export default function HeroSlider({ children }: { children: ReactNode }) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const [{ index, previous, back }, setSlide] = useState({ index: 0, previous: -1, back: false });
  const slideRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [pointing, setPointing] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const { lang } = useLang();
  const t = useT();
  const rtl = lang === "ar";
  const paused = pointing || focused || touching;

  useEffect(() => {
    if (paused || count < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setSlide((s) => ({ index: (s.index + 1) % count, previous: s.index, back: false })), DELAY);
    return () => window.clearTimeout(id);
  }, [index, paused, count]);

  // the new slide is revealed band by band over the old one, which stays still underneath
  useLayoutEffect(() => {
    const el = slideRefs.current[index];
    if (previous < 0 || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = el.getBoundingClientRect();
    // like the page transition, the bands split the part of the slide that is on screen
    const top = Math.min(Math.max(0, -rect.top), rect.height);
    const bottom = Math.max(top, Math.min(rect.height, window.innerHeight - rect.top));
    const animation = el.animate(
      { clipPath: bandFrames(back, { width: rect.width, x: 0, y: 0, top, bottom }) },
      { duration: 700, easing: "linear" },
    );
    return () => animation.cancel();
  }, [index, previous, back]);

  const show = (next: number, backwards: boolean) =>
    setSlide((s) => (next === s.index ? s : { index: next, previous: s.index, back: backwards }));
  const move = (step: number) => show((index + step + count) % count, step < 0);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={t("À la une", "أبرز العروض")}
      className="relative touch-pan-y pt-30 lg:pt-27"
      // pause only over something clickable: the hero fills the screen, so any-hover would stop it for good
      onPointerOver={(e) => e.pointerType === "mouse" && setPointing(!!(e.target as Element).closest("a, button"))}
      onPointerLeave={() => setPointing(false)}
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
      onTouchStart={(e) => {
        start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        setTouching(true);
      }}
      onTouchCancel={() => {
        start.current = null;
        setTouching(false);
      }}
      onTouchEnd={(e) => {
        setTouching(false);
        if (!start.current) return;
        const dx = e.changedTouches[0].clientX - start.current.x;
        const dy = e.changedTouches[0].clientY - start.current.y;
        start.current = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) move((dx < 0) !== rtl ? 1 : -1);
      }}
    >
      <div className="grid overflow-hidden">
        {slides.map((slide, i) => {
          const on = i === index;
          return (
            <div
              key={i}
              ref={(el) => {
                slideRefs.current[i] = el;
              }}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}`}
              inert={!on}
              className={`flex min-w-0 flex-col justify-center bg-[#F5F1E8] [grid-area:1/1] ${on ? "z-2" : i === previous ? "pointer-events-none z-1" : "pointer-events-none opacity-0"}`}
            >
              {slide}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-5 z-3 mx-auto flex w-fit items-center md:bottom-8">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => show(i, i < index)}
              aria-label={t(`Diapositive ${i + 1}`, `الشريحة ${i + 1}`)}
              aria-current={i === index}
              className="flex h-6 min-w-6 cursor-pointer items-center justify-center px-1"
            >
              <span className={`block h-2 rounded-full transition-all duration-300 ${i === index ? "w-6 bg-[#C6A664]" : "w-2 bg-[#C6A664]/45"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
