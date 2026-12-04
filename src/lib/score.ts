import { ratingBands, type Activity, type BandId, type Category, type RatingBand } from "@/data/scorecard";

export type Checked = ReadonlySet<string>;

export function categorySubtotal(category: Category, checked: Checked): number {
  return category.activities.reduce(
    (sum, a) => (checked.has(a.id) ? sum + a.points : sum),
    0,
  );
}

/** The activities in a category that are ticked, in config order (for the print summary). */
export function tickedActivities(category: Category, checked: Checked): Activity[] {
  return category.activities.filter((a) => checked.has(a.id));
}

export function totalScore(categories: Category[], checked: Checked): number {
  return categories.reduce((sum, c) => sum + categorySubtotal(c, checked), 0);
}

export function maxScore(categories: Category[]): number {
  return categories.reduce((sum, c) => sum + c.weight, 0);
}

/**
 * The practice band for a total score. `bands` must be ordered highest
 * `min` first and the last band must start at 0. Totals below 0 fall in
 * the lowest band, and so does NaN (no band's `min` is reached).
 */
export function ratingBand(total: number, bands: RatingBand[] = ratingBands): BandId {
  const band = bands.find((b) => total >= b.min) ?? bands[bands.length - 1];
  return band.id;
}

export type BandRange = { id: BandId; min: number; max: number };

/**
 * The inclusive score range of each band, highest first, for showing the
 * band table to reviewers. Each band runs from its `min` to one below the
 * next band's `min`; the top band runs to `top` (the maximum score).
 */
export function bandRanges(top: number, bands: RatingBand[] = ratingBands): BandRange[] {
  return bands.map((b, i) => ({ id: b.id, min: b.min, max: i === 0 ? top : bands[i - 1].min - 1 }));
}

/** Returns a list of problems with the configuration (empty when valid). */
export function validateConfig(
  categories: Category[],
  bands: RatingBand[] = ratingBands,
): string[] {
  const problems: string[] = [];
  const total = maxScore(categories);
  if (total !== 100) problems.push(`Category weights add up to ${total}, not 100.`);
  const mins = bands.map((b) => b.min);
  if (mins.some((m, i) => i > 0 && m >= mins[i - 1])) {
    problems.push("Rating bands must be listed highest first with no repeated thresholds.");
  }
  if (mins[mins.length - 1] !== 0) problems.push("The lowest rating band must start at 0.");
  const ids = new Set<string>();
  for (const c of categories) {
    const sum = c.activities.reduce((s, a) => s + a.points, 0);
    if (sum !== c.weight) {
      problems.push(`"${c.name.en}" activities add up to ${sum}, but its weight is ${c.weight}.`);
    }
    if (c.guidance && (!c.guidance.en.trim() || !c.guidance.ms.trim())) {
      problems.push(`"${c.name.en}" guidance needs both English and Bahasa Melayu text.`);
    }
    for (const a of c.activities) {
      if (ids.has(a.id)) problems.push(`Duplicate activity id "${a.id}".`);
      ids.add(a.id);
    }
  }
  return problems;
}
