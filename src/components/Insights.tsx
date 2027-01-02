"use client";

/** What the records on each tab add up to. All figures come from src/lib/indicators.ts. */
import {
  AGRONOMIC_EFFICIENCY, AWD, GHG, LCC, RATE_TOLERANCE_PCT, SEED_RATE,
} from "@/data/agronomy";
import { COST_FIELDS, recordKinds, riceChecks } from "@/data/records";
import { fertilisers } from "@/data/soil";
import { formatNumber as num } from "@/lib/format";
import {
  carbonEstimate, drainWindow, dryingEvents, fertiliserSummary, floweringWindow, incomeSummary, isRecycled, leafAdvice,
  litresPerKg, nutrientEfficiency, plantingInfo, riceCheckSummary, waterAdvice, waterIssues,
  type SeasonData, type WaterAdvice, type WaterIssue,
} from "@/lib/indicators";
import { latest, ofKind } from "@/lib/records";
import { plannedLines, stagePlan } from "@/lib/soil";
import { fill, type Key } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import Tiles from "./Tiles";
import TableScroll from "./TableScroll";

/** Dates that never break in the middle. */
const range = (w: { from: string; to: string }) => `${w.from} – ${w.to}`.replaceAll("-", "\u2011");

type Props = { data: SeasonData };

function Panel({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className="crop-yield" aria-labelledby={`${id}-title`} data-testid={id}>
      <h2 id={`${id}-title`}>{title}</h2>
      {children}
    </section>
  );
}

function Result({ tone, children }: { tone: "up" | "down" | "same"; children: React.ReactNode }) {
  return <div className={`yield-result yield-${tone}`}>{children}</div>;
}

export function FieldInsight({ data }: Props) {
  const { t, pick } = useLanguage();
  const rice = riceCheckSummary(data);
  const planting = latest(data.records, "planting");
  const target = planting && planting.method !== "transplant_hand" ? SEED_RATE[planting.method as keyof typeof SEED_RATE] : null;
  const seed = planting?.seedRate as number | undefined;
  return (
    <Panel id="field-insight" title={t("riceTitle")}>
      {rice ? (
        <Result tone={rice.open.length ? "same" : "up"}>
          <p className="yield-headline" data-testid="rice-passed">{fill(t("ricePassed"), { n: rice.passed, max: riceChecks.length })}</p>
          {rice.open.length > 0 && (
            <>
              <p>{t("riceActions")}</p>
              <ul>{rice.open.map((x) => <li key={x.id}><b>{pick(riceChecks.find((c) => c.id === x.id)!.label)}:</b> {x.action}</li>)}</ul>
            </>
          )}
        </Result>
      ) : (
        <p>{t("riceNone")}</p>
      )}
      {target && seed !== undefined && (
        <Tiles tiles={[{
          id: "seed", label: t("seedTile"), value: `${num(seed)} kg/ha`,
          note: fill(t("seedNote"), { target: target.min === target.max ? target.min : `${target.min}–${target.max}` }),
          tone: seed >= target.min && seed <= target.max ? "good" : "warn",
        }]} />
      )}
      <p className="crop-note">{t("recordNoPoints")}</p>
    </Panel>
  );
}

