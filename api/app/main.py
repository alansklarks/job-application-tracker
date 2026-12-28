"""JobTrack FastAPI application.

Run from the ``api`` directory:

    uvicorn app.main:app --reload --port 8000

The UI dev server proxies ``/api`` to this service. When ``ui/dist`` exists,
this app also serves the built single-page UI at ``/``.
"""

from __future__ import annotations

import os
import sqlite3
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncIterator

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .database import API_DIR, get_db, init_db
from .models import Snapshot
from .repository import clear_demo_data, reset_demo_data, snapshot
from .routers import applications, attachments, contacts, interviews, offers

DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]


def _cors_origins() -> list[str]:
    configured = os.environ.get("JOBTRACK_CORS_ORIGINS")
    if not configured:
        return DEFAULT_CORS_ORIGINS
    origins = [origin.strip() for origin in configured.split(",") if origin.strip()]
    return origins or DEFAULT_CORS_ORIGINS


def _ui_dist() -> Path:
    configured = os.environ.get("JOBTRACK_UI_DIST")
    if configured:
        return Path(configured).expanduser().resolve()
    return (API_DIR.parent / "ui" / "dist").resolve()


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    init_db()
    yield


app = FastAPI(
    title="JobTrack API",
    description="Local-first job application tracker API backed by SQLite.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(applications.router, prefix="/api")
app.include_router(contacts.router, prefix="/api")
app.include_router(interviews.router, prefix="/api")
app.include_router(offers.router, prefix="/api")
app.include_router(attachments.router, prefix="/api")


@app.exception_handler(sqlite3.IntegrityError)
async def handle_integrity_error(_request, exc: sqlite3.IntegrityError) -> JSONResponse:
    return JSONResponse(
        status_code=409,
        content={"detail": f"The request conflicts with stored data: {exc}"},
    )


@app.get("/api/health", tags=["meta"])
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/snapshot", response_model=Snapshot, tags=["meta"])
def get_snapshot(db: sqlite3.Connection = Depends(get_db)) -> Snapshot:
    """Return applications, interviews, and offers in one round trip."""
    return snapshot(db)


@app.post("/api/demo/reset", response_model=Snapshot, tags=["meta"])
def reset_demo(db: sqlite3.Connection = Depends(get_db)) -> Snapshot:
    """Restore the seeded demo applications, interviews, and offers."""
    return reset_demo_data(db)


@app.post("/api/reset", response_model=Snapshot, include_in_schema=False)
def reset_demo_alias(db: sqlite3.Connection = Depends(get_db)) -> Snapshot:
    return reset_demo_data(db)


@app.delete("/api/demo/data", response_model=Snapshot, tags=["meta"])
def delete_demo_data(db: sqlite3.Connection = Depends(get_db)) -> Snapshot:
    """Delete every application, interview, and offer without reseeding."""
    return clear_demo_data(db)


ui_dist = _ui_dist()
ui_index = ui_dist / "index.html"
ui_assets = ui_dist / "assets"

if ui_assets.is_dir():
    app.mount("/assets", StaticFiles(directory=ui_assets), name="ui-assets")


@app.get("/", include_in_schema=False)
def index():
    if ui_index.is_file():
        return FileResponse(ui_index)
    return {
        "name": "JobTrack API",
        "docs": "/docs",
        "ui": "Run `npm --prefix ui run build`, or use the Vite dev server on port 5173.",
    }


if ui_index.is_file():

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_ui(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="Not found")

        if full_path:
            candidate = (ui_dist / full_path).resolve()
            try:
                candidate.relative_to(ui_dist)
            except ValueError as exc:
                raise HTTPException(status_code=404, detail="Not found") from exc
            if candidate.is_file():
                return FileResponse(candidate)

        return FileResponse(ui_index)
