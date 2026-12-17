# SafeRideKA

Bicycle navigation for Karlsruhe built with TypeScript, React and Leaflet. Routes come from the
public OSRM bike server and are colored by the number of recorded bicycle accidents on each
segment, so riders can weigh a standard route against an accident-aware alternative. An accident counts only if it lies
on the travelled street itself, i.e. within 15 m of the
route line (street half-width plus position tolerance), so parallel streets and side streets are
not attributed to the route.

## Getting started

```bash
cp .env.sample .env
npm install
npm run dev
```

| Command                      | Purpose                                                                    |
| ---------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`                | Backend and frontend together (`dev:backend`, `dev:frontend` for one side) |
| `npm run build && npm start` | Production build, served at `http://127.0.0.1:3001`                        |
| `npm run typecheck`          | Type check with TypeScript 7                                               |
| `npm run lint`               | ESLint                                                                     |
| `npm test`                   | Tests for shared, backend and frontend                                     |
| `npm run import:accidents`   | Import accident data from `data/<year>/`                                   |

If frontend and API run on different origins, set `VITE_API_BASE_URL` (API URL) and
`CORS_ORIGINS` (comma-separated frontend origins) in `.env`.

## Project structure

```text
frontend/   React/Leaflet app (Vite root)
  src/api/        calls to the own backend
  src/services/   external services: Nominatim (geocoding), OSRM (routing)
  src/domain/     pure logic: route analysis, risk levels, formatting
  src/hooks/      React state
  src/components/ UI
backend/    Express/SQLite API
  src/            app, routes, database, CSV import
  resources/      city boundary (GeoJSON) and OSM road geometry
shared/     contract between both sides: types, API routes, validation, geometry
```

Frontend and backend never import from each other; `shared` has no runtime-specific
dependencies. ESLint enforces these boundaries. The backend provides all data via
`/api/accidents` and `/api/boundary`.

TypeScript 7 (`@typescript/native`, target `ES2025`) is used for type checking. The
`typescript` package stays on 6.0 only because `typescript-eslint` does not support
TypeScript 7 yet.

## Accident data

The accident database starts empty. Real data from the German Unfallatlas can be placed in
`data/<year>/` (CSV/TXT, `;`-separated) and imported with `npm run import:accidents`. The import
keeps only bicycle accidents inside the Karlsruhe city boundary and replaces existing data
atomically after validation. Street names are assigned locally from the bundled OSM road geometry:
the nearest named road must be within 25 m, and close alternatives at intersections are left
unnamed rather than guessed. The road snapshot is from 2026-12-17; historical street names and
the exact accident location may differ from today's OSM data.

The road geometry is derived from © OpenStreetMap contributors, available under the
[Open Database License](https://www.openstreetmap.org/copyright). It was queried for named
highways inside the Karlsruhe boundary with Overpass API.

Each imported accident is a GeoJSON point feature:

```json
{ "id": "unique-id", "count": 3, "year": 2025, "category": "Radverkehr", "street": "Street" }
```

## Notes

- SafeRideKA supports more deliberate route decisions; it does not promise the "safest route".
  Recorded accidents are historical observations, not a risk per ride: without traffic volumes,
  few or no recorded accidents do not mean a street is safe. The UI therefore states the covered
  years of the accident data and this limitation next to every result.
- **Unfallbewusste Route** compares several candidate routes and shows the one with the fewest
  recorded accidents (tie-break: distance, then duration) side by side with the standard route (duration, length,
  recorded accidents), so the detour is visible. Candidates are the OSRM route
  plus up to three OSRM alternatives and – if the standard route has accidents – routes via four
  points beside the direct A–B line (±15 % and ±30 % of its length), requested one after another;
  failed via requests are ignored. The standard route is kept unless a candidate has strictly
  fewer accidents; candidates more than 50 % longer than the standard route or riding a street
  back and forth are discarded. Accidents are only counted; severity and recency are not weighted
  yet.
- Map tiles (OpenStreetMap), geocoding (Nominatim) and routing (OSRM) use public services.
  Production use requires respecting their usage policies or running own instances.
