/** Decorative line icon for each score card category (original SVG). */
const PATHS: Record<string, string> = {
  "soil-health": "M3 15h18M3 19h18M8 11c0-3 2-6 4-7 2 1 4 4 4 7",
  fertiliser: "M7 3h10l-1 5H8zM8 8l-2 13h12L16 8M10 13h4",
  straw: "M12 21V6M12 6 8 3M12 6l4-3M12 11 7 8M12 11l5-3M12 16l-5-3M12 16l5-3",
  outcomes: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  environment: "M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z",
};

export default function CategoryIcon({ id }: { id: string }) {
  return (
    <span className="cat-icon" aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 24 24" focusable="false">
        <path d={PATHS[id] ?? "M12 22V8"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
