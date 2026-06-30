# S708 Battery Intelligence

Leadership-preview application mapping the U.S. battery supply chain ecosystem.

- `frontend/`: React 19 + Vite UI — interactive Leaflet map, organization directory, value-chain and venture/research views
- `backend/`: FastAPI API serving the company dataset, geocoded map coordinates, and funding/rubric data

## Features

- **Interactive map** (Leaflet + OpenStreetMap, no API key required) with color-coded pins by supply-chain segment
- **701 organizations** loaded from the source data sheet, with search and segment filtering
- **U.S. Basis** classification (U.S.-owned vs. foreign-owned) shown per organization
- **Unclassified handling** — companies without a known location appear in the directory/filters but are excluded from the map
- **Fullscreen map** toggle (with `Esc` to exit)
- Deterministic pin jitter so multiple companies in the same city don't stack on top of each other

## Quick start

### 1) Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

API runs on `http://127.0.0.1:8000`. Key endpoints:

- `GET /health` — health check
- `GET /api/dashboard` — full dashboard payload (companies, coordinates, KPIs, funding, rubrics)

### 2) Frontend (React)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and proxies `/api/*` to FastAPI (see `frontend/vite.config.js`).

## Data

- Company records live in `backend/data.py`:
  - `COMPANIES` — `(name, location, supply_chain_segment, company_type, us_basis)`
  - `CITY_COORDS` — city → `(lat, lng)` lookup used to place map pins
- `backend/main.py` joins these, computes pin coordinates (with jitter for shared cities), and derives KPIs and segment lists.

To refresh from the source sheet, update `COMPANIES` (and add any new cities to `CITY_COORDS`) in `backend/data.py`.

## Deployment (Vercel)

This repo deploys as a single Vercel project using Services (see `vercel.json`):

- **frontend** service — the Vite app, served at `/`
- **backend** service — FastAPI (`main:app`), served behind `/api/*`

Vercel strips the `/api` prefix before forwarding to the backend, so the API exposes both `/api/dashboard` and `/dashboard` to work locally and in production.

## Current scope

- Uses placeholder figures for some funding/rubric data, but with a production-like schema
- Ready to swap from the hardcoded `data.py` source to a database later
