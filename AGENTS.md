# AGENTS.md

## Project overview

This repository is a nutrition tracking web app.

The app lets users scan or enter product codes from food products, view nutrition data, log consumed servings, and compare daily nutrition intake against a selected diet goal.

The main diet goal modes are:

- Maintenance
- Weight loss
- Weight gain
- Custom macro targets

Important terminology:

Most packaged food products use EAN/UPC barcodes rather than QR codes. Use the broader term "product code" in the architecture where possible. Barcode scanning is the first intended implementation. QR support may be added later.

## Tech stack

Use:

- Next.js with App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- React Server Components where appropriate
- Client components only when interactivity is needed

Do not add backend infrastructure until explicitly requested.

Initial versions should use mock data.

## Core app concepts

The main domain concepts are:

- User profile
- Diet goal
- Macro targets
- Product
- Product code
- Serving
- Food log entry
- Daily nutrition summary

Core nutrition values for the MVP:

- Calories
- Protein
- Carbohydrates
- Fat

Optional later values:

- Fiber
- Sugar
- Salt/sodium
- Saturated fat
- Micronutrients

## Recommended folder structure

Prefer this structure:

```text
app/
  layout.tsx
  page.tsx
  dashboard/
    page.tsx
  scan/
    page.tsx
  goals/
    page.tsx
  settings/
    page.tsx

components/
  ui/
  layout/
  nutrition/
  products/
  goals/

lib/
  types.ts
  mock-data.ts
  nutrition.ts
  utils.ts

docs/
```

## File responsibilities

### `lib/types.ts`

Put shared TypeScript domain types here.

Expected types include:

- `UserProfile`
- `DietGoalType`
- `MacroTargets`
- `NutritionFacts`
- `Product`
- `Serving`
- `FoodLogEntry`
- `DailyNutritionSummary`

### `lib/mock-data.ts`

Put all fake data here.

Expected mock data:

- mock user profile
- mock diet goals
- mock products
- mock food log entries

Do not scatter mock data across pages or components.

### `lib/nutrition.ts`

Put pure calculation helpers here.

Expected helpers:

- calculate nutrition for serving quantity
- calculate daily totals from log entries
- calculate progress against macro targets
- calculate remaining calories/macros

These functions should be pure and easy to test.

### `components/nutrition/`

Use for nutrition cards, macro progress bars, daily summary components, and food log summaries.

### `components/products/`

Use for product search, product code input, scan placeholder, product detail cards, and serving selectors.

### `components/goals/`

Use for diet goal selection and macro target display.

## Development commands

Use the commands defined in `package.json`.

Typical commands:

```text
npm install
npm run dev
npm run lint
npm run build
```

If tests are added:

```text
npm test
```

## Coding conventions

Use TypeScript everywhere.

Prefer explicit domain types over loose objects.

Keep components small.

Keep business logic out of page components.

Put reusable calculations in `lib/nutrition.ts`.

Put reusable UI in `components/`.

Avoid unnecessary dependencies.

Do not hardcode secrets.

Do not hardcode absolute paths.

Do not commit generated build outputs.

Do not commit `.env` files.

Do not introduce real authentication, database, payments, or external APIs unless explicitly requested.

## UI conventions

Mobile-first design.

Clean dashboard layout.

Use cards for summaries.

Use progress bars for macro/calorie tracking.

Use clear empty states.

Use accessible labels for forms.

Prefer simple, readable UI over complex animations.

## Product-code scanning conventions

The initial scanner page should be a placeholder.

Do not implement camera access until explicitly requested.

The scan page may include:

- product code input
- fake lookup button
- mock lookup result
- clear message saying camera scanning will be added later

Future scanner implementation may use browser camera APIs or a barcode scanning library, but do not add one without approval.

## Nutrition calculation assumptions

For the MVP:

Calories are measured in kcal.

Protein, carbohydrates, and fat are measured in grams.

Product nutrition should be represented per serving or per 100 g, but the type must make this explicit.

Serving quantity must affect total nutrition.

Macro progress should be calculated as:

```text
current amount / target amount
```

Clamp visual progress bars at 100% unless there is a specific over-target UI.

## Data persistence plan

Initial project:

Use mock data only.

Later project stages may add:

- local storage
- database
- authentication
- user accounts
- external product database
- food history
- meal grouping

Do not add persistence before it is requested.

## External API plan

Do not integrate external APIs in the initial skeleton.

Later, the app may integrate food/product databases such as Open Food Facts or a custom backend.

When adding an external API later:

- isolate API code in `lib/` or `server/`
- handle missing products
- handle incomplete nutrition fields
- validate API responses
- document required environment variables
- never expose private API keys to the client

## Testing expectations

When practical, add tests for pure logic first.

Priority test targets:

- nutrition total calculations
- serving quantity calculations
- progress percentage calculations
- goal target calculations

Avoid fragile UI tests early unless explicitly requested.

## Codex workflow

Work incrementally.

For each task:

- Explain the plan briefly.
- Modify only relevant files.
- Keep the diff focused.
- Run lint and build when possible.
- Fix errors.
- Summarize changed files.
- Mention any checks that were skipped.

Do not rewrite the whole app unless explicitly asked.

Do not introduce unrelated features.

## Done criteria

A task is complete only when:

- The requested feature is implemented.
- TypeScript passes.
- Lint passes.
- Build passes, unless blocked by an external environment issue.
- The UI still works on mobile and desktop.
- The changed files are summarized.
- Any limitations are clearly stated.

## Current MVP scope

The first MVP should include:

- Landing page
- Dashboard page
- Scan/product-code input page
- Mock product lookup
- Product detail card
- Add-to-log mock interaction
- Diet goals page
- Settings/profile placeholder
- Nutrition calculation helpers
- Mock data
- README
- Clean project structure

Out of scope for the first MVP:

- real user accounts
- real database
- real barcode scanner
- real QR scanner
- external nutrition API
- payments
- social features
- meal recommendations
- medical advice

One extra instruction I would add to your Codex prompt: **use "barcode/product code" internally, not only "QR code"**, because supermarket food packages are usually EAN/UPC barcodes.

## Scanner feature rules

- Camera access is allowed only on the scan page.
- Do not store camera frames or upload images.
- Only the decoded barcode string may be sent to the product API.
- Use barcode/product-code terminology internally.
- Prioritize EAN/UPC food barcodes before QR support.
- Do not add database persistence until explicitly requested.
- Scanner UI may be inspired by Swiss mobile scanner apps, but must not copy TWINT branding, logos, proprietary colors, or exact UI text.

## Database rules

- Use Prisma as the ORM.
- Use PostgreSQL as the database.
- Store database connection in `DATABASE_URL`.
- Never commit `.env` or secrets.
- Keep `.env.example` updated.
- Do not add authentication unless explicitly requested.
- Until authentication exists, use a clearly marked temporary development user.
- Do not duplicate daily/weekly nutrition totals as source-of-truth database rows.
- Compute daily and weekly totals from `FoodLogEntry`.
- Snapshot nutrition values in `FoodLogEntry` when a product is logged.
- Upsert products by barcode to avoid duplicates.
- Keep Prisma/database access out of client components.
- Keep pure nutrition calculations in `lib/nutrition.ts`.