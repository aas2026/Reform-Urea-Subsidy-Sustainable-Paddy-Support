/**
 * Score card configuration.
 *
 * ⚠️ PLACEHOLDER VALUES ⚠️
 * The five category weights and the activity points below are placeholders.
 * Replace them with the weights from the capstone slide and the draft
 * activity points from BRIEF.md. Rules:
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
  weight: number; // PLACEHOLDER: use the slide's weight
  activities: Activity[];
};

export const PLACEHOLDER_VALUES = true; // set to false once real values are in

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
    id: "nutrient",
    name: "Precision nutrient management",
    weight: 30, // PLACEHOLDER
    activities: [
      { id: "soil-test", label: "Soil test done before planting", points: 10 },
      { id: "lcc-urea", label: "Urea applied by leaf colour chart (LCC) reading", points: 10 },
      { id: "split-urea", label: "Urea split into at least 3 applications", points: 10 },
    ],
  },
  {
    id: "water",
    name: "Water management",
    weight: 20, // PLACEHOLDER
    activities: [
      { id: "land-levelling", label: "Plot levelled before planting", points: 10 },
      { id: "awd", label: "Alternate wetting and drying (AWD) practised", points: 10 },
    ],
  },
  {
    id: "soil-health",
    name: "Soil health and organic inputs",
    weight: 20, // PLACEHOLDER
    activities: [
      { id: "straw", label: "Rice straw incorporated, not burned", points: 10 },
      { id: "organic", label: "Organic or bio-fertiliser applied", points: 10 },
    ],
  },
  {
    id: "ipm",
    name: "Integrated pest management",
    weight: 15, // PLACEHOLDER
    activities: [
      { id: "scouting", label: "Weekly field scouting recorded", points: 8 },
      { id: "threshold-spray", label: "Pesticide used only above action threshold", points: 7 },
    ],
  },
  {
    id: "records",
    name: "Records and training",
    weight: 15, // PLACEHOLDER
    activities: [
      { id: "input-log", label: "Fertiliser and input log kept", points: 8 },
      { id: "training", label: "Attended IADA sustainable paddy training", points: 7 },
    ],
  },
];
