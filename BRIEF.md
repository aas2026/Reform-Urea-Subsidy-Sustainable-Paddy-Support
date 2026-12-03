# Reform Urea Subsidy: Sustainable Paddy Support
## My Paddy Field MVP Brief

**Pilot location:** IADA Seberang Perak, Malaysia  
**Primary user:** Field officer reviewing a farmer’s activities for one planting season  
**Status:** Capstone MVP draft

## Purpose

Standard fertiliser allocations can overlook differences in soil conditions and nutrient needs between paddy plots. The capstone explores how soil-informed fertiliser support and incentives for sustainable practices could help protect farmer yield and income while improving fertiliser efficiency and environmental performance.

My Paddy Field demonstrates the slide’s **Test → Recycle → Reward** pathway. A field officer can mark the activities a farmer completed and explain how each activity contributes to a transparent score out of 100.

## Scope

Build one responsive web page for one fictional farmer, one sample plot at IADA Seberang Perak, and one planting season. Use sample data throughout. Checklist selections live in the browser for the current session and reset on reload. The deployment is a demonstration for capstone reviewers.

Future work includes accounts, shared records, evidence uploads, multi-plot reporting, and integration with government systems. Official eligibility decisions and subsidy payments sit outside the MVP.

## Functionality

1. **Show the sample case.** Display the sample farmer, plot ID, and season at the top of the page.
2. **Record completed activities.** Group labelled checkboxes under the five scorecard categories. Display the available points beside every activity. The officer checks each activity the farmer completed.
3. **Update the score immediately.** Display the points earned for each activity, each category subtotal, and the overall score out of 100. Unchecking an activity removes its points.
4. **Reset the demonstration.** Provide a button that clears every selection and returns the score to 0.

## Scoring

The category weights come from the capstone slide. The activity descriptions and individual point allocations below are proposed demo defaults. Confirm them with the pilot team before field use.

| Category | Maximum | Proposed activities and points |
|---|---:|---|
| Soil health | 25 | Complete a soil test (10). Record soil pH and nutrient results (15). |
| Fertiliser efficiency | 25 | Record the soil-based fertiliser recommendation (10). Follow the recommended application rate (15). |
| Straw recycling | 20 | Recycle paddy straw using an agreed method (15). Record the recycling method and quantity (5). |
| Farmer outcomes | 20 | Record harvest yield in t/ha (10). Record farm income for the season (10). |
| Environmental performance | 10 | Complete and record an agreed water-quality observation (5). Complete and record a field biodiversity observation (5). |
| **Total** | **100** | |

Each checked activity earns its full assigned points. Each unchecked activity earns zero. Add the earned points within each category to get its subtotal, then add the five subtotals to get the overall score. For example, checking both soil health activities earns 25/25 for soil health and 25/100 overall if every other activity is unchecked.

The score measures activity completion. Recording yield and income earns points for documenting those outcomes. Comparing their values against a baseline is a separate pilot evaluation task. The slide’s 78.8 is an illustrative score from its category-rating example. This MVP uses checklist points and displays the result as a demo score.

## TypeScript, GitHub and Vercel Setup

### 1. Create and run the app locally

Use Next.js with the App Router, TypeScript, and npm. Install a supported Node.js LTS release and Git.

```bash
npx create-next-app@latest my-paddy-field --ts --app --use-npm
cd my-paddy-field
npm run dev
```

Open `http://localhost:3000`. For an existing checkout, run `npm ci` before `npm run dev`. Verify the production build with `npm run build`.

Keep the scorecard on the home route and use a client component for the interactive checklist. Store category weights, activity IDs, labels, and points in a typed configuration. Use a pure TypeScript function to calculate scores from the selected activity IDs. Keep this brief at the repository root.

[Next.js installation guide](https://nextjs.org/docs/app/getting-started/installation)

### 2. Store the code on GitHub

Create a GitHub repository for `my-paddy-field` and push the app source, `BRIEF.md`, `package.json`, and the npm lockfile. Use `main` as the production branch. Keep the demo data fictional.

### 3. Deploy the demo on Vercel

Import the GitHub repository as a Vercel project and use the Next.js framework preset. If the app is at the repository root, keep the default root directory. Set `main` as the production branch. The MVP requires no environment variables. Deploy the app, open the generated URL, and run the acceptance checks below.

[Vercel Git deployment guide](https://vercel.com/docs/git)

## Acceptance Criteria

| Check | Expected result |
|---|---|
| Open the demo | One sample farmer, plot, and season are visible. All five categories appear and the score starts at 0/100. |
| Check only the soil test activity | The activity earns 10 points, soil health shows 10/25, and the overall score shows 10/100. |
| Check both soil health activities | Soil health shows 25/25 and the overall score shows 25/100 when all other activities are unchecked. |
| Uncheck an activity | Its points are removed from the category subtotal and overall score immediately. |
| Check every activity | Each category reaches its stated maximum and the overall score reaches 100/100. |
| Reset or reload | All selections clear and the score returns to 0/100. |
| Review on a phone-sized screen | Activity labels, checkboxes, and scores are readable and usable. |
| Review the deployed demo with a field officer | The officer can complete the checklist and explain where the score came from. |
