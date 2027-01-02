"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { removeSeason, saveSeason, type SaveSeasonState } from "@/app/crop/actions";
import {
  seasonTypes,
  varieties,
  VARIETY_DAYS_DRAFT,
  YEAR_MAX,
  YEAR_MIN,
  YIELD_MAX,
  YIELD_MIN,
} from "@/data/crop";
import { expectedHarvestDate, sortSeasons, yieldChange, type FieldError, type Season } from "@/lib/crop";
import { fill, type Key } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import { currentSeason } from "@/data/scorecard";
import type { FieldRecord } from "@/lib/records";
import PageHero from "./PageHero";
import RecordForms from "./RecordForms";
import ReportField from "./ReportField";
import ScoreCardLink from "./ScoreCardLink";
import { YieldChart } from "./Infographics";
import TableScroll from "./TableScroll";

const initial: SaveSeasonState = { status: "idle", errors: [] };

const fieldLabel: Record<Exclude<FieldError, "harvestBeforeSowing" | "yield">, Key> = {
  seasonType: "cropSeasonType",
  year: "cropYear",
  sowingDate: "cropSowingDate",
  variety: "cropVariety",
  expectedHarvest: "cropExpectedHarvest",
  report: "reportLabel",
};

const signed = (n: number, digits: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(digits)}`;

export default function CropRecord({
  seasons,
  records,
  persistent,
}: {
  seasons: Season[] | null;
  records: FieldRecord[] | null;
  persistent: boolean;
}) {
  const { t, pick } = useLanguage();
  const [state, action, pending] = useActionState(saveSeason, initial);
  const statusRef = useRef<HTMLDivElement>(null);

  const [sowingDate, setSowingDate] = useState("");
  const [variety, setVariety] = useState("");
  const [expected, setExpected] = useState("");

  useEffect(() => {
    if (state.status !== "idle") statusRef.current?.focus();
  }, [state]);

  function recompute(nextSowing: string, nextVariety: string) {
    const computed = expectedHarvestDate(nextSowing, nextVariety);
    if (computed) setExpected(computed);
  }

  const seasonName = (s: Pick<Season, "seasonType" | "year">) => {
    const type = seasonTypes.find((x) => x.id === s.seasonType);
    return `${type ? pick(type.label) : s.seasonType} ${s.year}`;
  };
  const varietyName = (id: string) =>
    id === "OTHER" ? t("cropOtherVariety") : (varieties.find((v) => v.id === id)?.name ?? id);
  const selectedDays = varieties.find((v) => v.id === variety)?.days;

  const change = seasons ? yieldChange(seasons) : null;
  // Last six harvested seasons, oldest first, for the chart (display only).
  const harvested = seasons ? sortSeasons(seasons).filter((s) => s.yieldTHa !== null).slice(-6) : [];
  const years = Array.from({ length: YEAR_MAX - YEAR_MIN + 1 }, (_, i) => YEAR_MAX - i);
  const has = (e: FieldError) => state.errors.includes(e);

  return (
    <main className="page crop">
      <PageHero title={t("cropTitle")} intro={t("cropIntro")} icon="crop" />

      {!persistent && (
        <p className="notice" role="note" data-testid="memory-notice">
          {t("cropMemoryNotice")}
        </p>
      )}

      <section className="crop-yield" aria-labelledby="yield-title" data-testid="yield-change">
        <h2 id="yield-title">{t("yieldTitle")}</h2>
        {change ? (
          <div className={`yield-result yield-${change.direction}`} data-direction={change.direction}>
            <p className="yield-headline">
              <span aria-hidden="true">{change.direction === "up" ? "▲" : change.direction === "down" ? "▼" : "■"} </span>
              {t(change.direction === "up" ? "yieldUp" : change.direction === "down" ? "yieldDown" : "yieldSame")}
            </p>
            <p data-testid="yield-detail">
              {fill(t("yieldDetail"), {
                current: (change.current.yieldTHa as number).toFixed(2),
                currentSeason: seasonName(change.current),
                previous: (change.previous.yieldTHa as number).toFixed(2),
                previousSeason: seasonName(change.previous),
                diff: signed(change.diff, 2),
                percent: change.percent === null ? "–" : `${signed(change.percent, 1)}%`,
              })}
            </p>
          </div>
        ) : (
          <p>{t("yieldNeedTwo")}</p>
        )}
        {harvested.length > 0 && (
          <YieldChart
            unit={t("cropYield")}
            bars={harvested.map((h, i) => ({
              label: seasonName(h),
              value: h.yieldTHa as number,
              latest: i === harvested.length - 1,
            }))}
          />
        )}
        <p className="crop-note">{t("yieldNote")}</p>
      </section>

      <section className="card crop-form" aria-labelledby="form-title">
        <h2 id="form-title">{t("cropFormTitle")}</h2>

        <div ref={statusRef} tabIndex={-1} aria-live="polite">
          {state.status === "saved" && <p className="crop-saved" role="status">{t("cropSaved")}</p>}
          {state.status === "saved" && <ScoreCardLink />}
          {state.status === "error" && (
            <div className="auth-error" role="alert" data-testid="crop-errors">
              {state.failed ? (
                t("cropSaveFailed")
              ) : (
                <>
                  {t("cropErrorsTitle")}
                  <ul>
                    {state.errors.map((e) => (
                      <li key={e}>
                        {e === "harvestBeforeSowing"
                          ? t("cropErrHarvestBeforeSowing")
                          : e === "yield"
                            ? fill(t("cropErrYield"), { min: YIELD_MIN, max: YIELD_MAX })
                            : t(fieldLabel[e])}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>

        <form action={action} className="crop-fields">
          <div className="field">
            <label htmlFor="crop-seasonType"><span>{t("cropSeasonType")}</span></label>
            <select id="crop-seasonType" name="seasonType" required defaultValue="main" aria-invalid={has("seasonType") || undefined}>
              {seasonTypes.map((s) => (
                <option key={s.id} value={s.id}>{pick(s.label)}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="crop-year"><span>{t("cropYear")}</span></label>
            <select id="crop-year" name="year" required defaultValue="2026" aria-invalid={has("year") || undefined}>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="crop-sowingDate"><span>{t("cropSowingDate")}</span></label>
            <input
              id="crop-sowingDate"
              type="date"
              name="sowingDate"
              required
              value={sowingDate}
              aria-invalid={has("sowingDate") || undefined}
              onChange={(e) => {
                setSowingDate(e.target.value);
                recompute(e.target.value, variety);
              }}
            />
          </div>
          <div className="field">
            <label htmlFor="crop-variety"><span>{t("cropVariety")}</span></label>
            <select
              id="crop-variety"
              name="variety"
              required
              value={variety}
              aria-invalid={has("variety") || undefined}
              onChange={(e) => {
                setVariety(e.target.value);
                recompute(sowingDate, e.target.value);
              }}
            >
              <option value="" disabled>{t("cropChoose")}</option>
              {varieties.map((v) => (
                <option key={v.id} value={v.id}>{varietyName(v.id)}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="crop-expected"><span>{t("cropExpectedHarvest")}</span></label>
            <input
              id="crop-expected"
              type="date"
              name="expectedHarvest"
              value={expected}
              aria-invalid={has("expectedHarvest") || has("harvestBeforeSowing") || undefined}
              aria-describedby="expected-hint"
              onChange={(e) => setExpected(e.target.value)}
            />
            <small id="expected-hint" className="field-hint">
              {selectedDays !== undefined && fill(t("cropExpectedHint"), { days: selectedDays })}
              {VARIETY_DAYS_DRAFT && <> {t("cropDaysDraft")}</>}
            </small>
          </div>
          <div className="field">
            <label htmlFor="crop-yield"><span>{t("cropYield")}</span></label>
            <input
              id="crop-yield"
              type="number"
              name="yieldTHa"
              inputMode="decimal"
              min={YIELD_MIN}
              max={YIELD_MAX}
              step="0.01"
              aria-invalid={has("yield") || undefined}
              aria-describedby="yield-hint"
            />
            <small id="yield-hint" className="field-hint">{t("cropYieldHint")} {fill(t("cropScoreNote"), { season: seasonName(currentSeason) })}</small>
          </div>
          <ReportField id="crop-report" invalid={has("report")} />
          <div className="crop-submit">
            <button className="btn" type="submit" disabled={pending}>
              {pending ? t("cropSaving") : t("cropSave")}
            </button>
            <small className="field-hint">{t("cropSameSeasonNote")}</small>
          </div>
        </form>
      </section>

      <section className="crop-list" aria-labelledby="list-title">
        <h2 id="list-title">{t("cropTableTitle")}</h2>
        {seasons === null ? (
          <p className="auth-error" role="alert">{t("cropLoadError")}</p>
        ) : seasons.length === 0 ? (
          <p data-testid="crop-none">{t("cropNone")}</p>
        ) : (
          <TableScroll>
            <table className="crop-table" data-testid="crop-table">
              <thead>
                <tr>
                  <th scope="col">{t("cropSeasonType")}</th>
                  <th scope="col">{t("cropSowingDate")}</th>
                  <th scope="col">{t("cropVariety")}</th>
                  <th scope="col">{t("cropExpectedHarvest")}</th>
                  <th scope="col" className="num">{t("cropYield")}</th>
                  <th scope="col">{t("reportColumn")}</th>
                  <th scope="col"><span className="sr-only">{t("cropActions")}</span></th>
                </tr>
              </thead>
              <tbody>
                {[...seasons].reverse().map((s) => (
                  <tr key={s.id}>
                    <th scope="row">{seasonName(s)}</th>
                    <td>{s.sowingDate}</td>
                    <td>{varietyName(s.variety)}</td>
                    <td>{s.expectedHarvest}</td>
                    <td className="num">{s.yieldTHa === null ? t("cropNotHarvested") : s.yieldTHa.toFixed(2)}</td>
                    <td>{s.reportName ? <a className="report-link" href={`/report/crop/${s.id}`} download>{s.reportName}</a> : "–"}</td>
                    <td>
                      <form action={removeSeason}>
                        <input type="hidden" name="id" value={s.id} />
                        <button
                          type="submit"
                          className="reset small"
                          aria-label={fill(t("cropRemoveLabel"), { season: seasonName(s) })}
                        >
                          {t("cropRemove")}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
      </section>

      <RecordForms tab="crop" records={records} />

      <footer className="footer">
        <p>{t("cropFoot")}</p>
      </footer>
    </main>
  );
}
