import { NextRequest, NextResponse } from "next/server";
import { chat, parseJsonLoose } from "../../../lib/mimo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type DefectVerdict = {
  verdict: "PASS" | "FAIL" | "NEEDS_HUMAN";
  defects: Array<{
    type: string;
    location: string;
    severity: "low" | "medium" | "high" | "critical";
    notes: string;
  }>;
  confidence: number;
};

export async function POST(req: NextRequest) {
  const ct = req.headers.get("content-type") || "";
  if (!ct.includes("multipart/form-data") && !ct.includes("application/json")) {
    return NextResponse.json({ error: "expected multipart/form-data or json" }, { status: 400 });
  }

  let partB64: string;
  let refB64: string | null = null;
  let spec = "part_number: UNKNOWN\ncritical_features: clean edges, no cracks, no contamination";

  if (ct.includes("multipart/form-data")) {
    const fd = await req.formData();
    const part = fd.get("part") as File | null;
    if (!part) return NextResponse.json({ error: "part image required" }, { status: 400 });
    partB64 = Buffer.from(await part.arrayBuffer()).toString("base64");
    const ref = fd.get("reference") as File | null;
    if (ref) refB64 = Buffer.from(await ref.arrayBuffer()).toString("base64");
    const s = fd.get("spec");
    if (typeof s === "string" && s.trim()) spec = s;
  } else {
    const body = await req.json();
    if (!body.part_b64) return NextResponse.json({ error: "part_b64 required" }, { status: 400 });
    partB64 = body.part_b64;
    refB64 = body.reference_b64 || null;
    if (body.spec) spec = body.spec;
  }

  const content: any[] = [
    {
      type: "text",
      text:
        "You are an industrial QA inspector. Compare the part image " +
        (refB64 ? "(first) against the reference (second). " : "") +
        "Identify defects: burrs, cracks, surface anomalies, dimensional drift, missing features, contamination.\n\n" +
        "Return strict JSON ONLY (no prose, no fence):\n" +
        '{"verdict":"PASS"|"FAIL"|"NEEDS_HUMAN","defects":[{"type":str,"location":str,"severity":"low"|"medium"|"high"|"critical","notes":str}],"confidence":0.0-1.0}\n\n' +
        `Spec:\n${spec}`,
    },
    { type: "image_url", image_url: { url: `data:image/jpeg;base64,${partB64}` } },
  ];
  if (refB64) {
    content.push({ type: "image_url", image_url: { url: `data:image/jpeg;base64,${refB64}` } });
  }

  try {
    const result = await chat({
      model: "xmtp/mimo-v2-omni",
      messages: [{ role: "user", content }],
      max_tokens: 2048,
      temperature: 0.2,
      thinking: false,
    });
    const parsed = parseJsonLoose<DefectVerdict>(result.content);
    if (!parsed) {
      return NextResponse.json({
        verdict: "NEEDS_HUMAN",
        defects: [],
        confidence: 0,
        raw: result.content,
        usage: result.usage,
      });
    }
    return NextResponse.json({ ...parsed, usage: result.usage });
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message || e) }, { status: 502 });
  }
}
