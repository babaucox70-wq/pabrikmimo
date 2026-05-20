"""Audio transcription + action-item extraction — MiMo ASR + Flash."""
from __future__ import annotations

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from mimo_clients import asr_transcribe, flash_extract_actions

router = APIRouter()


@router.post("/")
async def transcribe(
    audio: UploadFile = File(...),
    language: str = Form("id"),
    extract_actions: bool = Form(True),
) -> dict:
    if not audio.filename:
        raise HTTPException(400, "audio file required")
    data = await audio.read()
    asr = asr_transcribe(data, audio.filename, language=language)
    text = asr.get("text", "")
    actions: list[dict] = []
    if extract_actions and text:
        actions = flash_extract_actions(text)
    return {
        "text": text,
        "segments": asr.get("segments", []),
        "duration": asr.get("duration"),
        "actions": actions,
    }
