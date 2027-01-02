"use client";

import type { Tab } from "@/data/records";
import type { SeasonData } from "@/lib/indicators";
import type { Key } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import PageHero from "./PageHero";
import RecordForms from "./RecordForms";
import { FertiliserInsight, FieldInsight, IncomeInsight, StrawInsight, WaterInsight } from "./Insights";

const tabs = {
  field: { title: "fieldTitle", intro: "fieldIntro", Insight: FieldInsight },
  fertiliser: { title: "fertTitle", intro: "fertIntro", Insight: FertiliserInsight },
  water: { title: "waterTitle", intro: "waterIntro", Insight: WaterInsight },
  straw: { title: "strawTitle", intro: "strawIntro", Insight: StrawInsight },
  income: { title: "incomeTitle", intro: "incomeIntro", Insight: IncomeInsight },
} as const satisfies Partial<Record<Tab, { title: Key; intro: Key; Insight: unknown }>>;

export default function RecordTab({
  tab,
  data,
  persistent,
}: {
  tab: keyof typeof tabs;
  data: SeasonData | null;
  persistent: boolean;
}) {
  const { t } = useLanguage();
  const { title, intro, Insight } = tabs[tab];
  return (
    <main className="page crop">
      <PageHero title={t(title)} intro={t(intro)} icon={tab} />
      {!persistent && <p className="notice" role="note">{t("cropMemoryNotice")}</p>}
      {data && <Insight data={data} />}
      <RecordForms tab={tab} records={data?.records ?? null} />
      <footer className="footer"><p>{t("cropFoot")}</p></footer>
    </main>
  );
}
