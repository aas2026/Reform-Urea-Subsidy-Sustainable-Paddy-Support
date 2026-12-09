"use client";

import Link from "next/link";
import { signOut } from "@/app/actions";
import { DEMO_OFFICER_PROFILE as officer } from "@/lib/auth";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitch from "./LanguageSwitch";
import { HERO_ICONS } from "./PageHero";

export type Section = "score" | "soil" | "photos" | "crop";

export default function AppBar({ current = "score" }: { current?: Section }) {
  const { t } = useLanguage();
  const links: { id: Section; href: string; label: string }[] = [
    { id: "score", href: "/", label: t("navScoreCard") },
    { id: "soil", href: "/soil", label: t("navSoil") },
    { id: "photos", href: "/photos", label: t("navPhotos") },
    { id: "crop", href: "/crop", label: t("navCrop") },
  ];
  return (
    <>
    <header className="appbar">
      <strong className="brand">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d={HERO_ICONS.score} />
        </svg>
        {t("appName")}
      </strong>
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
      <nav className="appnav" aria-label={t("mainNav")}>
        {links.map((l) => (
          <Link key={l.id} href={l.href} aria-current={l.id === current ? "page" : undefined}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d={HERO_ICONS[l.id]} />
            </svg>
            {l.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
