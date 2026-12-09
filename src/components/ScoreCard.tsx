"use client";

import { useMemo, useRef, useState } from "react";
import { categories, farmer, DEMO_DEFAULTS } from "@/data/scorecard";
import { categorySubtotal, maxScore, ratingBand, totalScore } from "@/lib/score";
import { bandLabelKey } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import AppBar from "./AppBar";
import CategoryIcon from "./CategoryIcon";
import PaddyScene from "./PaddyScene";
import ScoreBreakdown from "./ScoreBreakdown";
import { useTilt } from "./useTilt";
import HowScoreWorks from "./HowScoreWorks";
import PrintButton from "./PrintButton";
import PrintSummary from "./PrintSummary";

export default function ScoreCard() {
  const { t, pick } = useLanguage();
  const [checked, setChecked] = useState<Set<string>>(() => new Set());

  const total = useMemo(() => totalScore(categories, checked), [checked]);
  const max = maxScore(categories);
  const band = ratingBand(total);
  const grid = useRef<HTMLElement>(null);
  useTilt(grid, ".card");
  const hero = useRef<HTMLElement>(null);
  useTilt(hero, ".total", 10);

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
      <header className="hero" ref={hero}>
        <PaddyScene growth={total / max} />
        <div className="hero-inner">
          <div className="hero-text">
            <h1>{t("appName")}</h1>
            <p className="hero-sub">{t("heroSub")}</p>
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
          </div>
          <div className="total">
            <div className="gauge" aria-hidden="true">
              <svg viewBox="0 0 120 120" focusable="false">
                <defs>
                  <linearGradient id="gauge-fill" x1="0" x2="1">
                    <stop offset="0" stopColor="#2f7d32" />
                    <stop offset="1" stopColor="#b07a0a" />
                  </linearGradient>
                </defs>
                <circle className="gauge-track" cx="60" cy="60" r="50" pathLength={100} />
                <circle
                  className="gauge-fill"
                  cx="60" cy="60" r="50" pathLength={100}
                  strokeDasharray="100 100"
                  style={{ strokeDashoffset: 100 - (total / max) * 100, opacity: total > 0 ? 1 : 0 }}
                />
              </svg>
            </div>
            <div className="total-text">
              <div aria-live="polite" aria-atomic="true">
                <span className="total-label">{t("totalScore")}</span>
                <span className="total-value" data-testid="total">
                  {total}
                  <small> / {max}</small>
                </span>
                <p className="band">
                  <span className="band-label">{t("bandLabel")}: </span>
                  <strong data-testid="band" data-band={band}>{t(bandLabelKey[band])}</strong>
                </p>
              </div>
              {/* Outside the live region so it is not re-read on every tick. */}
              <p className="band-note" data-testid="band-note">{t("bandNote")}</p>
            </div>
          </div>
        </div>
      </header>

      {DEMO_DEFAULTS && (
        <p className="notice" role="note">
          {t("demoNotice")}
        </p>
      )}

      <ScoreBreakdown checked={checked} />

      <HowScoreWorks />

      <section className="grid" ref={grid}>
        {categories.map((c) => {
          const sub = categorySubtotal(c, checked);
          const guidanceId = c.guidance ? `guidance-${c.id}` : undefined;
          return (
            <fieldset key={c.id} className="card" data-category={c.id} aria-describedby={guidanceId}>
              <legend>
                <CategoryIcon id={c.id} />
                <span className="card-name">{pick(c.name)}</span>
                <span className="ring">
                  <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
                    <circle className="ring-track" cx="32" cy="32" r="27" pathLength={100} />
                    <circle
                      className="ring-fill"
                      cx="32" cy="32" r="27" pathLength={100}
                      strokeDasharray="100 100"
                      style={{ strokeDashoffset: 100 - (sub / c.weight) * 100, opacity: sub > 0 ? 1 : 0 }}
                    />
                  </svg>
                  <span className="subtotal" data-testid={`subtotal-${c.id}`}>
                    {sub} / {c.weight}
                  </span>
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
                    <label className={checked.has(a.id) ? "tile on" : "tile"}>
                      <span className="tick">
                        <input
                          type="checkbox"
                          checked={checked.has(a.id)}
                          onChange={() => toggle(a.id)}
                        />
                        <svg viewBox="0 0 18 20" aria-hidden="true" focusable="false">
                          <path d="M9 19V8M9 11C6 10 4 7 4 4c3 1 5 3 5 7zm0 2c3-1 5-4 5-7-3 1-5 3-5 7z" />
                        </svg>
                      </span>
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
