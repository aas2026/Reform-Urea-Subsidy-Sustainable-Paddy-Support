/**
 * Score card configuration.
 *
 * Category weights come from the capstone slide. Activity labels and points
 * are the proposed demo defaults from BRIEF.md (confirm with the pilot team
 * before field use). Rules:
 *   - Category weights must add up to 100.
 *   - The activity points inside each category must add up to that
 *     category's weight.
 * `npm test` checks both rules, so a typo will be caught.
 *
 * All farmer, plot and season details are fictional.
 */

export type Activity = {
  id: string;
  label: string;
  points: number;
};

export type Category = {
  id: string;
  name: string;
  weight: number;
  activities: Activity[];
};

export const DEMO_DEFAULTS = true; // set to false once the pilot team confirms the points

export const farmer = {
  name: "Encik Ahmad bin Ismail (fictional)",
  farmerId: "SP-DEMO-0001",
  plotId: "SP-PLOT-B12",
  plotBlock: "Block B (sample)",
  plotSize: "1.2 ha",
  season: "Musim Utama 2026/2027",
  area: "IADA Seberang Perak",
};

export const categories: Category[] = [
  {
    id: "soil-health",
    name: "Soil health",
    weight: 25,
    activities: [
      { id: "soil-test", label: "Complete a soil test", points: 10 },
      { id: "soil-results", label: "Record soil pH and nutrient results", points: 15 },
    ],
  },
  {
    id: "fertiliser",
    name: "Fertiliser efficiency",
    weight: 25,
    activities: [
      { id: "fert-recommendation", label: "Record the soil-based fertiliser recommendation", points: 10 },
      { id: "fert-rate", label: "Follow the recommended application rate", points: 15 },
    ],
  },
  {
    id: "straw",
    name: "Straw recycling",
    weight: 20,
    activities: [
      { id: "straw-recycle", label: "Recycle paddy straw using an agreed method", points: 15 },
      { id: "straw-record", label: "Record the recycling method and quantity", points: 5 },
    ],
  },
  {
    id: "outcomes",
    name: "Farmer outcomes",
    weight: 20,
    activities: [
      { id: "yield", label: "Record harvest yield in t/ha", points: 10 },
      { id: "income", label: "Record farm income for the season", points: 10 },
    ],
  },
  {
    id: "environment",
    name: "Environmental performance",
    weight: 10,
    activities: [
      { id: "water-quality", label: "Complete and record an agreed water-quality observation", points: 5 },
      { id: "biodiversity", label: "Complete and record a field biodiversity observation", points: 5 },
    ],
  },
];
