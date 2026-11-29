"use client";

import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Smooth wheel scrolling for the store. */
export default function SmoothScroll() {
  // Not in the dashboard: its pages scroll inside their own boxes, and Lenis takes the wheel
  // (mouse and touchpad) for the whole window, which leaves those boxes unable to scroll.
  const admin = usePathname()?.startsWith("/admin") ?? false;

  useEffect(() => {
    if (admin) return;
    const lenis = new Lenis({
      anchors: true,
      autoRaf: true,
      lerp: 0.18,
      wheelMultiplier: 1.15,
    });

    return () => lenis.destroy();
  }, [admin]);

  return null;
}
