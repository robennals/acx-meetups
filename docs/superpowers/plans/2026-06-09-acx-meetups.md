# ACX Meetups Browser Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A fast, beautiful map-based browser for ACX Spring 2026 meetups with filtering, address search, login, bookmarks, and self-registered interest pins.

**Architecture:** Static build-time meetup bundle (no DB on the hot path) rendered on a MapLibre map. Turso/Drizzle/next-auth power login, bookmarks, and public interest pins, all loaded as overlays after first paint, with graceful degradation when no DB is configured.

**Tech Stack:** Next.js 15 (App Router, TS), Tailwind + shadcn/ui, MapLibre GL JS + OpenFreeMap tiles, `open-location-code`, next-auth v5 + Drizzle + @libsql/client (Turso) + Postmark, Nominatim geocoding, Vitest.

---

## Task 1: Scaffold Next.js project
**Files:** `package.json`, `next.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `app/layout.tsx`, `app/globals.css`, `vitest.config.ts`
- [ ] Init Next.js 15 + TS + Tailwind + ESLint (App Router, `src/`-less, alias `@/*`).
- [ ] Add deps: `maplibre-gl`, `open-location-code`, `next-auth@beta`, `@auth/drizzle-adapter`, `drizzle-orm`, `@libsql/client`, `postmark`, `drizzle-kit`, `vitest`, `@testing-library/react`, `jsdom`, `lucide-react`, `clsx`, `tailwind-merge`.
- [ ] Configure Vitest (jsdom env, `@` alias).
- [ ] Base layout mirroring acx-reviews (header bar, max-width container, system font stack).
- [ ] Commit.

## Task 2: plus.code decode (`lib/pluscode.ts`)
- [ ] **Test** `lib/pluscode.test.ts`: `decodePlusCode("8H568FG6+73Q")` returns lat≈33.31, lng≈44.45 (Baghdad) within 0.01°; invalid code returns `null`.
- [ ] Run test → fails.
- [ ] Implement using `open-location-code` `OpenLocationCode().decode()`, return `{lat: center.latitudeCenter, lng: center.longitudeCenter}`; wrap in try/catch → `null`.
- [ ] Run → pass. Commit.

## Task 3: Haversine distance (`lib/distance.ts`)
- [ ] **Test** `lib/distance.test.ts`: distance SF↔NYC ≈ 4130 km (±20); same point = 0; `sortByDistance` orders nearest-first.
- [ ] Run → fails.
- [ ] Implement `distanceKm(a,b)` haversine + `sortByDistance(origin, items)`.
- [ ] Run → pass. Commit.

## Task 4: Scraper (`scripts/scrape-meetups.ts`) + data
**Files:** `scripts/scrape-meetups.ts`, fixture `scripts/__fixtures__/meetups.html`, `lib/parse-meetups.ts`, `lib/parse-meetups.test.ts`, output `data/meetups.json`, `data/regions.json`
- [ ] Save the already-downloaded `/tmp/acx-meetups.html` into the fixture.
- [ ] **Test** `parse-meetups.test.ts`: parsing the fixture yields ≥385 meetups; the Baghdad/Iraq entry has correct country, city `BAGHDAD`, contact `Wolfram`, plusCode `8H568FG6+73Q`, region `Africa & The Middle East`; every record has finite lat/lng in range.
- [ ] Run → fails.
- [ ] Implement `parseMeetups(html)`: walk headings (h2 region, h3 country, h4 US state, h5 city) tracking current context; for each `<p>` containing `Contact:` split `<span>`/`<br>` fields; pull plusCode from the `plus.codes` href; decode via `lib/pluscode`; build stable id; drop+count entries with no decodable code.
- [ ] Build `buildRegionTree(meetups)` → nested region→country→state counts.
- [ ] Run → pass.
- [ ] `scripts/scrape-meetups.ts` fetches live URL (fallback to fixture), writes `data/meetups.json` + `data/regions.json`, logs counts and dropped entries. Run it. Commit data + code.

## Task 5: Data access (`lib/meetups.ts`)
- [ ] Typed loaders importing the JSON; `getMeetups()`, `getRegionTree()`, `Meetup` type. Trivial — covered by build guard test asserting count + valid coords. Commit.

## Task 6: Map shell + static render (`app/page.tsx`, `components/MeetupExplorer.tsx`, `components/MeetupMap.tsx`)
- [ ] `app/page.tsx` server component imports meetups + region tree, renders `<MeetupExplorer meetups regionTree>` (pre-rendered, no DB).
- [ ] `MeetupMap`: MapLibre with OpenFreeMap `liberty` style, a clustered GeoJSON source of all meetups, cluster + unclustered circle layers, popups on click, `flyTo` imperative handle. Dynamic-import (ssr:false), fixed-height responsive container.
- [ ] `MeetupExplorer`: holds `filter`, `selectedId`, `searchOrigin` state; lays out responsive split (desktop list+map / mobile bottom sheet).
- [ ] Manual: `npm run dev` shows 390 pins clustering. Commit.

## Task 7: Meetup list synced with map (`components/MeetupList.tsx`)
- [ ] Render filtered meetups as cards (city, country, time, contact, bookmark star). Hover → `onHighlight`; click → select + `flyTo`. Virtualize if simple; otherwise cap render and show count.
- [ ] Wire selection both ways with map. Commit.

## Task 8: Region/country/state dropdown (`components/RegionFilter.tsx`)
- [ ] Cascading command-style menu from region tree: pick region → country → (US) state; "All". Updates `filter`; map + list react; map fits bounds to selection.
- [ ] Commit.

## Task 9: Address/zip search (`components/LocationSearch.tsx`, `lib/geocode.ts`)
- [ ] `lib/geocode.ts`: debounced Nominatim fetch (`format=json&limit=1`), `localStorage` cache, graceful null on failure.
- [ ] **Test** the cache/normalize helper (pure part) in `lib/geocode.test.ts`.
- [ ] Component: input → geocode → set `searchOrigin`, recenter map, list switches to distance-sorted with "X km away" labels. Inline error if not found.
- [ ] Commit.

## Task 10: DB + auth (`lib/db/schema.ts`, `lib/db/index.ts`, `lib/auth.ts`, `app/api/auth/[...nextauth]/route.ts`, `components/AuthMenu.tsx`)
- [ ] Drizzle schema: next-auth tables + `bookmarks` + `interestPins`.
- [ ] `lib/db/index.ts`: libsql client from `TURSO_*` env; export `isDbConfigured`.
- [ ] `lib/auth.ts`: next-auth v5 with DrizzleAdapter, Google provider + Postmark email provider, gated on env presence.
- [ ] `AuthMenu`: sign in (Google + email) / sign out; hidden when `!isDbConfigured`.
- [ ] `drizzle.config.ts` + migration. Commit.

## Task 11: Bookmarks (`lib/bookmarks.ts`, `app/api/bookmarks/route.ts`, `components/BookmarkButton.tsx`)
- [ ] **Test** `lib/bookmarks.test.ts`: `mergeBookmarks(local, remote)` unions by meetupId, dedupes.
- [ ] Run → fails. Implement. Run → pass.
- [ ] `localStorage` store + `BookmarkButton` optimistic star; after login, GET `/api/bookmarks` and merge local→server (POST). API: GET/POST/DELETE gated on session.
- [ ] Bookmarked meetups highlighted on map. Commit.

## Task 12: Interest pins (`lib/interest.ts`, `app/api/interest/route.ts`, `components/InterestDialog.tsx`)
- [ ] `app/api/interest` GET: returns all pins, `revalidate` + cache tag `interest` (ISR/CDN cached). POST (auth): insert pin, `revalidateTag('interest')`.
- [ ] `InterestDialog`: "I'd come to a meetup here" → place pin (current map center or geocoded address) + display name + note + visibility toggle (share contact vs anonymous). POST.
- [ ] Map overlays interest pins in a distinct color; anonymous → "Someone interested here", else name + contact. Loads after meetup paint. Hidden write UI when `!isDbConfigured`.
- [ ] Commit.

## Task 13: Responsive polish + bottom sheet
- [ ] Mobile: map-first, draggable bottom sheet listing meetups; floating search/filter pill on top. Desktop: persistent left list + right map.
- [ ] Header/branding to match acx-reviews aesthetic. Empty/loading/error states. Commit.

## Task 14: Tests green + build guard + README
- [ ] `data/meetups.json` guard test (≥385 entries, valid coords). Run full `vitest` → all pass. `next build` succeeds.
- [ ] README: setup, env vars (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `AUTH_SECRET`, `AUTH_GOOGLE_ID/SECRET`, `POSTMARK_*`), `npm run scrape`, deploy notes. Commit.

## Self-Review Notes
- Spec coverage: map ✓(6), pan/zoom ✓(MapLibre), dropdown ✓(8), address search/nearest ✓(9), login ✓(10), interest pins ✓(12), bookmarks ✓(11), acx-reviews look ✓(1,13), Vercel+Turso ✓(10), fast/no-DB ✓(6 static + lazy overlays 11/12).
- Graceful degradation gates (`isDbConfigured`) keep map usable with no DB.
- Types consistent: `Meetup`, `decodePlusCode`, `distanceKm/sortByDistance`, `mergeBookmarks` reused as named.
