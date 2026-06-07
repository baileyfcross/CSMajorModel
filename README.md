# CS2 Major Pick'ems Simulator

MVP React + TypeScript app for simulating a CS2 Major Swiss stage and estimating Pick'em outcomes.

## Run the App

Install dependencies:

```powershell
npm install
```

Start the app:

```powershell
npm run dev
```

This starts the backend API first, waits for `/api/health`, then starts the Vite frontend. If you want to run them separately:

```powershell
npm run api
npm run dev:frontend
```

The backend API runs here:

```text
http://127.0.0.1:8787
```

The frontend proxies `/api/*` calls to the backend.

If the Live API Data panel returns an error, first confirm the backend is running:

```powershell
npm run api:health
```

Check or free the project dev ports:

```powershell
npm run ports
npm run ports:stop
```

By default this checks the API port plus Vite's usual local ports: `8787`, `5173`, `5174`, and `5175`.

## API Keys

Copy `.env.example` to `.env`, then fill in any provider keys you have:

```powershell
Copy-Item .env.example .env
```

Supported providers:

- PandaScore: `PANDASCORE_API_KEY`
- GGScore: `GGSCORE_API_KEY`
- GRID: `GRID_API_KEY`, `GRID_BASE_URL`, and optional `GRID_GRAPHQL_QUERY`

GRID Open Access details are account-specific, so the backend supports either GraphQL or REST mode through `GRID_MODE`.

## Backend Endpoints

- `GET /api/health`
- `GET /api/live-data`
- `GET /api/live-data?event=Major`

The backend normalizes provider data into consensus matches, weights sources, and keeps API keys out of the browser.

## Event Import

The Live API Data panel can fetch provider matches, show detected events, and import a selected event into the simulator.

Importing an event will:

- fill the 16 team slots from teams found in that event
- let you choose a detected stage within the event
- derive current wins/losses from completed matches in the selected Swiss stage when winner or score data is available
- fill previous opponents from completed matches
- import running/upcoming matches as known matchups
- show the completed match history used to calculate records
- use prior Swiss-stage 3-win teams as fallback participants for later stages when provider data has not exposed the next-stage bracket yet
- clear stale simulation results

The default team setup starts blank so event data can populate the bracket cleanly.

Stages 1-3 are treated as Swiss stages. Stage 4 is treated as a playoff bracket; it can be imported for teams and matchups, but the current probability simulator is still Swiss-only.
