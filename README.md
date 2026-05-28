# EnGuete

EnGuete is a nutrition tracking web app prototype for logging packaged food by barcode/product code, adjusting serving quantities, and tracking daily calories and macros against a selected diet goal.

This MVP uses PostgreSQL with Prisma for profile, diet goal, product, and food log persistence. Auth.js/NextAuth credentials authentication keeps profiles, goals, and food logs scoped to each signed-in user. Open Food Facts lookup remains available for scanned or manually entered food barcodes. It does not include payments or recommendation infrastructure.

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Local shadcn/ui-style components
- Prisma ORM
- PostgreSQL
- Auth.js / NextAuth credentials authentication
- Open Food Facts barcode lookup
- Browser barcode scanning with ZXing
- Per-user authentication and pure calculation helpers

## Features In This Skeleton

- Landing page with dashboard CTA
- Dashboard with calories, protein, carbs, and fat progress
- History page with daily logs, weekly summaries, and simple trend cards
- Camera barcode scanner for EAN/UPC packaged-food codes
- Manual barcode fallback using Open Food Facts lookup
- Manual product creation/editing when product lookup is missing or incomplete
- Product detail card with serving quantity and stored add-to-log state
- Dashboard with daily totals and a basic 7-day nutrition summary from stored food logs
- Diet goals page for maintenance, weight loss, weight gain, and custom targets
- Settings/profile fields loaded from the database
- Per-user accounts for private profile, goal, food log, dashboard, and history data

## Database Setup

The app expects a PostgreSQL database URL in `DATABASE_URL`. Create `.env.local` locally from `.env.example`, but do not commit `.env.local` or real secrets.

Example local PostgreSQL with Docker:

```bash
docker run --name nutrition-postgres \
  -e POSTGRES_USER=nutrition \
  -e POSTGRES_PASSWORD=nutrition \
  -e POSTGRES_DB=nutrition_app \
  -p 5432:5432 \
  -d postgres:16
```

Use this local development connection string:

```bash
DATABASE_URL="postgresql://nutrition:nutrition@localhost:5432/nutrition_app?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="generate-a-long-random-secret"
```

Generate a local auth secret with PowerShell:

```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

Install dependencies, generate Prisma Client, run the migration, and seed development data:

```bash
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
```

Useful database commands:

```bash
npm run db:studio
npm run db:deploy
npm run db:reset
npm run db:reset-dev
```

Use `npm run db:migrate` only for local development migrations. Use `npm run db:deploy` to apply already-created Prisma migrations to staging or production.

`npm run db:reset-dev` is a development-only cleanup command for scanner and logging experiments. It clears local `FoodLogEntry` and `Product` rows, including products and logs inserted during earlier unsafe testing, but keeps users, profiles, and goals. The script refuses to run with `NODE_ENV=production`, against a non-local database host, or against a database name other than `nutrition_app`. Run `npm run db:seed` afterward if you want the seeded mock products and starter logs back.

Auth.js/NextAuth credentials authentication is used for local accounts. The landing page and auth pages are public; `/dashboard`, `/scan`, `/goals`, `/settings`, `/history`, and write APIs require a signed-in user. API routes read the user from the server-side session and never accept `userId` from the browser.

Daily and weekly nutrition totals are computed from `FoodLogEntry` rows; totals are not stored as source-of-truth summary rows. Each `FoodLogEntry` snapshots calories, protein, carbohydrates, and fat when the food is logged so historical logs do not change if product data is updated later.

Nutrition history uses the explicit app timezone `Europe/Berlin` for date boundaries, grouping, and display labels. Daily and weekly views are derived from stored `FoodLogEntry` rows rather than saved summary tables.

The old temporary development user is no longer used in normal app flows. A disabled-by-default `ENABLE_DEVELOPMENT_USER_FALLBACK` flag remains only as a development escape hatch; keep it off for real authentication testing.

## MVP Deployment

The intended MVP deployment is Vercel for the Next.js app and a managed PostgreSQL database for Prisma. Open Food Facts lookup does not require API keys. Browser camera access works on the deployed HTTPS URL, so a local tunnel is not needed for production phone testing.

### Required Environment Variables

Set these in Vercel Project Settings before deploying:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
NEXTAUTH_URL="https://your-vercel-domain.example"
NEXTAUTH_SECRET="generate-a-long-random-secret"
ENABLE_DEVELOPMENT_USER_FALLBACK=false
ENABLE_PUBLIC_DEV_WRITES=false
```

`DATABASE_URL` must point to the managed production database. For Vercel/serverless deployments, prefer the database provider's pooled connection string for runtime queries when the provider offers one. Some providers also give a separate direct connection string for migrations. This app does not currently require `DIRECT_URL`; if your provider requires separate pooled and direct URLs, add Prisma `directUrl = env("DIRECT_URL")` intentionally and set `DIRECT_URL` only in the environments that run migrations.

