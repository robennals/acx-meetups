# ACX Meetups Browser — Design Spec

**Date:** 2026-06-09
**Status:** Approved (architecture + auth + map + privacy decisions confirmed by user; remaining decisions made autonomously and recorded here)

## 1. Purpose

A fast, beautiful web UI for browsing Astral Codex Ten "Meetups Everywhere" listings on an interactive map. Built as a preview using the Spring 2026 data (all meetups are in the past), but designed as the template for future seasons.

Source data: <https://www.astralcodexten.com/p/meetups-everywhere-spring-2026-times> — 5 regions → 54 countries → 32 US states → **390 city meetups**, each with a plus.codes coordinate.

## 2. Core Principle: Never Wait on the Database

The browsing experience (map, list, filters, search) is driven entirely by a **static, build-time data bundle** served from the CDN. The database (Turso) is touched only for login, saving a bookmark, or posting your own interest pin. The app is fully usable — and fully renders the map — before any DB call completes, and even if no DB is configured at all.

## 3. Confirmed Decisions

| Area | Decision |
|------|----------|
| Framework | Next.js 15 App Router, TypeScript, Tailwind, shadcn/ui — mirrors `acx-reviews`. |
| Map | MapLibre GL JS + **OpenFreeMap** vector tiles (free, no API key). Marker clustering for 390 pins. |
| Meetup data | Scraped once → committed `data/meetups.json`. plus.codes decoded offline (`open-location-code`). |
| Address/zip search | OSM **Nominatim** on demand (debounced, cached, rate-limit-respecting). Distance sort is client-side. |
| Auth | next-auth v5 + Drizzle adapter + Turso (libsql) + **Google OAuth** and **Postmark magic-link email**. Reuses `acx-reviews` env keys. |
| Bookmarks | Per-user in DB; mirrored to `localStorage` for instant UX; synced on login. |
| Interest pins | User-posted public pins. Per-user visibility: share contact, OR anonymous "someone interested here". |
| Layout | Responsive: desktop = list+map split; mobile = map-first with draggable bottom sheet. |
| Graceful degradation | If no DB env is configured, map/browse/search/bookmarks(local) all work; login & interest pins are hidden. |

## 4. Architecture

### 4.1 Data pipeline (build time)
- `scripts/scrape-meetups.ts` fetches the Substack post, walks the heading hierarchy (h2 region → h3 country → h4 US state → h5 city), and parses each meetup `<p>` (Contact, Contact Info, Time, Location, Coordinates, Group Link, Notes).
- Decodes each plus.code to `{lat, lng}` offline.
- Emits `data/meetups.json` (array of meetups) and `data/regions.json` (region → country → state tree with counts, for the dropdown). Committed to the repo so builds are reproducible and offline.

**Meetup record:**
```ts
type Meetup = {
  id: string;            // stable slug: country-city-index
  region: string;        // "Europe"
  country: string;       // "Germany"
  state: string | null;  // "California" (US only)
  city: string;          // "Berlin"
  contact: string | null;
  contactInfo: string | null;
  time: string | null;
  location: string | null;
  plusCode: string;
  lat: number;
  lng: number;
  groupLink: string | null;
  notes: string | null;
};
```

### 4.2 Static delivery
- `data/meetups.json` is imported at build time and pre-rendered into the page payload. The map renders from it with zero network round-trips beyond the JS bundle and tiles.
- `data/regions.json` powers the country/region dropdown — instant, client-side filtering.

### 4.3 Dynamic data (Turso)
Drizzle schema (libsql):
- next-auth tables (`users`, `accounts`, `sessions`, `verificationTokens`).
- `bookmarks(userId, meetupId, createdAt)`.
- `interestPins(id, userId, lat, lng, displayName, note, contactVisible, contactInfo, city, country, createdAt)`.

**Bookmarks:** loaded lazily after first paint via `/api/bookmarks` (auth required). Mirrored to `localStorage` so the star state is instant and survives logged-out use; on login, local bookmarks merge up to the server.

**Interest pins (public):** served from `/api/interest` which is **CDN-cached via ISR with a tag**, revalidated only when someone posts/edits a pin. So reads are a cache hit (no DB), and the pins load as a secondary overlay after the meetup map paints. Each pin renders in a distinct color. Respects per-pin visibility: anonymous pins show only "Someone interested here"; contact-visible pins show name + chosen contact.

### 4.4 Component map
- `app/page.tsx` — server component; imports static data, renders shell + `<MeetupExplorer>` with data as props (pre-rendered).
- `components/MeetupExplorer.tsx` — client; owns filter/search/selection state; composes Map + List + controls.
- `components/MeetupMap.tsx` — MapLibre wrapper: clustered meetup source, interest-pin overlay, bookmark highlight, fly-to on selection.
- `components/MeetupList.tsx` — virtualized, synced with map (hover ↔ highlight, click ↔ fly-to).
- `components/RegionFilter.tsx` — cascading region→country→state dropdown (command-palette style, fast filter).
- `components/LocationSearch.tsx` — address/zip box → Nominatim → recenter + distance-sorted list.
- `components/AuthMenu.tsx` — sign in/out (Google + email).
- `components/InterestDialog.tsx` — register interest (place pin, visibility choice).
- `components/BookmarkButton.tsx` — star toggle.
- `lib/` — `pluscode.ts`, `distance.ts` (haversine), `meetups.ts` (data access), `auth.ts`, `db/` (drizzle), `bookmarks.ts`, `interest.ts`.

### 4.5 Data flow
1. Server pre-renders page with all meetups → instant map + list (no DB).
2. Client hydrates; filters/search run locally over the in-memory dataset.
3. After paint: fetch interest pins (cached) and, if logged in, bookmarks → overlay.
4. User actions (bookmark, post interest, login) hit the DB and optimistically update local state; interest writes trigger ISR revalidation.

## 5. Error Handling
- **No DB / missing env:** auth + interest features hidden; everything else works. A single env check gates DB features.
- **Nominatim failure / rate limit:** show inline "couldn't find that address" without breaking the map; cache successful lookups in `localStorage`.
- **Bad/missing plus.code in source:** scraper logs and skips, recording a count of dropped entries (no silent truncation).
- **Tile load failure:** MapLibre shows its default error state; list remains fully functional.
- **Optimistic writes** reconcile on response; failures roll back the local change with a toast.

## 6. Testing
- **Unit (Vitest):** plus.code decode against known coordinates; haversine distance; scraper field parsing against a saved HTML fixture; region-tree construction; bookmark local/remote merge logic.
- **Component:** RegionFilter cascading selection; LocationSearch distance sort ordering.
- **Build guard:** assert `data/meetups.json` has ~390 entries and every record has finite lat/lng within valid ranges.
- Manual smoke for map render, auth flow (with keys), and responsive bottom sheet.

## 7. Out of Scope (YAGNI)
- Creating/editing the official meetup listings (data is read-only from the blog).
- Messaging/RSVP system beyond showing contact info.
- Real-time updates between users (ISR refresh on interest write is sufficient).
- Multi-season switching (single season for this preview; structure leaves room for it).
