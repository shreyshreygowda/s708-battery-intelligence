# S708 Battery Intelligence Demo Stack

Leadership-preview application with:

- `frontend/`: React + Vite UI (dashboard, map prototype, value-chain view)
- `backend/`: FastAPI API serving dummy battery ecosystem + funding data

## Quick start

### 1) Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

API runs on `http://127.0.0.1:8000`.

### 2) Frontend (React)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173` and proxies `/api/*` to FastAPI.

## Current scope

- Uses dummy data but with production-like schema
- Supports value-chain filters and map-node rendering
- Ready to swap from hardcoded backend data to database sources later
