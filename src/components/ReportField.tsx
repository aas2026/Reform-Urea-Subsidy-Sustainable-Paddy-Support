"use client";

import { MAX_REPORT_BYTES, MAX_REPORT_MB, REPORT_RESIZE_PX, REPORT_TYPES } from "@/data/report";
import { fill } from "@/i18n/dictionary";
import { useLanguage } from "@/i18n/LanguageProvider";
import { resizeImage } from "./resizeImage";

/** Optional report upload on the soil and crop forms. Photos are shrunk in the browser first. */
export default function ReportField({ id, invalid }: { id: string; invalid: boolean }) {
  const { t } = useLanguage();

  async function onChange(input: HTMLInputElement) {
    input.setCustomValidity("");
    const file = input.files?.[0];
    if (!file) return;
    const small = await resizeImage(file, REPORT_RESIZE_PX);
    if (input.files?.[0] !== file) return; // another file was chosen meanwhile
    if (small !== file) {
      const dt = new DataTransfer();
      dt.items.add(small);
      input.files = dt.files;
    }
    // Stops a file the server would refuse before it is sent.
    if (small.size > MAX_REPORT_BYTES || !(REPORT_TYPES as readonly string[]).includes(small.type)) {
      input.setCustomValidity(fill(t("reportInvalid"), { max: MAX_REPORT_MB }));
      input.reportValidity();
    }
  }

  return (
    <div className="field photo-files">
      <label htmlFor={id}><span>{t("reportLabel")}</span></label>
      <input
        id={id}
        name="report"
        type="file"
        accept={REPORT_TYPES.join(",")}
        aria-invalid={invalid || undefined}
        aria-describedby={`${id}-hint`}
        onChange={(e) => void onChange(e.currentTarget)}
      />
      <small id={`${id}-hint`} className="field-hint">{fill(t("reportHint"), { max: MAX_REPORT_MB })}</small>
    </div>
  );
}
