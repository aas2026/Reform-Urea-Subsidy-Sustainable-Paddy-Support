"use client";

import Link from "next/link";
import { useLanguage } from "@/i18n/LanguageProvider";

/** Shown after a record is saved: the score card already counts it. */
export default function ScoreCardLink() {
  const { t } = useLanguage();
  return <Link href="/" className="score-link">{t("seeScoreCard")}</Link>;
}