export function FertiliserInsight({ data }: Props) {
  const { t } = useLanguage();
  const f = fertiliserSummary(data);
  const e = nutrientEfficiency(data);
  const plan = plantingInfo(data);
  const rows = data.soil && stagePlan(plannedLines(data.soil), plan.method, plan.maturityDays, plan.plantedOn);
  const leaf = latest(data.records, "leaf_colour");
  const names = { N: "N", P2O5: "P₂O₅", K2O: "K₂O" } as const;
  const short = f?.recommended
    ? (["P2O5", "K2O"] as const).filter((k) => f.used[k] < f.recommended![k] * (1 - RATE_TOLERANCE_PCT / 100)).map((k) => names[k])
    : [];
  return (
    <>
      <Panel id="fert-insight" title={t("fertUsedTitle")}>
        {!f ? <p>{t("fertNone")}</p> : (
          <>
            {f.recommended ? (
              <Result tone={f.followed ? "up" : "same"}>
                <p className="yield-headline" data-testid="fert-match">{fill(t(f.followed ? "fertFollowed" : "fertOff"), { pct: f.pct!, tol: RATE_TOLERANCE_PCT })}</p>
                {short.length > 0 && <p data-testid="fert-short">{fill(t("fertShort"), { list: short.join(", ") })}</p>}
              </Result>
            ) : <p className="notice">{t("fertNeedSoil")}</p>}
            <TableScroll>
              <table className="crop-table" data-testid="fert-table">
                <thead><tr>
                  <th scope="col">{t("soilNutrient")}</th>
                  <th scope="col" className="num">{t("fertUsed")}</th>
                  <th scope="col" className="num">{t("fertRecommended")}</th>
                </tr></thead>
                <tbody>
                  {(["N", "P2O5", "K2O"] as const).map((k) => (
                    <tr key={k}>
                      <th scope="row">{names[k]}</th>
                      <td className="num">{num(f.used[k])}</td>
                      <td className="num">{f.recommended ? num(f.recommended[k]) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </>
        )}
        <Tiles tiles={[
          e && { id: "n-use", label: t("effN"), value: `${num(e.perKgN)} kg` },
          e?.perKgP != null && { id: "p-use", label: t("effP"), value: `${num(e.perKgP)} kg` },
          e?.extraPerKgN != null && {
            id: "n-gain", label: t("effGain"), value: `${num(e.extraPerKgN, 1)} kg`,
            note: fill(t("effGainNote"), AGRONOMIC_EFFICIENCY), tone: e.extraPerKgN >= AGRONOMIC_EFFICIENCY.min ? "good" : "warn",
          },
          leaf && {
            id: "leaf", label: fill(t("leafTile"), { date: String(leaf.date) }),
            value: t(leafAdvice(leaf) === "apply" ? "leafApply" : "leafWait"),
            note: fill(t("leafNote"), { n: Number(leaf.pale), critical: LCC.critical[plan.method] }),
            tone: leafAdvice(leaf) === "apply" ? "warn" : "good",
          },
        ]} />
        {!e && <p className="crop-note">{t("effNeed")}</p>}
      </Panel>
      <Panel id="fert-plan" title={t("planTitle")}>
        {!rows ? <p>{t("planNeedSoil")}</p> : (
          <TableScroll>
            <table className="crop-table" data-testid="fert-schedule">
              <thead><tr>
                <th scope="col">{t("planStage")}</th>
                <th scope="col">{t("soilProduct")}</th>
                <th scope="col" className="num">{t("soilKgHa")}</th>
                <th scope="col">{t(plan.method === "direct" ? "planDaysDirect" : "planDaysTransplant")}</th>
                <th scope="col">{t("planDates")}</th>
              </tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={`${r.stage}-${r.product}`}>
                    <th scope="row">{r.stage}</th>
                    <td>{fertilisers[r.product].name}</td>
                    <td className="num">{r.kgPerHa}</td>
                    <td>{r.days[0]}–{r.days[1]}</td>
                    <td>{r.from ? `${r.from} – ${r.to}` : t("planNoDate")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
        <p className="crop-note">{t("planNote")}</p>
      </Panel>
    </>
  );
}

const adviceKey: Record<WaterAdvice, Key> = { irrigate: "waterIrrigate", keepFlooded: "waterKeep", ok: "waterOk", drained: "waterDrained" };
const issueKey: Record<WaterIssue, Key> = { ph: "issuePh", ec: "issueEc", ammonia: "issueAmmonia", look: "issueLook" };

export function WaterInsight({ data }: Props) {
  const { t } = useLanguage();
  const a = waterAdvice(data);
  const bloom = floweringWindow(data);
  const drain = drainWindow(data);
  const litres = litresPerKg(data);
  const quality = latest(data.records, "water_quality");
  const issues = quality && waterIssues(quality);
  return (
    <Panel id="water-insight" title={t("waterNow")}>
      {a ? (
        <Result tone={a.advice === "ok" || a.advice === "drained" ? "up" : "down"}>
          <p className="yield-headline" data-testid="water-advice">{fill(t(adviceKey[a.advice]), { cm: AWD.floodToCm })}</p>
          <p>{fill(t("waterReading"), { depth: a.depth, date: a.date })}</p>
        </Result>
      ) : <p>{t("waterNone")}</p>}
      <Tiles tiles={[
        a && { id: "drying", label: t("dryingTile"), value: num(dryingEvents(data)), note: t("dryingNote") },
        bloom && { id: "flowering", label: t("floweringTile"), value: range(bloom), note: fill(t("floweringNote"), { cm: AWD.floodToCm }) },
        drain && { id: "drain", label: t("drainTile"), value: range(drain), note: t("drainNote") },
        litres !== null && { id: "litres", label: t("litresTile"), value: `${num(litres)} l/kg`, note: t("litresNote") },
        issues && {
          id: "quality", label: fill(t("qualityTile"), { date: String(quality.date) }),
          value: t(issues.length ? "qualityCheck" : "qualityOk"),
          note: issues.map((i) => t(issueKey[i])).join(" ") || undefined, tone: issues.length ? "warn" : "good",
        },
      ]} />
      <p className="crop-note">{fill(t("waterNote"), { cm: Math.abs(AWD.irrigateAtCm) })}</p>
    </Panel>
  );
}

const assumedKey = { levels: "assumedLevels", preSeason: "assumedPreSeason", straw: "assumedStraw", fertiliser: "assumedFertiliser" } as const;

export function StrawInsight({ data }: Props) {
  const { t } = useLanguage();
  const straw = latest(data.records, "straw");
  const c = carbonEstimate(data);
  const has = (kind: Parameters<typeof ofKind>[1]) => ofKind(data.records, kind).length > 0;
  const ready: [Key, boolean][] = [
    ["readyDates", c !== null],
    ["readyLevels", has("water_level")],
    ["readyWater", has("water_season")],
    ["readyFert", has("fertiliser")],
    ["readyStraw", straw !== null],
    ["readyYield", Boolean(data.season?.yieldTHa)],
  ];
  const parts: [Key, number][] = c
    ? [["carbonMethane", c.methane], ["carbonN2o", c.nitrousOxide], ["carbonUrea", c.urea], ["carbonBurning", c.burning]]
    : [];
  return (
    <>
      {straw && (
        <Panel id="straw-insight" title={t("strawResultTitle")}>
          <Result tone={isRecycled(straw) ? "up" : "down"}>
            <p className="yield-headline">{t(isRecycled(straw) ? "strawRecycled" : "strawBurned")}</p>
          </Result>
        </Panel>
      )}
      <Panel id="carbon-insight" title={t("carbonTitle")}>
        <p className="notice notice-strong" role="note">{t("carbonNotice")}</p>
        {!c ? <p>{t("carbonNeed")}</p> : (
          <>
            <Tiles tiles={[
              { id: "carbon-total", label: t("carbonTotal"), value: `${num(c.total / 1000, 1)} t CO₂e/ha`, note: fill(t("carbonDays"), { days: c.days }) },
              c.perKg !== null && { id: "carbon-kg", label: t("carbonPerKg"), value: `${num(c.perKg, 2)} kg CO₂e` },
              {
                id: "carbon-saving", label: t("carbonSaving"), value: `${num(c.potentialT, 2)} t CO₂e`,
                note: fill(t(c.drying > 0 ? "carbonSavingNote" : "carbonNoDrying"), { n: c.drying, pct: GHG.uncertainty * 100 }),
              },
            ]} />
            <TableScroll>
              <table className="crop-table" data-testid="carbon-table">
                <caption>{t("carbonParts")}</caption>
                <tbody>
                  {parts.map(([k, v]) => <tr key={k}><th scope="row">{t(k)}</th><td className="num">{num(v)}</td></tr>)}
                </tbody>
                <tfoot><tr><th scope="row">{t("printTotal")}</th><td className="num">{num(c.total)}</td></tr></tfoot>
              </table>
            </TableScroll>
            {c.assumed.length > 0 && (
              <>
                <p className="crop-note">{t("assumedTitle")}</p>
                <ul className="crop-note">{c.assumed.map((x) => <li key={x}>{t(assumedKey[x])}</li>)}</ul>
              </>
            )}
          </>
        )}
        <p className="crop-note">{t("carbonStrawNote")}</p>
        <h3>{t("readyTitle")}</h3>
        <ul className="ready-list" data-testid="carbon-ready">
          {ready.map(([k, ok]) => (
            <li key={k} className={ok ? "ok" : undefined}>
              <span aria-hidden="true">{ok ? "✓" : "○"}</span> {t(k)}<span className="sr-only">: {t(ok ? "readyYes" : "readyNo")}</span>
            </li>
          ))}
        </ul>
        <p className="crop-note">{t("readyNote")}</p>
      </Panel>
    </>
  );
}

export function IncomeInsight({ data }: Props) {
  const { t, pick } = useLanguage();
  const i = incomeSummary(data);
  const record = latest(data.records, "income");
  const fields = recordKinds.find((k) => k.id === "income")!.fields;
  return (
    <Panel id="income-insight" title={t("incomeResultTitle")}>
      {!i || !record ? <p>{t("incomeNone")}</p> : (
        <>
          <Result tone={i.net >= 0 ? "up" : "down"}>
            <p className="yield-headline" data-testid="income-net">{fill(t("incomeNet"), { net: num(i.net), ha: num(i.netPerHa) })}</p>
          </Result>
          <Tiles tiles={[
            { id: "sales", label: t("incomeSales"), value: `RM ${num(i.revenue)}` },
            { id: "subsidies", label: t("incomeSubsidies"), value: `RM ${num(i.subsidies)}` },
            { id: "costs", label: t("incomeCosts"), value: `RM ${num(i.costs)}` },
            i.costPerTonne !== null && { id: "cost-tonne", label: t("incomePerTonne"), value: `RM ${num(i.costPerTonne)}` },
          ]} />
          {i.costs > 0 && (
            <div className="nutrient-bars" aria-hidden="true">
              {COST_FIELDS.map((f) => {
                const v = record[f] as number;
                return (
                  <div className="nutrient-row cost-row" key={f}>
                    <span className="nutrient-label">{pick(fields.find((x) => x.id === f)!.label).replace(", RM", "")}</span>
                    <span className="nutrient-track"><i style={{ width: `${(v / i.costs) * 100}%` }} /></span>
                    <span className="nutrient-value">{num((v / i.costs) * 100)}%</span>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
      <p className="crop-note">{t("incomeNote")}</p>
    </Panel>
  );
}
