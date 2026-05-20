"""PabrikMiMo FastAPI backend."""
from __future__ import annotations

import os
import sqlite3
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes import broadcast, defect, rca, transcribe

DB_PATH = Path(os.environ.get("PABRIK_DB", "data/qppm.db"))


@asynccontextmanager
async def lifespan(app: FastAPI):
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    schema = (Path(__file__).parent.parent.parent / "data" / "schema.sql").read_text()
    with sqlite3.connect(DB_PATH) as conn:
        conn.executescript(schema)
    yield


app = FastAPI(title="PabrikMiMo API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(defect.router, prefix="/api/defect", tags=["defect"])
app.include_router(rca.router, prefix="/api/rca", tags=["rca"])
app.include_router(transcribe.router, prefix="/api/transcribe", tags=["transcribe"])
app.include_router(broadcast.router, prefix="/api/broadcast", tags=["broadcast"])


@app.get("/healthz")
async def healthz() -> dict:
    return {"status": "ok"}
