# Weather Intelligence Dashboard

A premium, high-performance historical weather analytics platform built with **Next.js App Router, TypeScript, Tailwind CSS, Apache ECharts, TanStack Query & TanStack Table**. It retrieves up to six years (~315,000 hourly records) of real historical weather data from the **Open-Meteo Archive API** and visualizes it through interactive Canvas charts, KPI statistics, and a paginated data explorer — without freezing the browser.

## Features

- **Real API integration** — Open-Meteo Historical Weather API (no key required), chunked by year with concurrency limit 3, 30s timeout, deterministic mock fallback clearly flagged when the API is unreachable.
- **4 metrics** — Temperature (°C), Precipitation (mm), Wind Speed (km/h), Humidity (%) with independent chart panels (never mixed on one axis).
- **3 resolutions** — Hourly (actual), Daily (avg / precip sum), Weekly (calendar weeks starting Monday, avg / precip sum).
- **Interactive ECharts** — Canvas rendering, data-zoom slider + inside zoom, drag-to-pan, crosshair tooltip, legend, min/max markers, PNG export, responsive resize.
- **Performance** — LTTB downsampling for line charts (2,000 pts), total-preserving bucket aggregation for precipitation bars, server-side in-memory cache (30 min TTL, 50 entries), TanStack Query caching (5 min stale / 30 min GC), AbortController cancellation, memoized statistics/aggregation, paginated table (25/50/100 rows) instead of mounting 315k DOM rows.
- **KPI cards** — Min / Max / Avg / Latest / Total computed from the **full** hourly dataset (never from downsampled data).
- **Data explorer** — TanStack Table with sorting on every column, global search, column visibility toggles, pagination, sticky header, CSV export of the full filtered dataset.
- **Locations** — 6 predefined cities + custom lat/lon + saved locations persisted in SQLite (Prisma ORM).
- **Filters** — Location selector, lat/lon, date range, quick ranges (7D–6Y), metric multi-select, resolution segmented control, Apply/Reset, inline validation.
- **Themes** — Light/dark with `prefers-color-scheme` detection and localStorage persistence.
- **States** — Skeleton loading, elegant empty states, user-friendly errors with retry, partial-failure banner, mock-data banner.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4 |
| Charts | Apache ECharts (Canvas) |
| Data fetching | TanStack Query |
| Tables | TanStack Table 8 |
| Validation | Zod |
| Dates | date-fns |
| Icons | Lucide React |
| Database | SQLite + Prisma ORM (local `.db` file, no external DB server) |

## Getting Started

```bash
npm install
npm run dev        # http://localhost:3000
```

### Environment

Copy `.env.example` to `.env` and set `DATABASE_URL`. Open-Meteo requires no API key.

```bash
npm run build      # production build
npm start          # production server
npm run lint       # ESLint check
npm run typecheck  # TypeScript check
```

### Database (SQLite + Prisma)

```bash
npx prisma generate         # generate Prisma client
npx prisma migrate deploy   # apply migrations (saved_locations table)
```

## API Documentation

