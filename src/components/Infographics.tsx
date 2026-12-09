"use client";

/**
 * Small decorative infographics for the soil and crop pages
 * (ARCHITECTURE.md section 7.2). Every number they draw is also on the page
 * as text or in a table, so they are hidden from screen readers.
 */

/** A pH ruler with the target band shaded and a marker at the reading. */
export function PhScale({ ph, min, max, label }: { ph: number; min: number; max: number; label: string }) {
  const lo = 4, hi = 7.5;
  const at = (v: number) => `${((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100}%`;
  const ticks = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5];
  return (
    <div className="ph-scale" aria-hidden="true">
      <div className="ph-track">
        <span className="ph-target" style={{ left: at(min), width: `calc(${at(max)} - ${at(min)})` }}>
          <em>{label}</em>
        </span>
        <span className="ph-marker" style={{ left: at(ph) }}>
          <b>{ph.toFixed(1)}</b>
        </span>
      </div>
      <div className="ph-ticks">
        {ticks.map((v) => (
          <span key={v} style={{ left: at(v) }}>{v}</span>
        ))}
      </div>
    </div>
  );
}

/** Horizontal bars for nutrient need in kg/ha. */
export function NutrientBars({ rows, unit }: { rows: { label: string; value: number }[]; unit: string }) {
  const top = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="nutrient-bars" aria-hidden="true">
      {rows.map((r) => (
        <div key={r.label} className="nutrient-row">
          <span className="nutrient-label">{r.label}</span>
          <span className="nutrient-track">
            <i style={{ width: `${(r.value / top) * 100}%` }} />
          </span>
          <span className="nutrient-value">{r.value} {unit}</span>
        </div>
      ))}
    </div>
  );
}

/** Column chart of harvested yields, oldest on the left. */
export function YieldChart({ bars, unit }: { bars: { label: string; value: number; latest: boolean }[]; unit: string }) {
  if (bars.length === 0) return null;
  const top = Math.max(...bars.map((b) => b.value)) * 1.15 || 1;
  return (
    <div className="yield-chart" aria-hidden="true">
      {bars.map((b, i) => (
        <div key={`${b.label}-${i}`} className={b.latest ? "yield-col latest" : "yield-col"}>
          <span className="yield-val">{b.value.toFixed(2)}</span>
          <span className="yield-bar" style={{ height: `${(b.value / top) * 100}%` }}>
            <svg viewBox="0 0 20 24" preserveAspectRatio="xMidYMin meet" focusable="false">
              <path d="M10 24V10M10 13C7 12 5 9 5 6c3 1 5 3 5 7zm0 3c3-1 5-4 5-7-3 1-5 3-5 7z" />
            </svg>
          </span>
          <span className="yield-lab">{b.label}</span>
        </div>
      ))}
      <span className="yield-unit">{unit}</span>
    </div>
  );
}
