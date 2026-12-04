"use client";

import { useEffect, type RefObject } from "react";

/**
 * A slight 3D tilt on cards under a mouse pointer (ARCHITECTURE.md section 7.2).
 * Off on touch screens and when the browser asks for reduced motion.
 */
export function useTilt(container: RefObject<HTMLElement | null>, selector: string, maxDeg = 4) {
  useEffect(() => {
    const root = container.current;
    if (!root) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      const card = (e.target as Element).closest<HTMLElement>(selector);
      if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(900px) rotateY(${x * maxDeg}deg) rotateX(${-y * maxDeg}deg)`;
    };
    const onOut = (e: PointerEvent) => {
      const card = (e.target as Element).closest<HTMLElement>(selector);
      if (card && !card.contains(e.relatedTarget as Node | null)) card.style.transform = "";
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerout", onOut);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerout", onOut);
    };
  }, [container, selector, maxDeg]);
}
