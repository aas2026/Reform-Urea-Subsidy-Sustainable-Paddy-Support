"use client";

import { useActionState, useEffect, useRef } from "react";
import { removeSoilTest, saveSoilTest, type SaveSoilState } from "@/app/soil/actions";
import { BAG_KG, DOA_PH, fertilisers, HA_PER_RELONG, inputLimits, SOIL_RATES_DRAFT, TARGET_PH } from "@/data/soil";
import { soilAdvice, type SoilField, type SoilTest } from "@/lib/soil";
import { fill, type Key } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { SoilClass } from "@/data/soil";
import { latest as latestRecord, type FieldRecord } from "@/lib/records";
import { organicMatterRate } from "@/data/agronomy";
import PageHero from "./PageHero";
import RecordForms from "./RecordForms";
import ReportField from "./ReportField";
import ScoreCardLink from "./ScoreCardLink";
import { NutrientBars, PhScale } from "./Infographics";
import TableScroll from "./TableScroll";

const initial: SaveSoilState = { status: "idle", errors: [] };

const fieldLabel: Record<SoilField, Key> = {
  sampleDate: "soilSampleDate",
  lab: "soilLab",
  pH: "soilPh",
  organicMatter: "soilOm",
  availableP: "soilP",
  exchangeableK: "soilK",
  report: "reportLabel",
};

const classKey: Record<SoilClass, Key> = { low: "soilClassLow", medium: "soilClassMedium", high: "soilClassHigh" };

function NumberField({
  name,
  label,
  limits,
  required,
  step,
  invalid,
}: {
  name: SoilField;
  label: string;
  limits: { min: number; max: number };
  required?: boolean;
  step: string;
  invalid: boolean;
}) {
  return (
    <div className="field">
      <label htmlFor={`soil-${name}`}><span>{label}</span></label>
      <input
        id={`soil-${name}`}
        name={name}
        type="number"
        inputMode="decimal"
        min={limits.min}
        max={limits.max}
        step={step}
        required={required}
        aria-invalid={invalid || undefined}
      />
    </div>
  );
}

