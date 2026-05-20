import { NextRequest, NextResponse } from "next/server";
import { chat, parseJsonLoose } from "../../../lib/mimo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Action = {
  owner: string | null;
  action: string;
  due: string | null;
  priority: "low" | "med" | "high";
};

/**
 * Demo-friendly transcribe endpoint.
 * In production, route audio to a real STT (Gemini-backed via 9router or
 * a dedicated MiMo ASR endpoint). For the Vercel demo we accept either:
 *   - audio file (uses Gemini STT via 9router as a fallback)
 *   - or a "text" form field directly, so users can paste an Indonesian
 *     huddle transcript and see the action-item extraction immediately.
 */
export async function POST(req: NextRequest) {
  const ct = req.headers.get("content-type") || "";
  let transcript = "";

  if (ct.includes("application/json")) {
    const body = await req.json();
    transcript = body.text || "";
  } else if (ct.includes("multipart/form-data")) {
    const fd = await req.formData();
    const txt = fd.get("text");
    if (typeof txt === "string" && txt.trim()) {
      transcript = txt;
    } else {
      const audio = fd.get("audio") as File | null;
      if (audio) {
        // Forward to 9router STT endpoint
        const url = (process.env.NINEROUTER_URL || "https://rsf27uf.abc-tunnel.us") + "/v1/audio/transcriptions";
        const upstream = new FormData();
        upstream.append("file", audio);
        upstream.append("model", "gemini/gemini-2.5-flash");
        upstream.append("language", "id");
        const r = await fetch(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.NINEROUTER_KEY || ""}` },
          body: upstream,
        });
        if (!r.ok) {
          const err = await r.text();
          return NextResponse.json({ error: `STT ${r.status}: ${err.slice(0, 200)}` }, { status: 502 });
        }
        const data = await r.json();
        transcript = data.text || "";
      }
    }
  }

  if (!transcript) {
    return NextResponse.json({ error: "provide 'text' or 'audio'" }, { status: 400 });
  }

  // Action extraction via MiMo
  try {
    const result = await chat({
      model: "xmtp/mimo-v2.5-pro",
      messages: [
        {
          role: "user",
          content:
            "Extract action items from this Indonesian/English shift huddle transcript. " +
            'Return strict JSON ONLY: {"actions":[{"owner":str|null,"action":str,"due":str|null,"priority":"low"|"med"|"high"}]}\n\n' +
            `Transcript:\n${transcript}`,
        },
      ],
      max_tokens: 2048,
      temperature: 0.2,
      thinking: false,
    });
    const parsed = parseJsonLoose<{ actions: Action[] }>(result.content);
    return NextResponse.json({
      text: transcript,
      actions: parsed?.actions || [],
      usage: result.usage,
    });
  } catch (e: any) {
    return NextResponse.json({ text: transcript, actions: [], error: String(e.message || e) });
  }
}
