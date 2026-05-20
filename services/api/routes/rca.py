"""Q-PPM root-cause analysis endpoint — MiMo V2 Flash backed."""
from __future__ import annotations

import csv
import io
import os
import sqlite3
from pathlib import Path

from fastapi import APIRouter
from pydantic import BaseModel

from mimo_clients import flash_rca

router = APIRouter()
DB_PATH = Path(os.environ.get("PABRIK_DB", "data/qppm.db"))


class RcaRequest(BaseModel):
    question: str
    line_filter: str | None = None
    days: int = 30


@router.post("/ask")
async def ask(req: RcaRequest) -> dict:
    where = ["detected_at >= date('now', ?)"]
    params: list = [f"-{req.days} days"]
    if req.line_filter:
        where.append("line_code = ?")
        params.append(req.line_filter)
    sql = f"""
        SELECT line_code, part_number, defect_type, severity, shift, detected_at, operator_id
        FROM defects
        WHERE {' AND '.join(where)}
        ORDER BY detected_at DESC
        LIMIT 500
    """
    with sqlite3.connect(DB_PATH) as conn:
        rows = conn.execute(sql, params).fetchall()
        cols = [d[0] for d in conn.execute(sql, params).description]

    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(cols)
    w.writerows(rows)

    rca = flash_rca(req.question, buf.getvalue())
    return {"row_count": len(rows), **rca}
