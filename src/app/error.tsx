"use client";

import { useEffect } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useLanguage();
  useEffect(() => {
    // Shows in the browser console and Vercel logs; the user sees plain words only.
    console.error("score card failed to render", error);
  }, [error]);

  return (
    <main className="page message-page">
      <h1>{t("errorTitle")}</h1>
      <p>{t("errorText")}</p>
      <button type="button" className="reset" onClick={() => retry()}>
        {t("tryAgain")}
      </button>
    </main>
  );
}
