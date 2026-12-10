# Dev Dummy Data Mode

**Type:** Developer tooling update  
**Files touched:** `lib/utils/devDummyData.ts`, `routes/index.tsx`, `routes/stamp/index.tsx`, `routes/stamp/[id].tsx`, `routes/src20/index.tsx`, `routes/src20/[tick].tsx`, `routes/explorer/index.tsx`, `islands/card/StampCard.tsx`, `islands/content/stampDetailContent/StampInfo.tsx`

---

## Background

Working on the UI without a live database connection previously meant either spinning up the full stack locally (MySQL + Redis) or staring at blank pages and infinite browser loading spinners. This update adds a self-contained fallback layer that kicks in automatically when the DB is unreachable, and a manual override flag for when you want to force dummy content even with the DB up.

---

## How It Works

### The single-source file: `lib/utils/devDummyData.ts`

All dummy content lives here. Nothing is scattered across routes.

```
lib/utils/devDummyData.ts
├── DEV_DUMMY_MODE          ← on/off switch
├── DUMMY_STAMP_ART         ← real stamp #4258 (base64 + CDN URL)
├── DUMMY_STAMP_ART_DISPENSER
├── DUMMY_TOKEN_SRC20       ← KEVIN token
├── withTimeout()           ← race any promise against a deadline
├── withDummySaleData()     ← marks every 3rd stamp as "for sale"
├── DUMMY_LANDING_PAGE
├── DUMMY_STAMP_OVERVIEW_PAGE
├── DUMMY_TOKEN_OVERVIEW_PAGE
├── DUMMY_STAMP_DETAIL_PAGE
└── DUMMY_TOKEN_DETAIL_PAGE
```

### Two-mode fallback strategy

Each route handler applies dummy data in two distinct situations:

#### 1. Forced mode (`DEV_DUMMY_MODE = true`)

An early-return guard at the top of every handler short-circuits before any DB call is made:

```typescript
if (DEV_DUMMY_MODE) {
  return ctx.render(DUMMY_STAMP_OVERVIEW_PAGE);
}
```

No DB connection is attempted at all. Use this when you know the DB is down and want instant page loads.

#### 2. Automatic fallback (`DEV_DUMMY_MODE = false`, DB unreachable)

Every route wraps its DB calls in a 15-second timeout. If the DB hasn't responded within 15 seconds, the timeout rejects and the outer `catch` block renders dummy data instead of leaving the browser hanging.

```typescript
// Simple routes — wrap the specific awaitable
const result = await withTimeout(StampController.getStamps(...), 15000);

// Stamp overview — IIFE wraps the entire handler body so the timeout
// escapes all inner catches and reaches the outer dummy-data catch
return await withTimeout((async () => {
  // ... all existing fetching logic unchanged ...
  return ctx.render({ stamps: stampsData.data, ... });
})(), 15000);
```

> **Why the IIFE on `routes/stamp/index.tsx`?**  
> That route has several nested `try/catch` blocks that each fall back to `{ data: [] }` on error. Without the IIFE, a timeout on an inner call would be absorbed by the inner catch and the page would render quickly but with *empty* data. Wrapping the entire body means the 15-second deadline fires at the outer level, which is where the dummy data catch lives.

#### `withTimeout` helper

```typescript
export function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`DB timeout after ${ms}ms`)), ms)
    ),
  ]);
}
```

A lightweight `Promise.race` wrapper. No external dependencies.

---

## The Dummy Content

### Stamp #4258

A real Bitcoin Stamp. The base64 PNG is embedded directly in the file so no CDN call is needed to render it. The `stamp_url` points to the Stampchain CDN (which is independent of the DB and usually still reachable).

### Stamps for sale

`withDummySaleData()` iterates over any array of stamps and adds `floorPrice` and `lowestPriceDispenser` to every third item. This lets you see the sale UI (price badge in the card, BUY button on the detail page) without having to set up real dispenser data.

```typescript
// every 3rd stamp (index 2, 5, 8, ...) gets sale data
(i + 1) % 3 === 0 → floorPrice: 0.00042, lowestPriceDispenser: { satoshirate: 42000, ... }
```

### KEVIN (SRC-20)

A fully formed `SRC20Row`-compatible object with realistic market data fields so the token card and detail page render without type errors.

---

## Routes covered

| Route | Strategy |
|---|---|
| `/` (home) | `DUMMY_LANDING_PAGE` in early return + catch |
| `/stamp` | IIFE + `withTimeout` (15 s) → `DUMMY_STAMP_OVERVIEW_PAGE` |
| `/stamp/[id]` | `withTimeout` on `getStampDetailsById` → `DUMMY_STAMP_DETAIL_PAGE` |
| `/src20` | `AbortSignal.timeout(15000)` on internal `fetch` → `DUMMY_TOKEN_OVERVIEW_PAGE` |
| `/src20/[tick]` | `withTimeout` on `Promise.all` → `DUMMY_TOKEN_DETAIL_PAGE` |
| `/explorer` | `withTimeout` on `getStamps` / `getRecentSales` → `DUMMY_STAMP_OVERVIEW_PAGE` |

---

## UI fixes included in this update

### `StampCard` — "0 BTC" on unlisted stamps

The legacy price fallback was evaluating `Number(null) === 0` as a valid price, causing every stamp without a floor price to display `0 BTC`. Fixed by adding `legacyPrice !== null && Number(legacyPrice) > 0` to the guard. Stamps with no price now correctly fall through to the mimetype display (e.g. `PNG`).

```
Before: 0 BTC  |  1/1
After:  PNG    |  1/1
```

### `StampInfo` — BUY button on detail page

The price section and BUY button were gated on `dispensers?.length > 0` (the client-side API fetch). When the DB is unreachable, that API call returns nothing and the button never renders — even when `lowestPriceDispenser` was passed down from the server.

Changed the gate to `dispensers?.length > 0 || !!lowestPriceDispenser` so the BUY button shows as soon as SSR provides a dispenser, without waiting for the client-side fetch to complete.

---

## Usage

### UI-only development (no DB)

```typescript
// lib/utils/devDummyData.ts
export const DEV_DUMMY_MODE = true;  // flip on
```

All six routes will skip DB calls entirely and serve dummy content immediately. Flip back to `false` before committing.

### Developing with DB but testing the no-DB UI

Leave `DEV_DUMMY_MODE = false`. Kill your DB connection. The 15-second timeout fires and dummy content is served. Browser never hits "site can't be reached".

### Adding more dummy data

All shapes live in `lib/utils/devDummyData.ts`. The page-level exports (`DUMMY_STAMP_OVERVIEW_PAGE`, etc.) are what the route handlers actually render — extend those objects if a new page prop is added.

---

## What this is not

This is a **development-only tool**. `DEV_DUMMY_MODE` should always be `false` in production. The timeout fallback is a developer-experience safeguard and is intentionally not shown to end users (a proper loading/error state is the right long-term solution for production outages).
