"use client";

import { categories } from "@/data/scorecard";
import { bandRanges, maxScore } from "@/lib/score";
import { bandLabelKey, fill } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";

/**
 * "How the score works" panel for reviewers (ARCHITECTURE.md section 5.2).
 * Every number comes from the config or score.ts; the text has none typed in.
 */
export default function HowScoreWorks() {
  const { t, pick } = useLanguage();
  const max = maxScore(categories);

  return (
    <details className="how" data-testid="how-score-works">
      <summary>{t("howTitle")}</summary>
      <div className="how-body">
        <ol>
          <li>{t("howEarn")}</li>
          <li>{fill(t("howSum"), { count: categories.length, max })}</li>
          <li>{t("howSource")}</li>
        </ol>

        <h2>{t("howPointsHeading")}</h2>
        <div className="how-scroll">
          <table data-testid="how-points">
            <thead>
              <tr>
                <th scope="col">{t("howActivity")}</th>
                <th scope="col" className="num">{t("howPoints")}</th>
              </tr>
            </thead>
            {categories.map((c) => (
              <tbody key={c.id}>
                {c.activities.map((a) => (
                  <tr key={a.id}>
                    <td>{pick(a.label)}</td>
                    <td className="num">{a.points}</td>
                  </tr>
                ))}
                <tr className="how-subtotal">
                  <th scope="row">{fill(t("howCategoryMax"), { name: pick(c.name) })}</th>
                  <td className="num" data-testid={`how-weight-${c.id}`}>{c.weight}</td>
                </tr>
              </tbody>
            ))}
            <tfoot>
              <tr>
                <th scope="row">{t("howTotalMax")}</th>
                <td className="num" data-testid="how-max">{max}</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <h2>{t("howBandsHeading")}</h2>
        <table data-testid="how-bands">
          <thead>
            <tr>
              <th scope="col">{t("howRange")}</th>
              <th scope="col">{t("howBand")}</th>
            </tr>
          </thead>
          <tbody>
            {bandRanges(max).map((b) => (
              <tr key={b.id}>
                <td>{fill(t("howRangeValue"), { min: b.min, max: b.max })}</td>
                <td>{t(bandLabelKey[b.id])}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="how-note">{t("howNotDecision")}</p>
      </div>
    </details>
  );
}
