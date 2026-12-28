"use client";

import { useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { categories, farmer, DEMO_DEFAULTS, type Activity, type RecordSource } from "@/data/scorecard";
import { categorySubtotal, maxScore, ratingBand, totalScore } from "@/lib/score";
import { RATE_TOLERANCE_PCT } from "@/data/agronomy";
import type { SeasonData } from "@/lib/indicators";
import { blockedByRecords, earnedByRecords, NO_RECORDS, type ScoreRecords } from "@/lib/recordScore";
import { bandLabelKey, fill, type Key } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import CategoryIcon from "./CategoryIcon";
import PaddyScene from "./PaddyScene";
import ScoreBreakdown from "./ScoreBreakdown";
import SeasonOverview from "./SeasonOverview";
import { dropHandTicks, setHandTicks, toggleHandTick, useHandTicks } from "./handTicks";
import { useTilt } from "./useTilt";
import HowScoreWorks from "./HowScoreWorks";
import PrintButton from "./PrintButton";
import PrintSummary from "./PrintSummary";

const waitingKey = {
  soil: "recordWaitSoil", yield: "recordWaitYield", photos: "recordWaitPhotos",
  fertiliser: "recordWaitFertiliser", strawMethod: "recordWaitStrawMethod", strawRecord: "recordWaitStrawRecord",
  income: "recordWaitIncome", water: "recordWaitWater",
} as const satisfies Record<RecordSource, Key>;
const earnedKey = {
  soil: "recordFromSoil", yield: "recordFromYield", photos: "recordFromPhotos",
  fertiliser: "recordFromFertiliser", strawMethod: "recordFromStrawMethod", strawRecord: "recordFromStrawRecord",
  income: "recordFromIncome", water: "recordFromWater",
} as const satisfies Record<RecordSource, Key>;

/** `records` and `data` come from the other tabs; null means they could not be loaded. */
export default function ScoreCard({ records, data }: { records: ScoreRecords | null; data: SeasonData | null }) {
  const { t, pick } = useLanguage();
  const router = useRouter();
  const ticked = useHandTicks();
  const found = records ?? NO_RECORDS;
  const auto = useMemo(() => earnedByRecords(records ?? NO_RECORDS), [records]);
  const blocked = useMemo(() => blockedByRecords(records ?? NO_RECORDS), [records]);
  useEffect(() => dropHandTicks(new Set([...auto, ...blocked])), [auto, blocked]);
  // Saved records and hand ticks together; score.ts turns them into points.
  const checked = useMemo(() => new Set([...auto, ...[...ticked].filter((id) => !blocked.has(id))]), [auto, blocked, ticked]);

  const total = useMemo(() => totalScore(categories, checked), [checked]);
  const max = maxScore(categories);
  const band = ratingBand(total);
  const grid = useRef<HTMLElement>(null);
  useTilt(grid, ".card");
  const hero = useRef<HTMLElement>(null);
  useTilt(hero, ".total", 10);

  // Records may be saved in another tab or on another device: read them again on return.
  useEffect(() => {
    const onVisible = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  function recordNote(a: Activity): string | null {
    if (!a.record) return null;
    if (blocked.has(a.id)) {
      return a.record === "fertiliser"
        ? fill(t("recordFertiliserOff"), { value: found.fertiliserOff!, pct: RATE_TOLERANCE_PCT })
        : t("recordStrawBurned");
    }
    const value = found[a.record];
    return value === null ? t(waitingKey[a.record]) : fill(t(earnedKey[a.record]), { value });
  }

  return (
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

      {records === null && (
        <p className="auth-error" role="alert" data-testid="records-error">{t("recordsError")}</p>
      )}

      <ScoreBreakdown checked={checked} />

      {data && <SeasonOverview data={data} photos={found.photos} />}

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
                {c.activities.map((a) => {
                  const note = recordNote(a);
                  return (
                  <li key={a.id}>
                    <label className={checked.has(a.id) ? "tile on" : "tile"}>
                      <span className="tick">
                        <input
                          type="checkbox"
                          checked={checked.has(a.id)}
                          disabled={auto.has(a.id) || blocked.has(a.id)}
                          aria-describedby={note ? `record-${a.id}` : undefined}
                          onChange={() => toggleHandTick(a.id)}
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
                    {note && (
                      <p
                        id={`record-${a.id}`}
                        className={auto.has(a.id) ? "record-note found" : "record-note"}
                        data-testid={`record-${a.id}`}
                      >
                        {note}
                      </p>
                    )}
                  </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}
      </section>

      <footer className="footer">
        <div className="footer-actions">
          <button type="button" className="reset" onClick={() => setHandTicks(new Set())}>
            {t("reset")}
          </button>
          <PrintButton />
        </div>
        <p>{t("footer")}</p>
      </footer>

      <PrintSummary checked={checked} total={total} max={max} band={band} />
    </main>
  );
}