All responses follow `{ success, data, error }`.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/weather?latitude=28.61&longitude=77.20&start_date=2020-01-01&end_date=2025-12-31&timezone=Asia/Kolkata&resolution=hourly&metrics=temperature,precipitation,windSpeed,humidity` | Normalized records + summary + metadata |
| GET | `/api/weather/summary?...` | Min/max/avg/total/latest statistics |
| GET | `/api/weather/aggregate?...&resolution=daily\|weekly` | Aggregated records |
| GET | `/api/locations` | Predefined + saved locations |
| POST | `/api/locations` | Save a custom location `{name, latitude, longitude, timezone, country?}` |
| DELETE | `/api/locations?id=saved-1` | Remove a saved location |
| GET | `/api/health` | Health check (DB + service status) |

**Validation (Zod):** latitude ∈ [-90, 90], longitude ∈ [-180, 180], ISO `YYYY-MM-DD` dates, start ≤ end, max range 10 years, supported metrics/resolutions only. Errors return HTTP 400 with `VALIDATION_ERROR`; server errors return 500 with `retryable: true` and no stack traces.

## Data Processing

### Normalization
Open-Meteo returns parallel arrays (`time[]`, `temperature_2m[]`, …). `normalizeOpenMeteoResponse` zips them into typed `WeatherRecord[]`, skipping invalid timestamps and preserving `null` for missing observations (never coerced to zero).

### Aggregation Rules

| Metric | Hourly | Daily | Weekly |
|---|---|---|---|
| Temperature | Actual | Average (+ min/max) | Average (+ min/max) |
| Precipitation | Actual | Sum (+ max) | Sum (+ max) |
| Wind Speed | Actual | Average (+ max) | Average (+ max) |
| Humidity | Actual | Average (+ min/max) | Average (+ min/max) |

Weekly buckets start **Monday** (`startOfWeek` with `weekStartsOn: 1`); partial weeks at range edges are included with their available observations and an `observationCount`.

### Statistics
`computeSummary` runs over the complete hourly dataset: min, max, average, total (precipitation), latest value + timestamp, and valid-observation count per metric.

## Performance Strategy

- **Canvas rendering** — ECharts draws 315k points on `<canvas>`, not DOM nodes.
- **LTTB downsampling** — Largest-Triangle-Three-Buckets reduces line series to ≤2,000 visually-faithful points; precipitation uses sum-preserving buckets (≤1,500) so totals stay accurate.
- **Chunked fetching** — Date ranges split by year, max 3 concurrent requests, chronological merge, partial-failure tracking (`chunksSucceeded/chunksTotal`).
- **Caching** — Server in-memory LRU (50 entries, 30 min TTL) keyed by lat/lon/dates/timezone; client TanStack Query (5 min stale, 30 min GC, stable query keys); `Cache-Control: s-maxage=1800` on the weather route.
- **Cancellation** — `AbortController` wired through TanStack Query's signal to the server fetch; obsolete requests are cancelled.
- **Memoization** — `useMemo` for chart data, KPI cards, and table rows; statistics computed once per dataset.
- **Table pagination** — Only the current page (≤100 rows) is mounted; CSV export streams the full filtered set via Blob.
- **Single fetch** — One `/api/weather` call per filter set feeds charts, KPIs, and table (no per-chart duplicate requests).

## Folder Structure

```
src/
├── app/                  # Routes: page, layout, api/*
├── components/
│   ├── layout/           # Sidebar, Header
│   ├── dashboard/        # Filters, KPI cards, DashboardContent
│   ├── charts/           # WeatherChart (ECharts)
│   ├── table/            # WeatherDataTable (TanStack Table)
│   └── ui/               # Button, Card, Badge, Input, Skeleton
├── hooks/                # useWeatherData, useDebounce
├── lib/                  # Aggregation, statistics, downsampling, CSV, dates, api-client
├── services/             # Open-Meteo client, weather service, cache
├── schemas/              # Zod validation
├── types/                # Weather types & constants
├── providers/            # TanStack Query provider
└── lib/prisma.ts         # Prisma client singleton
```
```
prisma/
├── schema.prisma         # SQLite schema (SavedLocation)
└── migrations/           # Prisma migrations
```

## Known Limitations

- Open-Meteo Archive data lags ~5 days behind real time; the most recent dates may return empty responses (handled as empty state).
- Six-year hourly ranges return ~315k records (~15–25 MB JSON). Daily/weekly resolutions are recommended for multi-year exploration; hourly mode is fully supported but heavier.
- Mock fallback data is deterministic and seasonal but is **not** real observations — it is always banner-flagged.
- Saved locations require the SQLite schema to be migrated (`npx prisma migrate deploy`); without it, the API gracefully degrades to predefined locations.

## Future Improvements

- Virtualized table scrolling for hourly mode (windowing instead of pagination).
- Web Worker for aggregation/downsampling on very large datasets.
- Map-based location picker and geocoding search.
- Comparison mode (two locations overlaid) and anomaly detection.
- Unit tests (Vitest) and E2E tests (Playwright) with mocked Open-Meteo responses.
