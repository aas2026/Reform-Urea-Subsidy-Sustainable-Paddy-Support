"use client";

import { categories } from "@/data/scorecard";
import { categorySubtotal, maxScore, type Checked } from "@/lib/score";
import { fill } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";

/**
 * Score breakdown infographic (ARCHITECTURE.md section 7.2). One block per
 * category, sized by its weight, filled by its earned subtotal from score.ts.
 * The bar is decorative; the legend under it carries the same numbers as text.
 */
export default function ScoreBreakdown({ checked }: { checked: Checked }) {
  const { t, pick } = useLanguage();
  return (
    <section className="breakdown" aria-labelledby="breakdown-heading">
      <h2 id="breakdown-heading">{t("breakdownTitle")}</h2>
      <p className="breakdown-lead">{t("breakdownLead")}</p>
      {/* A field of 100 small plots, one per point. Each category owns whole
          columns (5 plots each), and its plots turn from water to paddy as its
          points are earned. Tilted back for a 3D field; decorative only. */}
      <div className="field3d" aria-hidden="true">
        <div className="field3d-plane">
          {categories.map((c) => {
            const earned = categorySubtotal(c, checked);
            return (
              <div key={c.id} className="field3d-plot" data-category={c.id} style={{ flexGrow: c.weight }}>
                {Array.from({ length: c.weight }, (_, i) => (
                  <i key={i} className={i < earned ? "on" : undefined} style={{ transitionDelay: `${(i % 5) * 30 + Math.floor(i / 5) * 25}ms` }} />
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <ul className="legend">
        {categories.map((c) => (
          <li key={c.id} data-category={c.id}>
            <span className="swatch" aria-hidden="true" />
            <span>{pick(c.name)}</span>
            <b data-testid={`breakdown-${c.id}`}>
              {categorySubtotal(c, checked)} / {c.weight}
            </b>
          </li>
        ))}
      </ul>
      <ol className="pathway" aria-label={t("pathLabel")}>
        <li>
          <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3" /></svg>
          <span><strong>{t("pathTest")}</strong> {t("pathTestText")}</span>
        </li>
        <li>
          <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4" /></svg>
          <span><strong>{t("pathRecycle")}</strong> {t("pathRecycleText")}</span>
        </li>
        <li>
          <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2l3 6 6 1-4.5 4 1 6.5L12 16l-5.5 3.5 1-6.5L3 9l6-1z" /></svg>
          <span><strong>{t("pathReward")}</strong> {fill(t("pathRewardText"), { max: maxScore(categories) })}</span>
        </li>
      </ol>
    </section>
  );
}
