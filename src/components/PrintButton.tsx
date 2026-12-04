"use client";

import { useState } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";

/** Opens the browser's print window; "Save as PDF" comes from the browser. */
export default function PrintButton() {
  const { t } = useLanguage();
  const [unavailable, setUnavailable] = useState(false);

  function print() {
    // Some in-app browsers (for example inside chat apps) have no print window.
    if (typeof window.print !== "function") {
      setUnavailable(true);
      return;
    }
    window.print();
  }

  return (
    <div className="print-action">
      <button type="button" className="reset" onClick={print} aria-describedby="print-hint">
        {t("printButton")}
      </button>
      <p id="print-hint" className="print-hint">{t("printHint")}</p>
      {/* Always on the page, so screen readers announce the text when it appears. */}
      <p className="print-alert" role="alert" data-testid="print-alert">
        {unavailable ? t("printUnavailable") : ""}
      </p>
    </div>
  );
}
