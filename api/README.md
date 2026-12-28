# JobTrack API

FastAPI + SQLite backend for the JobTrack UI in `../ui`.

## Requirements

- Python 3.11+
- The packages in `requirements.txt`

```bash
cd api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Run

```bash
cd api
uvicorn app.main:app --reload --port 8000
```

- API: <http://localhost:8000/api>
- Interactive docs: <http://localhost:8000/docs>
- Health check: <http://localhost:8000/api/health>

The database defaults to `api/data/jobtrack.db` and is created automatically
with the same demo data the UI used in local-storage mode.

If `../ui/dist` exists (run `npm --prefix ui run build`), the API also serves the
built UI at <http://localhost:8000/>. For UI development, run Vite on port 5173:
its `/api` requests are proxied to this server.

## Configuration

Copy `.env.example` if you want to override defaults. The app reads environment
variables directly; nothing loads `.env` automatically.

| Variable | Default | Purpose |
| --- | --- | --- |
| `JOBTRACK_DB_PATH` | `api/data/jobtrack.db` | SQLite file location. |
| `JOBTRACK_CORS_ORIGINS` | localhost 5173/4173 | Browser origins allowed by CORS. |
| `JOBTRACK_UI_DIST` | `ui/dist` | Optional built-UI directory to serve. |

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Health check. |
| `GET` | `/api/snapshot` | Applications, interviews, and offers in one response (contacts are listed separately). |
| `GET` | `/api/applications` | List applications. |
| `GET` | `/api/applications/{id}` | Fetch one application. |
| `POST` | `/api/applications` | Create an application. |
| `PATCH` | `/api/applications/{id}` | Partial update (including status). |
| `DELETE` | `/api/applications/{id}` | Delete an application, its attachments, and interviews. |
| `POST` | `/api/applications/{id}/attachments` | Upload a PDF (`multipart/form-data`, field `file`, max 1.5 MB). |
| `DELETE` | `/api/attachments/{id}` | Delete one attachment. |
| `GET` | `/api/interviews` | List interviews; optional `?applicationId=...`. |
| `GET` | `/api/interviews/{id}` | Fetch one interview. |
| `POST` | `/api/interviews` | Create an interview. |
| `PATCH` | `/api/interviews/{id}` | Partial update / mark complete. |
| `DELETE` | `/api/interviews/{id}` | Delete an interview. |
| `GET` | `/api/offers` | List offers; optional `?applicationId=...` and `?status=...`. |
| `GET` | `/api/offers/{id}` | Fetch one offer. |
| `POST` | `/api/offers` | Record an offer for an application. |
| `PATCH` | `/api/offers/{id}` | Partial update, including decision status and deadline. |
| `DELETE` | `/api/offers/{id}` | Delete an offer. |
| `GET` | `/api/contacts` | List contacts; optional `?applicationId=...`. |
| `GET` | `/api/contacts/{id}` | Fetch one contact. |
| `POST` | `/api/contacts` | Add a recruiter or hiring manager for an application. |
| `PATCH` | `/api/contacts/{id}` | Partial update of a contact. |
| `DELETE` | `/api/contacts/{id}` | Delete a contact. |
| `POST` | `/api/demo/reset` | Restore the demo snapshot. |
| `DELETE` | `/api/demo/data` | Delete all applications, interviews, and offers. |

JSON uses the same camelCase field names as `ui/src/types.ts`.

## Storage notes

- SQLite runs with foreign keys and WAL enabled. Deleting an application cascades to its interviews, attachments, and offer.
- Each application can have at most one offer. Offers track base salary, bonus, equity, received date, deadline, notes, and a decision status (`pending`, `negotiating`, `accepted`, `declined`, `expired`).
- Contacts are the recruiters and hiring managers tied to an application. Deleting an application cascades to its contacts, and contacts can be added, edited, or deleted independently.
- On startup, applications already in the `offer` stage are backfilled with a pending offer record once, and applications with contact details are backfilled into contacts once, so existing databases surface the new records without a demo reset.
- PDF uploads are stored as base64 data URLs in SQLite. That keeps local setup
  dependency-free; object storage can replace the `content` column later without changing the API shape.
- The database is seeded once. `POST /api/demo/reset` explicitly restores the
  demo data, and `DELETE /api/demo/data` removes everything; deleting all
  records does not reseed on restart.

## Tests

```bash
cd api
pip install -r requirements-dev.txt
pytest
```

Tests use a temporary SQLite file per test.
