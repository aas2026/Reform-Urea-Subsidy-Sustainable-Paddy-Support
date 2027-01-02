"use client";

import { useLanguage } from "@/i18n/LanguageProvider";

/** A table wider than a phone scrolls sideways; focusable so the keyboard can scroll it too. */
export default function TableScroll({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  return (
    <div className="table-scroll" tabIndex={0} role="group" aria-label={t("tableScroll")}>
      {children}
    </div>
  );
}
