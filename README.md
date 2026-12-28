# SafeRideKA

Accident-aware bicycle navigation for Karlsruhe, Germany. SafeRideKA colors a bike route by the
number of recorded bicycle accidents on each segment and can suggest an alternative with fewer
recorded accidents, so riders can weigh the detour themselves.

Built with TypeScript, React, Leaflet, Express and SQLite. The user interface is in German.

> SafeRideKA does not promise a "safest route". Recorded accidents are historical observations, not
> a risk per ride: without traffic volumes, few or no recorded accidents do not mean a street is safe.

## Getting started

Requires Node.js 22.13+ or 24+.

```bash
cp .env.sample .env
npm install
npm run dev
```

Open the URL printed by Vite (by default `http://localhost:5173`). The accident database starts
empty; see [Accident data](#accident-data) for the import.

| Command                    | Purpose                                                                    |
| -------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`              | Backend and frontend together (`dev:backend`, `dev:frontend` for one side) |
| `npm start`                | Production build, served at `http://127.0.0.1:3001`                        |
| `npm run import:accidents` | Import accident data from `data/<year>/`                                   |
| `npm test`                 | Tests for shared, backend and frontend                                     |
| `npm run typecheck`        | Type check with TypeScript 7                                               |
| `npm run lint`             | ESLint                                                                     |
| `npm run format`           | Prettier                                                                   |

All settings live in `.env`. If frontend and API run on different origins, set `VITE_API_BASE_URL`
(API URL) and `CORS_ORIGINS` (comma-separated frontend origins).

## Accident data

Accident data is not part of this repository. To import it:

1. Download the CSV files from the German [Unfallatlas](https://unfallatlas.statistikportal.de/).
2. Place them in `data/<year>/`, e.g. `data/2024/` (CSV or TXT, `;`-separated).
3. Run `npm run import:accidents`.

The import keeps only bicycle accidents inside the Karlsruhe city boundary and replaces existing
data atomically after validation. The Unfallatlas contains no street names, so they are derived from
the bundled OpenStreetMap road geometry (snapshot from 2026-12-17): the nearest named road within
25 m is used, and ambiguous cases at intersections stay unnamed. Names may therefore differ from
those at the time of the accident.

## How routes are rated

- An accident counts if it lies within 15 m of the route line. This covers the travelled street
  itself, but not parallel or side streets.
- The accident-aware route ("Unfallbewusste Route") is the candidate with the fewest recorded
  accidents; ties go to the shorter, then the faster route. It is shown next to the standard route
  with duration, length and accidents.
- Candidates are the standard OSRM route, up to three OSRM alternatives and, if the standard route
  has accidents, detours via four points beside the direct line between start and destination.
- Candidates that are more than 50 % longer than the standard route or ride a street back and forth
  are discarded.
- Accidents are only counted; severity and recency are not weighted.

## Project structure

```text
frontend/         React/Leaflet app (Vite root)
  src/api/        calls to the own backend
  src/services/   external services: Nominatim (geocoding), OSRM (routing)
  src/domain/     pure logic: route analysis, risk levels, formatting
  src/hooks/      React state
  src/components/ UI
backend/          Express/SQLite API
  src/            app, routes, database, CSV import
  resources/      city boundary and road geometry
shared/           contract between both sides: types, API routes, validation, geometry
```

Frontend and backend never import from each other, and `shared` has no runtime-specific
dependencies. ESLint enforces these boundaries.

Type checking uses TypeScript 7 (`@typescript/native`). The `typescript` package stays on 6.0 only
because `typescript-eslint` does not support TypeScript 7 yet.

## External services

Map tiles (OpenStreetMap), geocoding (Nominatim) and routing (OSRM) use public services, which
receive the entered addresses and route points. Production use requires respecting their usage
policies or running your own instances.

## License

The code is licensed under the [MIT License](LICENSE). Data is licensed separately:

- `backend/resources/` (city boundary and road geometry): © OpenStreetMap contributors,
  [Open Database License](https://www.openstreetmap.org/copyright).
- Unfallatlas data (not included): © Statistische Ämter des Bundes und der Länder,
  [Datenlizenz Deutschland – Namensnennung – Version 2.0](https://www.govdata.de/dl-de/by-2-0).