`NEXTAUTH_URL` must exactly match the deployed HTTPS origin so Auth.js callback URLs and cookies work correctly. `NEXTAUTH_SECRET` must be a long private value and must not be committed.

Do not set `DATABASE_URL_TEST` in production. It is only for local integration tests.

The credentials auth endpoints have a small in-memory IP rate limiter for MVP abuse reduction. This is not enough for serious public/serverless production because Vercel can run multiple isolated instances and counters reset. For a public launch, add provider-level rate limiting/WAF rules or a shared store such as Upstash Redis.

### Vercel Settings

- Framework preset: Next.js
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: use the Vercel default for Next.js

The production build script runs `prisma generate` before `next build` so Prisma Client is available in Vercel builds. API routes that use Prisma/Auth.js are explicitly configured for the Node.js runtime; do not move Prisma code into Edge runtime routes.

### Production Migrations

Create migrations locally with the development database:

```bash
npm run db:migrate
```

Review and commit the generated files under `prisma/migrations/`.

Apply committed migrations to the production database with:

```bash
npm run db:deploy
```

Run `db:deploy` from an environment where `DATABASE_URL` points at the intended production database, such as a secure one-off Vercel job, a CI deployment step, or a local shell with the managed database URL temporarily exported. Do not use `prisma migrate dev`, `npm run db:reset`, or `npm run db:reset-dev` against production.

Recommended first deployment flow:

```bash
npm install
npm run lint
npm test
npm run build
npm run db:deploy
```

On Vercel, use `npm run build` as the build command. The script runs `prisma generate` before `next build`.

### Deployment Safety Checklist

- `ENABLE_DEVELOPMENT_USER_FALLBACK` is unset or `false`.
- `ENABLE_PUBLIC_DEV_WRITES` is unset or `false`.
- Protected pages `/dashboard`, `/scan`, `/goals`, `/settings`, and `/history` redirect unauthenticated users to sign in.
- Write APIs read the authenticated user from the server-side session and do not accept `userId` from the browser.
- Open Food Facts products are shared by barcode. Manual product creation and corrections are saved as user-specific overrides so one user does not silently change nutrition data used by another user.
- Food logging sends only barcode and serving quantity from the browser. The server reloads product data and snapshots nutrition before writing `FoodLogEntry`.
- Product lookup from the scan page goes through this app's `/api/products` route. The phone browser sends the barcode to your app; the app server contacts Open Food Facts.
- Camera frames stay in the browser and are not uploaded.
- Scanner testing happens on HTTPS. Vercel deployments are HTTPS by default, which satisfies browser camera requirements on mobile.
- Security headers include `Permissions-Policy: camera=(self)`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `X-Frame-Options: DENY`.

### Phone Test Checklist

After deploying and running migrations:

- Open the deployed HTTPS URL on your phone.
- Register a new account or sign in.
- Go to `/scan`.
- Allow camera access.
- Scan a flat, well-lit EAN or UPC food barcode.
- Confirm product lookup works.
- Test a fake barcode such as `0000000000000` and create a manual product.
- Edit a product's nutrition if lookup data is incomplete.
- Log the product.
- Confirm `/dashboard` updates.
- Edit and delete a log entry.
- Confirm `/history` updates.
- Save profile changes in `/settings`.
- Save goal changes in `/goals`.
- Sign out and confirm `/dashboard`, `/scan`, `/goals`, `/settings`, and `/history` require sign-in.

### Deployment Troubleshooting

- If build fails with Prisma Client errors, confirm `DATABASE_URL` is set in Vercel and rerun the deployment. The build command runs `prisma generate`.
- If sign-in loops or callbacks fail, confirm `NEXTAUTH_URL` is the exact deployed HTTPS URL and `NEXTAUTH_SECRET` is set.
- If database queries fail after deploy, run `npm run db:deploy` against the production database and confirm the managed PostgreSQL service allows connections from Vercel.
- If mobile scanning cannot open the camera, confirm you are using the HTTPS Vercel URL rather than an HTTP LAN URL.

### Known MVP Limitations

- Credentials auth is intentionally simple. Add email verification, password reset, and a shared production rate limiter before a broader public launch.
- Manual product corrections are private user overrides, not moderated public corrections.
- Open Food Facts lookup is best-effort and can return missing or incomplete nutrition.
- The app uses one explicit timezone, `Europe/Berlin`, for history grouping.

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## Testing The Scanner On A Phone

Test barcode scanning on a real phone when possible. Laptop webcams often struggle to focus on small packaged-food barcodes, while a phone rear camera is closer to the target hardware.

Camera APIs such as `getUserMedia` require a secure context, such as HTTPS or `localhost`. Note that `localhost` on your development computer is not the phone's `localhost`, so the recommended phone workflow is an HTTPS tunnel.

### Recommended HTTPS tunnel workflow

Start the app on your computer:

```bash
npm run dev
```

In another terminal, expose the local app through Cloudflare Tunnel:

```powershell
winget install --id Cloudflare.cloudflared
```

