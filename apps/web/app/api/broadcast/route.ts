import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TEMPLATES: Record<string, string> = {
  info: "Perhatian semua, ini pengumuman rutin dari supervisor kualitas. {message}",
  warning: "Perhatian. Terdeteksi {defect} di line {line}. Mohon dicek segera.",
  stop_line: "Hentikan produksi line {line}. Defect {defect} terdeteksi pada level kritis. Tunggu instruksi lebih lanjut.",
};

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const template = (body.template as keyof typeof TEMPLATES) || "warning";
  const tmpl = TEMPLATES[template] || TEMPLATES.info;
  const text = tmpl
    .replace("{line}", body.line || "—")
    .replace("{defect}", body.defect || "—")
    .replace("{message}", body.message || "");

  // Forward to 9router TTS endpoint (Gemini-backed for now; MiMo TTS available
  // via /v1/chat/completions with audio response in some configs).
  const ttsUrl = (process.env.NINEROUTER_URL || "https://rsf27uf.abc-tunnel.us") + "/v1/audio/speech";
  try {
    const r = await fetch(ttsUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.NINEROUTER_KEY || ""}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gemini/gemini-2.5-flash-preview-tts",
        input: text,
        voice: "Kore",
        response_format: "mp3",
      }),
    });
    if (!r.ok) {
      const err = await r.text();
      // Fall back: return text-only for the UI to show
      return NextResponse.json({
        text,
        audio_base64: null,
        format: null,
        warning: `TTS upstream ${r.status}: ${err.slice(0, 160)}`,
      });
    }
    const buf = Buffer.from(await r.arrayBuffer());
    return NextResponse.json({
      text,
      audio_base64: buf.toString("base64"),
      format: "mp3",
    });
  } catch (e: any) {
    return NextResponse.json({ text, audio_base64: null, format: null, warning: String(e.message || e) });
  }
}
