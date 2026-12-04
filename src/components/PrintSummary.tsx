"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { categories, farmer, DEMO_DEFAULTS, type BandId } from "@/data/scorecard";
import { categorySubtotal, tickedActivities, type Checked } from "@/lib/score";
import { bandLabelKey } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import { DEMO_OFFICER_PROFILE as officer } from "@/lib/auth";

type Props = { checked: Checked; total: number; max: number; band: BandId };

/**
 * One-page A4 summary for the browser's print window (ARCHITECTURE.md section 7).
 * It is only on the page while printing (between "beforeprint" and "afterprint"),
 * so screen readers and the screen never see a second copy of the score card.
 * It reads the same numbers as the score card from score.ts; nothing is stored or sent.
 */
export default function PrintSummary({ checked, total, max, band }: Props) {
  const { t, pick, lang } = useLanguage();
  const [printedAt, setPrintedAt] = useState<Date | null>(null);

  // Show the summary (and stamp the date) whenever printing starts, from the
  // button or Ctrl+P / Cmd+P. flushSync puts it on the page before the browser
  // lays out the printout. If a browser never fires these events, the print
  // stylesheet falls back to printing the score card as it is on screen.
  useEffect(() => {
    const start = () => flushSync(() => setPrintedAt(new Date()));
    const end = () => setPrintedAt(null);
    window.addEventListener("beforeprint", start);
    window.addEventListener("afterprint", end);
    return () => {
      window.removeEventListener("beforeprint", start);
      window.removeEventListener("afterprint", end);
    };
  }, []);

  if (!printedAt) return null;

  const date = printedAt.toLocaleDateString(lang === "ms" ? "ms-MY" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section className="print-summary" data-testid="print-summary">
      <h2>
        {t("appName")}: {t("printTitle")}
      </h2>
      <dl className="print-case">
        <div><dt>{t("farmer")}</dt><dd>{farmer.name} {t("fictional")}</dd></div>
        <div><dt>{t("farmerId")}</dt><dd>{farmer.farmerId}</dd></div>
        <div><dt>{t("plotId")}</dt><dd>{farmer.plotId}</dd></div>
        <div><dt>{t("plot")}</dt><dd>{t("plotBlock")} · {farmer.plotSize}</dd></div>
        <div><dt>{t("season")}</dt><dd>{farmer.season}</dd></div>
        <div><dt>{t("area")}</dt><dd>{farmer.area}</dd></div>
      </dl>

      <table className="print-table">
        <thead>
          <tr>
            <th scope="col">{t("printCategory")}</th>
            <th scope="col">{t("printTicked")}</th>
            <th scope="col" className="num">{t("printSubtotal")}</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((c) => {
            const ticked = tickedActivities(c, checked);
            return (
              <tr key={c.id} data-testid={`print-row-${c.id}`}>
                <th scope="row">{pick(c.name)}</th>
                <td>
                  {ticked.length === 0 ? (
                    <span className="print-none">{t("printNoneTicked")}</span>
                  ) : (
                    <ul>
                      {ticked.map((a) => (
                        <li key={a.id}>
                          {pick(a.label)} ({a.points})
                        </li>
                      ))}
                    </ul>
                  )}
                </td>
                <td className="num">
                  {categorySubtotal(c, checked)} / {c.weight}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>{t("printTotal")}</th>
            <td className="num" data-testid="print-total">{total} / {max}</td>
          </tr>
        </tfoot>
      </table>

      <p className="print-band">
        {t("bandLabel")}: <strong data-testid="print-band">{t(bandLabelKey[band])}</strong>
        <br />
        {t("bandNote")}
      </p>
      {DEMO_DEFAULTS && <p className="print-note">{t("demoNotice")}</p>}
      <p className="print-foot">
        {t("printedBy")} {officer.name} ({officer.staffId})
        {" "}{t("printedOn")} {date}. {t("printFoot")}
      </p>
    </section>
  );
}
