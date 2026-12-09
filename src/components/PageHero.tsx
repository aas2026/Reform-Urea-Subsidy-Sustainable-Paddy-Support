import PaddyScene from "./PaddyScene";

/**
 * Short paddy field banner with the page title (ARCHITECTURE.md section 7.2),
 * used by the soil, photo and crop pages. The scene is decorative.
 */
export default function PageHero({
  title,
  intro,
  icon,
  children,
}: {
  title: string;
  intro: string;
  icon: "soil" | "photos" | "crop";
  children?: React.ReactNode;
}) {
  return (
    <header className="hero hero-compact">
      <PaddyScene growth={0.85} />
      <div className="hero-inner">
        <div className="hero-text">
          <span className="hero-badge" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" focusable="false">
              <path d={HERO_ICONS[icon]} />
            </svg>
          </span>
          <h1>{title}</h1>
          <p className="hero-sub">{intro}</p>
        </div>
        {children}
      </div>
    </header>
  );
}

export const HERO_ICONS = {
  score: "M12 21V9M12 13C9 12 6 9 6 5c4 1 6 4 6 8zm0 3c3-1 6-4 6-8-4 1-6 4-6 8z",
  soil: "M3 15h18M3 19h18M9 11V4h6v7M8 4h8",
  photos: "M4 7h3l2-3h6l2 3h3v12H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  crop: "M4 20V12M10 20V8M16 20v-5M22 20H2M4 9l6-4 6 5 5-4",
} as const;
