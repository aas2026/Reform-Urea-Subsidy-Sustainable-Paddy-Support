"use client";

import { signOut } from "@/app/actions";
import { DEMO_OFFICER_PROFILE as officer } from "@/lib/auth";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitch from "./LanguageSwitch";

export default function AppBar() {
  const { t } = useLanguage();
  return (
    <header className="appbar">
      <strong>{t("appName")}</strong>
      <div className="appbar-right">
        <span>
          {t("signedInAs")}{" "}
          <b>
            {officer.name} ({officer.staffId})
          </b>
        </span>
        <LanguageSwitch tone="dark" />
        <form action={signOut}>
          <button type="submit" className="appbar-button">
            {t("signOut")}
          </button>
        </form>
      </div>
    </header>
  );
}
