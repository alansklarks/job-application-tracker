# JobTrack

A local job-application tracker: a React + TypeScript UI in `ui/` backed by a
FastAPI + SQLite service in `api/`.

## Layout

```text
job-application-tracker/
├── api/            # FastAPI service, SQLite schema, demo seed, tests
└── ui/             # React + Vite single-page app
```

## Screenshots

### Light mode

| Dashboard | Applications |
| --- | --- |
| ![Dashboard in light mode](docs/screenshots/dashboard.png) | ![Applications in light mode](docs/screenshots/applications.png) |

| Interviews | Offers |
| --- | --- |
| ![Interviews in light mode](docs/screenshots/interviews.png) | ![Offers in light mode](docs/screenshots/offers.png) |

### Dark mode

| Dashboard | Applications |
| --- | --- |
| ![Dashboard in dark mode](docs/screenshots/dashboard-dark.png) | ![Applications in dark mode](docs/screenshots/applications-dark.png) |

| Interviews | Offers |
| --- | --- |
| ![Interviews in dark mode](docs/screenshots/interviews-dark.png) | ![Offers in dark mode](docs/screenshots/offers-dark.png) |

### Dialog views

| View | Light | Dark |
| --- | --- | --- |
| Application details | ![Application details in light mode](docs/screenshots/dialog-application-detail.png) | ![Application details in dark mode](docs/screenshots/dialog-application-detail-dark.png) |
| New application | ![New application dialog in light mode](docs/screenshots/dialog-new-application.png) | ![New application dialog in dark mode](docs/screenshots/dialog-new-application-dark.png) |
| Schedule interview | ![Schedule interview dialog in light mode](docs/screenshots/dialog-schedule-interview.png) | ![Schedule interview dialog in dark mode](docs/screenshots/dialog-schedule-interview-dark.png) |
| Record offer | ![Record offer dialog in light mode](docs/screenshots/dialog-record-offer.png) | ![Record offer dialog in dark mode](docs/screenshots/dialog-record-offer-dark.png) |

## Quick start

### 1. API

```bash
cd api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- API: <http://localhost:8000/api>
- Swagger UI: <http://localhost:8000/docs>
- SQLite file: `api/data/jobtrack.db` (created and seeded on first start)

### 2. UI

In another terminal:

```bash
cd ui
npm install
npm run dev
```

Open <http://localhost:5173>. Vite proxies `/api` to `http://127.0.0.1:8000`.

### Production-style local run

Build the UI once and let FastAPI serve it:

```bash
npm --prefix ui run build
cd api
uvicorn app.main:app --port 8000
```

Then open <http://localhost:8000/>. API docs remain at `/docs`.

## Configuration

| Variable | Used by | Default |
| --- | --- | --- |
| `JOBTRACK_DB_PATH` | API | `api/data/jobtrack.db` |
| `JOBTRACK_CORS_ORIGINS` | API | localhost 5173/4173 |
| `JOBTRACK_UI_DIST` | API | `ui/dist` |
| `VITE_API_PROXY_TARGET` | UI dev server | `http://127.0.0.1:8000` |
| `VITE_API_URL` | UI client | `/api` |

See `api/README.md` for the full endpoint list and storage notes.

## Tests

```bash
cd api
pip install -r requirements-dev.txt
pytest
```

The tests use a temporary SQLite database per test.
