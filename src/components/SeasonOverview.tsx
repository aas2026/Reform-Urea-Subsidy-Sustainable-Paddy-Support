"use client";

import Link from "next/link";
import { kindsFor, type Tab } from "@/data/records";
import { formatNumber } from "@/lib/format";
import {
  carbonEstimate, fertiliserSummary, incomeSummary, litresPerKg, riceCheckSummary, type SeasonData,
} from "@/lib/indicators";
import { ofKind } from "@/lib/records";
import { fill, type Key } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import { HERO_ICONS } from "./PageHero";

const tabs: { id: Tab; name: Key }[] = [
  { id: "field", name: "navField" }, { id: "soil", name: "navSoil" }, { id: "fertiliser", name: "navFertiliser" },
  { id: "water", name: "navWater" }, { id: "photos", name: "navPhotos" }, { id: "crop", name: "navCrop" },
  { id: "straw", name: "navStraw" }, { id: "income", name: "navIncome" },
];

/** What every tab holds for this season, on the score card. Information only: no points come from here. */
export default function SeasonOverview({ data, photos }: { data: SeasonData; photos: string | null }) {
  const { t } = useLanguage();
  // Records kept outside field_records: the soil test, the photo case and the season itself.
  const own: Partial<Record<Tab, boolean>> = { soil: data.soil !== null, photos: photos !== null, crop: data.season !== null };

  const rice = riceCheckSummary(data);
  const fert = fertiliserSummary(data);
  const litres = litresPerKg(data);
  const carbon = carbonEstimate(data);
  const income = incomeSummary(data);
  const figure: Partial<Record<Tab, string | null>> = {
    field: rice && fill(t("overviewRiceCheck"), { n: rice.passed }),
    soil: data.soil && `pH ${data.soil.pH.toFixed(1)}`,
    fertiliser: fert && (fert.pct === null ? `${formatNumber(fert.used.N)} kg N/ha` : fill(t("overviewFertiliser"), { pct: fert.pct })),
    water: litres === null ? null : fill(t("overviewWater"), { n: formatNumber(litres) }),
    photos: photos && fill(t("overviewPhotos"), { date: photos }),
    crop: data.season?.yieldTHa ? `${formatNumber(data.season.yieldTHa, 2)} t/ha` : null,
    straw: carbon && fill(t("overviewCarbon"), { n: formatNumber(carbon.total / 1000, 1) }),
    income: income && `RM ${formatNumber(income.netPerHa)}/ha`,
  };

  return (
    <section className="breakdown" aria-labelledby="overview-title" data-testid="overview">
      <h2 id="overview-title">{t("overviewTitle")}</h2>
      <p className="breakdown-lead">{t("overviewLead")}</p>
      <ul className="overview">
        {tabs.map(({ id, name }) => {
          const kinds = kindsFor(id);
          const total = kinds.length + (id in own ? 1 : 0);
          const done = kinds.filter((k) => ofKind(data.records, k.id).length > 0).length + (own[id] ? 1 : 0);
          return (
            <li key={id}>
              <Link href={`/${id}`} data-testid={`overview-${id}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={HERO_ICONS[id]} /></svg>
                <span>
                  <b>{t(name)}</b>
                  <span className="overview-figure">{figure[id] ?? t("overviewNothing")}</span>
                  <small>{fill(t("overviewDone"), { done, total })}</small>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
