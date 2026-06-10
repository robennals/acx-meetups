# ACX Meetups

A fast, map-based browser for [Astral Codex Ten "Meetups Everywhere"](https://www.astralcodexten.com/p/meetups-everywhere-spring-2026-times)
listings. Built as a preview using the Spring 2026 data — a template for future
seasons.

## Features

- **Interactive world map** of all 194 meetups (MapLibre + OpenFreeMap vector
  tiles), with marker clustering and smooth pan/zoom.
- **Cascading filter** by region → country → US state.
- **"Near me" search** — type an address, city, or postcode and the list
  re-sorts nearest-first with distances.
- **Sign in** with Google or a magic-link email.
- **Bookmark** meetups (works logged-out via `localStorage`, syncs when you sign
  in).
- **Register your interest** — drop a pin so an organizer can see there's demand
  in your area, even where no meetup exists. Choose to share contact details or
  stay anonymous.
- **Loads instantly.** All meetup data is static and embedded at build time, so
  the map renders straight from the CDN with **no database round-trip**. The
  database is touched only for login, saving a bookmark, or posting a pin.

## How it stays fast

| Data | Source | When it loads |
|------|--------|---------------|
| Meetups (map, list, filters, search) | static `data/meetups.json`, embedded at build | first paint, from CDN |
| Interest pins (public) | `/api/interest`, tag-cached (ISR), revalidated on write | after paint, cache hit = no DB |
| Bookmarks | `localStorage` + `/api/bookmarks` | after paint; instant locally |

`plus.codes` coordinates from the source post are decoded **offline** (no
geocoding API). Address search uses OSM Nominatim only when a user types a query.

## Tech stack

Next.js 15 (App Router) · TypeScript · Tailwind · MapLibre GL · Turso (libSQL) +
Drizzle · next-auth v5 (Google + Postmark) · Vitest. Deploys on Vercel.

## Local development

```bash
npm install
cp .env.example .env.local        # optional — app runs without it
npm run dev
```

Without any env, the full browsing experience works; auth/bookmark-sync/interest
features are hidden. To enable them locally with a file database:

```bash
echo 'TURSO_DATABASE_URL=file:local.db' >> .env.local
echo 'TURSO_AUTH_TOKEN=local'           >> .env.local
echo "AUTH_SECRET=$(npx auth secret --raw 2>/dev/null || echo dev-secret)" >> .env.local
TURSO_DATABASE_URL=file:local.db npx drizzle-kit push   # create tables
npm run dev
```

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Vitest (decode, distance, parser, data guard, bookmarks) |
| `npm run scrape` | Re-scrape the ACX post → `data/meetups.json` + `data/regions.json` |
| `npm run db:generate` / `db:push` | Drizzle migrations |

## Deploying to Vercel

1. Create a [Turso](https://turso.tech) database; set `TURSO_DATABASE_URL` and
   `TURSO_AUTH_TOKEN`.
2. Set `AUTH_SECRET`, `AUTH_GOOGLE_ID/SECRET`, and `POSTMARK_API_TOKEN` +
   `EMAIL_FROM` (see `.env.example`). These keys can be shared with the
   sibling [acx-reviews](https://github.com/robennals/acx-reviews) project.
3. Apply migrations against the Turso DB: `npx drizzle-kit push`.
4. Deploy. Env vars must be present **at build time** so the auth UI is enabled
   in the statically-rendered shell.

## Data

`data/meetups.json` is generated from the public ACX post by
`scripts/scrape-meetups.ts`. The parser walks the post's heading hierarchy
(region → country → US state → city) and handles both bare `plus.codes` links
and Google-Maps-wrapped, URL-encoded coordinates. Contact details are lightly
de-obfuscated for usability. See `docs/superpowers/specs/` for the full design.
