"""Broadcast TTS endpoint — MiMo TTS for floor PA alerts."""
from __future__ import annotations

import base64

from fastapi import APIRouter
from pydantic import BaseModel

from mimo_clients import tts_speak

router = APIRouter()

TEMPLATES = {
    "info": "Perhatian semua, ini adalah pengumuman rutin dari supervisor kualitas. {message}",
    "warning": "Perhatian. Terdeteksi {defect} di line {line}. Mohon dicek segera.",
    "stop_line": "Hentikan produksi line {line}. Defect {defect} terdeteksi pada level kritis. Tunggu instruksi lebih lanjut.",
}


class BroadcastRequest(BaseModel):
    template: str = "warning"
    line: str = ""
    defect: str = ""
    message: str = ""
    voice: str = "茉莉"


@router.post("/")
async def broadcast(req: BroadcastRequest) -> dict:
    tmpl = TEMPLATES.get(req.template, TEMPLATES["info"])
    text = tmpl.format(line=req.line or "—", defect=req.defect or "—", message=req.message)
    audio = tts_speak(text, voice=req.voice)
    return {
        "text": text,
        "audio_base64": base64.b64encode(audio).decode(),
        "format": "wav",
    }
