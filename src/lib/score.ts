import type { Category } from "@/data/scorecard";

export type Checked = ReadonlySet<string>;

export function categorySubtotal(category: Category, checked: Checked): number {
  return category.activities.reduce(
    (sum, a) => (checked.has(a.id) ? sum + a.points : sum),
    0,
  );
}

export function totalScore(categories: Category[], checked: Checked): number {
  return categories.reduce((sum, c) => sum + categorySubtotal(c, checked), 0);
}

export function maxScore(categories: Category[]): number {
  return categories.reduce((sum, c) => sum + c.weight, 0);
}

/** Returns a list of problems with the configuration (empty when valid). */
export function validateConfig(categories: Category[]): string[] {
  const problems: string[] = [];
  const total = maxScore(categories);
  if (total !== 100) problems.push(`Category weights add up to ${total}, not 100.`);
  const ids = new Set<string>();
  for (const c of categories) {
    const sum = c.activities.reduce((s, a) => s + a.points, 0);
    if (sum !== c.weight) {
      problems.push(`"${c.name.en}" activities add up to ${sum}, but its weight is ${c.weight}.`);
    }
    for (const a of c.activities) {
      if (ids.has(a.id)) problems.push(`Duplicate activity id "${a.id}".`);
      ids.add(a.id);
    }
  }
  return problems;
}
