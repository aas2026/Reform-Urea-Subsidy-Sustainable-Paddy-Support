"use client";

import { useMemo, useState } from "react";
import { categories, farmer, DEMO_DEFAULTS } from "@/data/scorecard";
import { categorySubtotal, maxScore, ratingBand, totalScore } from "@/lib/score";
import { bandLabelKey } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import AppBar from "./AppBar";
import HowScoreWorks from "./HowScoreWorks";
import PrintButton from "./PrintButton";
import PrintSummary from "./PrintSummary";

export default function ScoreCard() {
  const { t, pick } = useLanguage();
  const [checked, setChecked] = useState<Set<string>>(() => new Set());

  const total = useMemo(() => totalScore(categories, checked), [checked]);
  const max = maxScore(categories);
  const band = ratingBand(total);

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
    <AppBar />
    <main className="page">
      <header className="header">
        <div>
          <h1>My Paddy Field</h1>
        </div>
        <div className="total">
          <div aria-live="polite" aria-atomic="true">
            <span className="total-label">{t("totalScore")}</span>
            <span className="total-value" data-testid="total">
              {total}
              <small> / {max}</small>
            </span>
            <div className="bar" aria-hidden="true">
              <div className="bar-fill" style={{ width: `${(total / max) * 100}%` }} />
            </div>
            <p className="band">
              <span className="band-label">{t("bandLabel")}: </span>
              <strong data-testid="band" data-band={band}>{t(bandLabelKey[band])}</strong>
            </p>
          </div>
          {/* Outside the live region so it is not re-read on every tick. */}
          <p className="band-note" data-testid="band-note">{t("bandNote")}</p>
        </div>
      </header>

      {DEMO_DEFAULTS && (
        <p className="notice" role="note">
          {t("demoNotice")}
        </p>
      )}

      <HowScoreWorks />

      <section className="profile" aria-label={t("profileLabel")}>
        <dl>
          <div><dt>{t("farmer")}</dt><dd>{farmer.name} {t("fictional")}</dd></div>
          <div><dt>{t("farmerId")}</dt><dd>{farmer.farmerId}</dd></div>
          <div><dt>{t("plotId")}</dt><dd>{farmer.plotId}</dd></div>
          <div><dt>{t("plot")}</dt><dd>{t("plotBlock")} · {farmer.plotSize}</dd></div>
          <div><dt>{t("season")}</dt><dd>{farmer.season}</dd></div>
          <div><dt>{t("area")}</dt><dd>{farmer.area}</dd></div>
        </dl>
      </section>

      <section className="grid">
        {categories.map((c) => {
          const sub = categorySubtotal(c, checked);
          const guidanceId = c.guidance ? `guidance-${c.id}` : undefined;
          return (
            <fieldset key={c.id} className="card" aria-describedby={guidanceId}>
              <legend>
                <span>{pick(c.name)}</span>
                <span className="subtotal" data-testid={`subtotal-${c.id}`}>
                  {sub} / {c.weight}
                </span>
              </legend>
              {c.guidance && (
                <p className="guidance" id={guidanceId} data-testid={guidanceId}>
                  <span className="guidance-label">{t("guidanceLabel")}: </span>
                  {pick(c.guidance)}
                </p>
              )}
              <ul>
                {c.activities.map((a) => (
                  <li key={a.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={checked.has(a.id)}
                        onChange={() => toggle(a.id)}
                      />
                      <span className="activity">{pick(a.label)}</span>
                      <span
                        className={checked.has(a.id) ? "points earned" : "points"}
                        data-testid={`points-${a.id}`}
                      >
                        {checked.has(a.id) ? a.points : 0} / {a.points}
                        <span className="sr-only"> {t("points")}</span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </fieldset>
          );
        })}
      </section>

      <footer className="footer">
        <div className="footer-actions">
          <button type="button" className="reset" onClick={() => setChecked(new Set())}>
            {t("reset")}
          </button>
          <PrintButton />
        </div>
        <p>{t("footer")}</p>
      </footer>

      <PrintSummary checked={checked} total={total} max={max} band={band} />
    </main>
    </>
  );
}
