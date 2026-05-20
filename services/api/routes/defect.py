"""Defect inspection endpoint — MiMo-VL backed."""
from __future__ import annotations

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from mimo_clients import vl_inspect

router = APIRouter()


@router.post("/inspect")
async def inspect(
    part: UploadFile = File(...),
    reference: UploadFile | None = File(None),
    spec: str = Form("part_number: UNKNOWN\ncritical_features: clean edges, no cracks"),
) -> dict:
    if not part.filename:
        raise HTTPException(400, "part image required")
    part_bytes = await part.read()
    ref_bytes = await reference.read() if reference else None
    result = vl_inspect(part_bytes, ref_bytes, spec)
    return result
