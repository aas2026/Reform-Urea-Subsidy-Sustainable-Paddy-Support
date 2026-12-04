"use client";

import { useEffect, useRef } from "react";

/**
 * Decorative paddy field drawn in SVG (original artwork, no images).
 * `growth` runs from 0 (seedlings) to 1 (tall, golden rice); the score card
 * passes total / max, so the field grows as practices are ticked. It shows
 * no numbers of its own and is hidden from screen readers.
 *
 * Motion (ARCHITECTURE.md section 7.2): layers drift with scroll, and with
 * the mouse on laptops; stalks sway. All of it is off when the browser asks
 * for reduced motion, and pointer parallax is off on touch screens.
 */

// Fixed stalk positions so server and browser render the same markup.
const STALKS = Array.from({ length: 34 }, (_, i) => ({
  x: 14 + i * 36 + (i % 3) * 6,
  y: 394 + (i % 2) * 10,
  delay: -((i * 7) % 10) * 0.5,
}));

export default function PaddyScene({ growth = 0.6 }: { growth?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const g = Math.min(1, Math.max(0, growth));
  const scale = 0.5 + 0.5 * g;
  const ripe = Math.max(0, (g - 0.4) / 0.6);

  useEffect(() => {
    const root = ref.current;
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const layers = Array.from(root.querySelectorAll<SVGSVGElement>("[data-depth]"));
    let px = 0, py = 0, frame = 0;
    const paint = () => {
      frame = 0;
      const sy = Math.min(window.scrollY, 600) / 30;
      for (const l of layers) {
        const d = Number(l.dataset.depth);
        l.style.transform = `translate3d(${px * d * 28}px, ${(py * 10 - sy) * d}px, 0)`;
      }
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width - 0.5;
      py = (e.clientY - r.top) / r.height - 0.5;
      queue();
    };
    const fine = matchMedia("(pointer: fine)").matches;
    window.addEventListener("scroll", queue, { passive: true });
    if (fine) root.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("scroll", queue);
      root.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="scene" ref={ref} aria-hidden="true">
      <svg className="scene-layer" data-depth="0.15" viewBox="0 0 1200 440" preserveAspectRatio="xMidYMax slice" focusable="false">
        <circle cx="960" cy="110" r="70" fill="#ffd27a" opacity="0.25" />
        <circle cx="960" cy="110" r="46" fill="#ffd27a" />
        <g className="scene-cloud" opacity="0.9">
          <ellipse cx="200" cy="80" rx="60" ry="16" fill="#fff" />
          <ellipse cx="240" cy="70" rx="40" ry="18" fill="#fff" />
        </g>
        <path d="M0 250 Q150 170 300 230 T620 200 T900 220 T1200 190 V440 H0Z" fill="#a9cfa0" />
      </svg>
      <svg className="scene-layer" data-depth="0.35" viewBox="0 0 1200 440" preserveAspectRatio="xMidYMax slice" focusable="false">
        <path d="M0 280 Q300 240 600 270 T1200 250 V440 H0Z" fill="#7fbf6e" />
        <path d="M0 300 Q300 266 600 294 T1200 276 V440 H0Z" fill="#8cc8d8" opacity="0.7" />
        <path d="M0 312 Q300 282 600 308 T1200 292 V440 H0Z" fill="#6aae59" />
        <path d="M0 336 Q300 306 600 330 T1200 316 M0 356 Q300 330 600 352 T1200 340" stroke="#5a9c4b" strokeWidth="2" fill="none" />
      </svg>
      <svg className="scene-layer" data-depth="0.7" viewBox="0 0 1200 440" preserveAspectRatio="xMidYMax slice" focusable="false">
        <path d="M0 370 Q600 340 1200 370 V440 H0Z" fill="#4e9442" />
        <path d="M0 395 Q600 372 1200 395 V440 H0Z" fill="#8cc8d8" opacity="0.55" />
        {STALKS.map((s) => (
          <g key={s.x} className="stalk" style={{ transform: `translate(${s.x}px, ${s.y}px) scale(${scale})` }}>
            <g className="sway" style={{ animationDelay: `${s.delay}s` }}>
              <path d="M0 0 C-2 -30 -8 -50 -14 -70 M0 0 C2 -34 0 -60 4 -86 M0 0 C3 -28 10 -48 18 -64" stroke="#3f8a36" strokeWidth="3" fill="none" strokeLinecap="round" />
              <path className="grain" d="M4 -86 q6 10 3 24 M18 -64 q6 8 4 20" stroke="#e2b23c" strokeWidth="5" fill="none" strokeLinecap="round" style={{ opacity: ripe }} />
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
