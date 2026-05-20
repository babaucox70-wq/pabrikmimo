import { NextRequest, NextResponse } from "next/server";
import data from "../../../data-synthetic.json";
import { chat } from "../../../lib/mimo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Defect = {
  line_code: string;
  part_number: string;
  defect_type: string;
  severity: number;
  shift: string;
  detected_at: string;
};

export async function POST(req: NextRequest) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }
  const question: string = body.question || "Analyze recent defect spikes and propose root causes.";
  const lineFilter: string | null = body.line_filter || null;
  const days: number = body.days || 14;

  const defects = (data as any).defects as Defect[];
  const cutoff = new Date(defects[0].detected_at);
  cutoff.setDate(cutoff.getDate() - days);

  const filtered = defects
    .filter((d) => new Date(d.detected_at) >= cutoff)
    .filter((d) => !lineFilter || d.line_code === lineFilter)
    .slice(0, 400);

  if (filtered.length === 0) {
    return NextResponse.json({
      row_count: 0,
      answer: "Tidak ada data defect untuk filter yang diminta.",
    });
  }

  // Build CSV (no operator_id — privacy)
  const header = "line_code,part_number,defect_type,severity,shift,detected_at";
  const rows = filtered.map(
    (d) => `${d.line_code},${d.part_number},${d.defect_type},${d.severity},${d.shift},${d.detected_at}`
  );
  const csv = [header, ...rows].join("\n");

  const system =
    "You are MiMo, a senior manufacturing quality engineer. Analyze the data and respond in Indonesian with: " +
    "1) Hipotesis root cause yang jelas, 2) 5-Why chain (5 langkah), 3) Corrective actions yang konkret. " +
    "Cite line/part/shift specifics from the data.";
  const user = `Pertanyaan: ${question}\n\nData defect (CSV, ${filtered.length} rows):\n${csv}`;

  try {
    const result = await chat({
      model: "xmtp/mimo-v2.5-pro",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      max_tokens: 6000,
      temperature: 0.3,
      thinking: false,
    });
    return NextResponse.json({
      row_count: filtered.length,
      answer: result.content,
      usage: result.usage,
    });
  } catch (e: any) {
    return NextResponse.json({ error: String(e.message || e) }, { status: 502 });
  }
}
