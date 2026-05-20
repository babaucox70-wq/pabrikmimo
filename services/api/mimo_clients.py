"""MiMo client wrappers used by the FastAPI backend."""
from __future__ import annotations

import base64
import io
import os
from typing import Any

from openai import OpenAI
from PIL import Image

MAX_DIM = 2048


def _client() -> OpenAI:
    api_key = os.environ.get("MIMO_API_KEY")
    if not api_key:
        raise RuntimeError("MIMO_API_KEY is not set")
    base_url = os.environ.get("MIMO_BASE_URL", "https://api.xiaomimimo.com/v1")
    return OpenAI(api_key=api_key, base_url=base_url)


def encode_image(data: bytes) -> str:
    img = Image.open(io.BytesIO(data))
    if img.mode != "RGB":
        img = img.convert("RGB")
    if max(img.size) > MAX_DIM:
        ratio = MAX_DIM / max(img.size)
        img = img.resize((int(img.width * ratio), int(img.height * ratio)))
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=88)
    return base64.b64encode(buf.getvalue()).decode()


def vl_inspect(part_jpeg: bytes, ref_jpeg: bytes | None, spec_text: str) -> dict[str, Any]:
    client = _client()
    content: list[dict[str, Any]] = [
        {
            "type": "text",
            "text": (
                "You are an industrial QA inspector. Compare the part image (first) "
                + ("against the reference (second). " if ref_jpeg else "")
                + "Identify defects: burrs, cracks, surface anomalies, dimensional drift, "
                "missing features, contamination.\n\n"
                "Return strict JSON ONLY:\n"
                "{\n"
                '  "verdict": "PASS"|"FAIL"|"NEEDS_HUMAN",\n'
                '  "defects": [{"type": str, "location": str, "severity": "low"|"medium"|"high"|"critical", "notes": str}],\n'
                '  "confidence": 0.0-1.0\n'
                "}\n\n"
                f"Spec:\n{spec_text}"
            ),
        },
        {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{encode_image(part_jpeg)}"}},
    ]
    if ref_jpeg:
        content.append(
            {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{encode_image(ref_jpeg)}"}}
        )

    completion = client.chat.completions.create(
        model="mimo-vl-7b-rl-2508",
        messages=[{"role": "user", "content": content}],
        max_tokens=2048,
        temperature=0.2,
    )
    raw = (completion.choices[0].message.content or "").strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
    import json as _json

    try:
        data = _json.loads(raw)
    except _json.JSONDecodeError:
        data = {"verdict": "NEEDS_HUMAN", "defects": [], "confidence": 0.0, "raw": raw}
    data["_usage"] = completion.usage.model_dump() if completion.usage else None
    return data


def flash_rca(question: str, table_dump: str) -> dict[str, Any]:
    client = _client()
    system = (
        "You are MiMo, a senior manufacturing quality engineer. Analyze the data "
        "and answer with: 1) a clear root-cause hypothesis, 2) a 5-Why chain, "
        "3) recommended corrective actions. Cite specific rows when possible."
    )
    user = f"Question: {question}\n\nData (CSV):\n{table_dump}"
    completion = client.chat.completions.create(
        model="mimo-v2-flash",
        messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
        max_tokens=4096,
        temperature=0.3,
    )
    msg = completion.choices[0].message
    return {
        "answer": msg.content or "",
        "thinking": getattr(msg, "reasoning_content", "") or "",
        "usage": completion.usage.model_dump() if completion.usage else None,
    }


def asr_transcribe(audio_bytes: bytes, filename: str, language: str = "id") -> dict[str, Any]:
    client = _client()
    file_obj = (filename, audio_bytes)
    result = client.audio.transcriptions.create(
        model="mimo-v2.5-asr",
        file=file_obj,
        response_format="verbose_json",
        language=language if language != "auto" else None,  # type: ignore
    )
    data = result if isinstance(result, dict) else result.model_dump()
    return data


def flash_extract_actions(transcript: str) -> list[dict[str, Any]]:
    client = _client()
    prompt = (
        "Extract action items from this Indonesian/English shift huddle transcript. "
        "Return JSON list: [{owner: str|null, action: str, due: str|null, priority: 'low'|'med'|'high'}].\n\n"
        f"Transcript:\n{transcript}"
    )
    completion = client.chat.completions.create(
        model="mimo-v2-flash",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=1024,
        temperature=0.2,
        extra_body={"thinking": {"enabled": False}},
    )
    raw = (completion.choices[0].message.content or "").strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
    import json as _json

    try:
        return _json.loads(raw)
    except _json.JSONDecodeError:
        return []


def tts_speak(text: str, voice: str = "茉莉") -> bytes:
    """Synthesize Bahasa Indonesia/EN text. Voice defaults to a calm female."""
    client = _client()
    completion = client.chat.completions.create(
        model="mimo-v2.5-tts",
        messages=[{"role": "assistant", "content": text}],
        audio={"format": "wav", "voice": voice},
    )
    audio = completion.choices[0].message.audio
    if audio is None or not getattr(audio, "data", None):
        raise RuntimeError("TTS returned no audio")
    return base64.b64decode(audio.data)