```bash
cloudflared tunnel --url http://localhost:3000
```

You can also use:

```bash
npm run tunnel
```

Open the generated `https://...trycloudflare.com` URL on your phone, go to `/scan`, and allow camera permission when prompted. Cloudflare Tunnel does not require a paid account for this local testing flow.

Do not share the generated tunnel URL casually. Private routes require sign-in, but anyone with a valid account for your local app can use the tunnel to mutate their account data and shared product records.

If `npx cloudflared ...` exits without printing a tunnel URL, it likely installed the unrelated npm package instead of running Cloudflare's tunnel daemon. Install the official `cloudflared` binary with `winget`, then use `cloudflared tunnel --url http://localhost:3000` or `npm run tunnel`.

For scanner checks:

- Use a real phone on the HTTPS tunnel.
- Start with a flat packaged-food EAN or UPC barcode.
- Use good lighting and hold the barcode still.
- Let the barcode fill most of the scan frame.
- Test manual barcode input with a known food barcode.
- Test a fake barcode such as `0000000000000` for the no-product-found state.
- Test camera permission denied behavior and confirm manual entry still works.

### Same-Wi-Fi LAN fallback

For UI testing from a phone on the same Wi-Fi network, start the app bound to all network interfaces:

```bash
npm run dev:host
```

Or run the Next.js command directly:

```bash
npm run dev -- --hostname 0.0.0.0
```

On Windows, find your computer's local IPv4 address:

```powershell
ipconfig
```

Look for the `IPv4 Address` under your active Wi-Fi adapter, then open `http://LOCAL_IP:3000` on the phone, for example `http://192.168.1.23:3000`.

This LAN HTTP URL may load the UI, but camera access can fail on mobile browsers because it is not HTTPS. Use the HTTPS tunnel for real barcode scanning.

If the phone cannot connect on Windows, check that both devices are on the same Wi-Fi network and allow Node.js or port `3000` through Windows Defender Firewall for private networks.

## Verification

```bash
npm run lint
npm test
npm run test:integration
npm run build
```

## Running Integration Tests

Integration tests use a separate PostgreSQL database through `DATABASE_URL_TEST`. Do not point `DATABASE_URL_TEST` at your development or production database. The test helpers refuse non-local hosts and database names that do not end with `_test`.

Start a disposable local test database:

```bash
docker run --name nutrition-postgres-test \
  -e POSTGRES_USER=nutrition \
  -e POSTGRES_PASSWORD=nutrition \
  -e POSTGRES_DB=nutrition_app_test \
  -p 5433:5432 \
  -d postgres:16
```

docker run --name nutrition-postgres-test `
  -e POSTGRES_USER=nutrition `
  -e POSTGRES_PASSWORD=nutrition `
  -e POSTGRES_DB=nutrition_app_test `
  -p 5433:5432 `
  -d postgres:16

Add this to your local `.env.local`:

```bash
DATABASE_URL_TEST="postgresql://nutrition:nutrition@localhost:5433/nutrition_app_test?schema=public"
```

Prepare the test database schema and run the integration suite:

```bash
npm run test:db:setup
npm run test:integration
```

To clear the test database manually:

```bash
npm run test:db:reset
```

The integration tests cover Prisma repositories and direct Next.js route-handler calls for profiles, goals, products, food logs, ownership checks, nutrition snapshots, date grouping, and mocked Open Food Facts lookup. They do not call the real Open Food Facts API and they do not test camera scanning.

## Project Structure

```text
app/
  dashboard/
  goals/
  history/
  scan/
  settings/
components/
  goals/
  layout/
  nutrition/
  products/
  ui/
lib/
  current-user.ts
  db.ts
  mock-data.ts
  nutrition.ts
  repositories/
  types.ts
  utils.ts
prisma/
  migrations/
  schema.prisma
  seed.mjs
```

## Product-Code Direction

The app uses the broader term "product code" internally. Barcode formats such as EAN and UPC are the first intended implementation, while QR support can be added later without renaming the core architecture.

## Camera And API Notes

Camera access is requested only on `/scan`. Browser camera APIs require a secure context, so use `localhost` during development or HTTPS on a real device. Camera frames stay in the browser; only the decoded barcode string is sent for product lookup and logging. When Open Food Facts has no product or incomplete nutrition, use the manual product form to save product details before logging. Food logging still sends only the barcode and serving quantity; the server reloads product data by barcode before creating nutrition snapshots.

Manual scanner checks:

- Test on `localhost` or HTTPS.
- Test on a real mobile phone when possible so the rear camera is available.
- Use a flat, well-lit packaged-food EAN/UPC barcode.
- Test manual barcode input with a known food barcode.
- Test camera permission denial and the manual fallback.
- Test a fake barcode such as `0000000000000` for the product-not-found state.

## Testing Notes

Pure nutrition calculation tests cover serving snapshots, totals from food log entries, weekly grouping, and progress against macro targets. Integration tests require the dedicated local PostgreSQL test database described above.
