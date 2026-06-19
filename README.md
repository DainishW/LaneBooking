# Community Pool — Lane Booking

Book swimming lanes at a community pool. Full-stack app on **React Router 7
(framework mode)** with **Auth.js** (GitHub OAuth), **Prisma**, and **Neon**
(serverless PostgreSQL).

- **8 lanes**, operating **6 AM–8 PM**
- Every booking is exactly **one hour** long (14 slots per lane per day)
- **Date selector** to view/book any day
- **Sign in with GitHub** to book; you can only cancel your own bookings
- Bookings are persisted in **Neon Postgres** via Prisma

## Architecture

| Concern        | Tech                                            |
| -------------- | ----------------------------------------------- |
| Framework      | React Router 7 (framework mode, SSR) + Vite     |
| Auth           | Auth.js (`@auth/core`) + `@auth/prisma-adapter` |
| Provider       | GitHub OAuth                                     |
| ORM            | Prisma                                           |
| Database       | Neon (serverless PostgreSQL)                     |

Server `loader`/`action`s in [app/routes/home.tsx](app/routes/home.tsx) read
and write bookings; all `/auth/*` requests are handled by Auth.js in
[app/routes/auth.$.tsx](app/routes/auth.$.tsx).

## Setup

### 1. Install

```bash
npm install
```

### 2. Create a Neon database

1. Sign up at https://neon.tech and create a project.
2. Copy the **pooled** connection string (host contains `-pooler`).
3. Put it in `.env` as `DATABASE_URL`.

### 3. Create a GitHub OAuth app

At https://github.com/settings/developers → **New OAuth App**:

- **Homepage URL:** `http://localhost:5173`
- **Authorization callback URL:** `http://localhost:5173/auth/callback/github`

Copy the **Client ID** and a generated **Client secret** into `.env` as
`AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET`.

### 4. Configure secrets

Copy `.env.example` to `.env` and fill in the values. Generate an auth secret:

```bash
npx auth secret      # or: openssl rand -base64 32
```

### 5. Create the database tables

```bash
npm run db:push      # pushes the Prisma schema to Neon
```

## Run

```bash
npm run dev          # http://localhost:5173
```

## Scripts

```bash
npm run dev          # dev server (HMR)
npm run build        # production build
npm run start        # serve the production build
npm run typecheck    # react-router typegen + tsc
npm run db:push      # sync Prisma schema to the database
npm run db:studio    # browse data in Prisma Studio
```

## Deploying to Vercel

This app is configured for Vercel via the `@vercel/react-router` preset
(see [react-router.config.ts](react-router.config.ts)) and ships the
`rhel-openssl-3.0.x` Prisma engine for Vercel's serverless runtime.

### 1. Environment variables (Vercel → Project → Settings → Environment Variables)

| Name                 | Value                                                                 |
| -------------------- | --------------------------------------------------------------------- |
| `DATABASE_URL`       | Neon **pooled** connection string, with `&pgbouncer=true` appended    |
| `AUTH_SECRET`        | `openssl rand -base64 32` (or `npx auth secret`)                      |
| `AUTH_GITHUB_ID`     | GitHub OAuth client id (see below)                                    |
| `AUTH_GITHUB_SECRET` | GitHub OAuth client secret                                            |

> Append `&pgbouncer=true` to `DATABASE_URL` in production — Neon's pooler runs
> PgBouncer in transaction mode, and Prisma needs prepared statements disabled.

### 2. GitHub OAuth callback for production

Add a second callback URL to your GitHub OAuth app (or create a dedicated
production app):

```
https://<your-app>.vercel.app/auth/callback/github
```

`trustHost: true` is already set, so no `AUTH_URL` is required.

### 3. Create the tables on Neon

Run once against your Neon database (from your machine):

```bash
npm run db:push
```

### 4. Deploy

- **Dashboard:** push this repo to GitHub, then "Add New Project" in Vercel and
  import it. Vercel auto-detects React Router; keep the default build command
  (`react-router build`).
- **CLI:** `npm i -g vercel`, then `vercel` (preview) / `vercel --prod`.

`prisma generate` runs automatically on install via the `postinstall` script,
so the client is generated during Vercel's build.

## Data model

See [prisma/schema.prisma](prisma/schema.prisma). Auth.js owns `User`,
`Account`, `Session`, and `VerificationToken`. The app adds:

```prisma
model Booking {
  id     String @id @default(cuid())
  date   String // YYYY-MM-DD
  hour   Int    // 6..19 (one-hour slots)
  lane   Int    // 1..8
  name   String
  userId String
  @@unique([date, hour, lane]) // a slot can be booked only once
}
```
