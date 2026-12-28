"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { signOut } from "@/app/actions";
import { DEMO_OFFICER_PROFILE as officer } from "@/lib/auth";
import type { Tab } from "@/data/records";
import { useLanguage } from "@/i18n/LanguageProvider";
import LanguageSwitch from "./LanguageSwitch";
import { HERO_ICONS } from "./PageHero";

export type Section = "score" | Tab;

export default function AppBar({ current = "score" }: { current?: Section }) {
  const { t } = useLanguage();
  const links: { id: Section; href: string; label: string }[] = [
    { id: "score", href: "/", label: t("navScoreCard") },
    { id: "field", href: "/field", label: t("navField") },
    { id: "soil", href: "/soil", label: t("navSoil") },
    { id: "fertiliser", href: "/fertiliser", label: t("navFertiliser") },
    { id: "water", href: "/water", label: t("navWater") },
    { id: "photos", href: "/photos", label: t("navPhotos") },
    { id: "crop", href: "/crop", label: t("navCrop") },
    { id: "straw", href: "/straw", label: t("navStraw") },
    { id: "income", href: "/income", label: t("navIncome") },
  ];
  // On a phone the strip is wider than the screen: slide it so the current tab shows.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const strip = nav.current;
    const tab = strip?.querySelector<HTMLElement>("[aria-current=page]");
    if (strip && tab) strip.scrollLeft = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2;
  }, [current]);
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
      <nav ref={nav} className="appnav" aria-label={t("mainNav")}>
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