export default function SoilTestView({
  tests,
  records,
  persistent,
}: {
  tests: SoilTest[] | null;
  records: FieldRecord[] | null;
  persistent: boolean;
}) {
  const { t } = useLanguage();
  const [state, action, pending] = useActionState(saveSoilTest, initial);
  const statusRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status !== "idle") statusRef.current?.focus();
  }, [state]);
  const cec = records && (latestRecord(records, "soil_extra")?.cec as number | undefined);
  const has = (f: SoilField) => state.errors.includes(f);

  const latest = tests && tests.length > 0 ? tests[0] : null;
  const advice = latest ? soilAdvice(latest) : null;
  const phKey: Record<string, Key> = { low: "soilPhLow", target: "soilPhTarget", high: "soilPhHigh" };

  return (
    <main className="page crop">
      <PageHero title={t("soilTitle")} intro={t("soilIntro")} icon="soil" />

      {SOIL_RATES_DRAFT && (
        <p className="notice notice-strong" role="note" data-testid="soil-draft">
          {t("soilDraftNotice")}
        </p>
      )}
      {!persistent && (
        <p className="notice" role="note">
          {t("cropMemoryNotice")}
        </p>
      )}

      <section className="crop-yield" aria-labelledby="advice-title" data-testid="soil-advice">
        {latest && advice ? (
          <>
            <h2 id="advice-title">{fill(t("soilAdviceTitle"), { date: latest.sampleDate })}</h2>
            <div className={`yield-result ${advice.limeTPerHa > 0 ? "yield-down" : "yield-up"}`}>
              <p data-testid="soil-ph">
                {fill(t(phKey[advice.phStatus]), { ph: latest.pH.toFixed(1), min: TARGET_PH.min, max: TARGET_PH.max })}
              </p>
              <p className="yield-headline" data-testid="soil-lime">
                {advice.limeTPerHa > 0
                  ? fill(t("soilLimeYes"), {
                      t: advice.limeTPerHa,
                      bags: Math.round(((advice.limeTPerHa * 1000 * HA_PER_RELONG) / BAG_KG) * 10) / 10,
                    })
                  : t("soilLimeNo")}
              </p>
            </div>
            <p className="crop-note">{fill(t("soilDoaPh"), DOA_PH)}</p>
            {typeof cec === "number" && (
              <p data-testid="organic-matter">{fill(t("soilOrganicAdvice"), { cec, t: organicMatterRate(cec) })}</p>
            )}
            <PhScale ph={latest.pH} min={TARGET_PH.min} max={TARGET_PH.max} label={t("phTargetLabel")} />
            <NutrientBars
              unit={t("soilKgHa")}
              rows={[
                { label: "N", value: advice.need.N },
                { label: "P₂O₅", value: advice.need.P2O5 },
                { label: "K₂O", value: advice.need.K2O },
              ]}
            />

            <div className="soil-tables">
              <TableScroll>
                <table className="crop-table" data-testid="soil-need">
                  <caption>{t("soilNeedTitle")}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t("soilNutrient")}</th>
                      <th scope="col">{t("soilSoilLevel")}</th>
                      <th scope="col" className="num">{t("soilKgHa")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><th scope="row">N</th><td>–</td><td className="num">{advice.need.N}</td></tr>
                    <tr><th scope="row">P₂O₅</th><td>{t(classKey[advice.need.pClass])}</td><td className="num">{advice.need.P2O5}</td></tr>
                    <tr><th scope="row">K₂O</th><td>{t(classKey[advice.need.kClass])}</td><td className="num">{advice.need.K2O}</td></tr>
                  </tbody>
                </table>
              </TableScroll>
              <TableScroll>
                <table className="crop-table" data-testid="soil-products">
                  <caption>{t("soilProductsTitle")}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{t("soilProduct")}</th>
                      <th scope="col" className="num">{t("soilKgHa")}</th>
                      <th scope="col" className="num">{t("soilBagsHa")}</th>
                      <th scope="col" className="num">{t("soilKgRelong")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {advice.products.map((p) => (
                      <tr key={p.id}>
                        <th scope="row">{fertilisers[p.id].name}</th>
                        <td className="num">{p.kgPerHa}</td>
                        <td className="num">{p.bagsPerHa}</td>
                        <td className="num">{p.kgPerRelong}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            </div>
            <p className="crop-note">{t("soilSplitNote")}</p>
          </>
        ) : (
          <>
            <h2 id="advice-title">{t("soilTitle")}</h2>
            <p data-testid="soil-none">{t("soilNoTests")}</p>
          </>
        )}
      </section>

      <section className="card crop-form" aria-labelledby="soil-form-title">
        <h2 id="soil-form-title">{t("soilFormTitle")}</h2>
        <div ref={statusRef} tabIndex={-1} aria-live="polite">
          {state.status === "saved" && <p className="crop-saved" role="status">{t("soilSaved")}</p>}
          {state.status === "saved" && <ScoreCardLink />}
          {state.status === "error" && (
            <div className="auth-error" role="alert" data-testid="soil-errors">
              {state.failed ? (
                t("soilSaveFailed")
              ) : (
                <>
                  {t("cropErrorsTitle")}
                  <ul>{state.errors.map((e) => <li key={e}>{t(fieldLabel[e])}</li>)}</ul>
                </>
              )}
            </div>
          )}
        </div>
        <form action={action} className="crop-fields">
          <div className="field">
            <label htmlFor="soil-sampleDate"><span>{t("soilSampleDate")}</span></label>
            <input id="soil-sampleDate" name="sampleDate" type="date" required aria-invalid={has("sampleDate") || undefined} />
          </div>
          <div className="field">
            <label htmlFor="soil-lab"><span>{t("soilLab")}</span></label>
            <input id="soil-lab" name="lab" maxLength={80} aria-invalid={has("lab") || undefined} />
          </div>
          <NumberField name="pH" label={t("soilPh")} limits={inputLimits.pH} step="0.01" required invalid={has("pH")} />
          <NumberField name="organicMatter" label={t("soilOm")} limits={inputLimits.organicMatter} step="0.01" invalid={has("organicMatter")} />
          <NumberField name="availableP" label={t("soilP")} limits={inputLimits.availableP} step="0.01" required invalid={has("availableP")} />
          <NumberField name="exchangeableK" label={t("soilK")} limits={inputLimits.exchangeableK} step="0.01" required invalid={has("exchangeableK")} />
          <ReportField id="soil-report" invalid={has("report")} />
          <div className="crop-submit">
            <button className="btn" type="submit" disabled={pending}>
              {pending ? t("cropSaving") : t("soilSave")}
            </button>
            <small className="field-hint">{t("soilScoreNote")}</small>
          </div>
        </form>
      </section>

      {tests === null ? (
        <p className="auth-error" role="alert">{t("cropLoadError")}</p>
      ) : (
        tests.length > 0 && (
          <section className="crop-list" aria-labelledby="soil-list-title">
            <h2 id="soil-list-title">{t("soilHistoryTitle")}</h2>
            <TableScroll>
              <table className="crop-table" data-testid="soil-table">
                <thead>
                  <tr>
                    <th scope="col">{t("soilSampleDate")}</th>
                    <th scope="col" className="num">pH</th>
                    <th scope="col" className="num">{t("soilP")}</th>
                    <th scope="col" className="num">{t("soilK")}</th>
                    <th scope="col">{t("soilLab")}</th>
                    <th scope="col">{t("reportColumn")}</th>
                    <th scope="col"><span className="sr-only">{t("cropActions")}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {tests.map((s) => (
                    <tr key={s.id}>
                      <th scope="row">{s.sampleDate}</th>
                      <td className="num">{s.pH.toFixed(2)}</td>
                      <td className="num">{s.availableP}</td>
                      <td className="num">{s.exchangeableK}</td>
                      <td>{s.lab || "–"}</td>
                      <td>{s.reportName ? <a className="report-link" href={`/report/soil/${s.id}`} download>{s.reportName}</a> : "–"}</td>
                      <td>
                        <form action={removeSoilTest}>
                          <input type="hidden" name="id" value={s.id} />
                          <button type="submit" className="reset small" aria-label={fill(t("soilRemoveLabel"), { date: s.sampleDate })}>
                            {t("cropRemove")}
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </section>
        )
      )}

      <RecordForms tab="soil" records={records} />

      <footer className="footer">
        <p>{t("cropFoot")}</p>
      </footer>
    </main>
  );
}
