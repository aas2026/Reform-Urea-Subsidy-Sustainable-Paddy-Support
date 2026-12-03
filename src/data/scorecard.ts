/**
 * Score card configuration.
 *
 * Category weights come from the capstone slide (My Paddy Field scorecard).
 * Activity points are DRAFT demo values based on the Sustainable Paddy
 * Project guide; swap in the BRIEF.md values when final. Rules:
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

export const DRAFT_ACTIVITY_POINTS = true; // set to false once points are final

export const farmer = {
  name: "Encik Ahmad bin Ismail (fictional)",
  farmerId: "SP-DEMO-0001",
  plotId: "Plot B-12, Blok Gunung Semanggol (sample)",
  plotSize: "1.2 ha",
  season: "Musim Utama 2026/2027",
  area: "IADA Seberang Perak",
};

export const categories: Category[] = [
  {
    id: "soil-health",
    name: "Soil health",
    weight: 25, // from capstone slide
    activities: [
      { id: "baseline-soil-test", label: "Baseline soil test done (pH, organic carbon, N, P, K)", points: 10 },
      { id: "organic-inputs", label: "Organic inputs applied with NPK", points: 8 },
      { id: "soil-ph-monitored", label: "Soil pH monitored during the season", points: 7 },
    ],
  },
  {
    id: "fertiliser",
    name: "Fertiliser efficiency",
    weight: 25, // from capstone slide
    activities: [
      { id: "soil-based-rate", label: "Fertiliser applied at soil-test-based rate", points: 10 },
      { id: "no-urea-trial", label: "Trial without added urea carried out", points: 8 },
      { id: "nitrogen-recorded", label: "Nitrogen applied recorded", points: 7 },
    ],
  },
  {
    id: "straw",
    name: "Straw recycling",
    weight: 20, // from capstone slide
    activities: [
      { id: "straw-recycled", label: "Rice straw recycled after harvest, no open burning", points: 10 },
      { id: "microbial", label: "Microbial decomposition applied to straw", points: 10 },
    ],
  },
  {
    id: "outcomes",
    name: "Farmer outcomes",
    weight: 20, // from capstone slide
    activities: [
      { id: "yield", label: "Paddy yield recorded at harvest", points: 7 },
      { id: "income", label: "Net farm income recorded", points: 7 },
      { id: "compare", label: "Baseline and harvest results compared", points: 6 },
    ],
  },
  {
    id: "environment",
    name: "Environmental performance",
    weight: 10, // from capstone slide
    activities: [
      { id: "awd", label: "Alternate wetting and drying (AWD) practised", points: 5 },
      { id: "water-use", label: "Water use monitored", points: 5 },
    ],
  },
];
