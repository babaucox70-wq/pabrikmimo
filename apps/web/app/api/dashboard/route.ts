import { NextResponse } from "next/server";
import data from "../../../data-synthetic.json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Defect = {
  id: number;
  line_code: string;
  part_number: string;
  defect_type: string;
  severity: number;
  shift: string;
  detected_at: string;
  operator_id: string;
};
type Run = {
  id: number;
  line_code: string;
  part_number: string;
  started_at: string;
  ended_at: string;
  units_produced: number;
};

export async function GET() {
  const defects = (data as any).defects as Defect[];
  const runs = (data as any).production_runs as Run[];

  const now = new Date(defects[0].detected_at);
  const cutoff24h = new Date(now.getTime() - 24 * 3600_000);
  const cutoff7d = new Date(now.getTime() - 7 * 86400_000);
  const cutoff14d = new Date(now.getTime() - 14 * 86400_000);

  const last24 = defects.filter((d) => new Date(d.detected_at) >= cutoff24h);
  const critical24 = last24.filter((d) => d.severity >= 4).length;

  // PPM today vs yesterday (last 24h vs prior 24h)
  const cutoffPrev = new Date(now.getTime() - 48 * 3600_000);
  const prev24 = defects.filter(
    (d) => new Date(d.detected_at) >= cutoffPrev && new Date(d.detected_at) < cutoff24h
  );
  const units24 = runs
    .filter((r) => new Date(r.started_at) >= cutoff24h)
    .reduce((s, r) => s + r.units_produced, 0);
  const unitsPrev = runs
    .filter((r) => new Date(r.started_at) >= cutoffPrev && new Date(r.started_at) < cutoff24h)
    .reduce((s, r) => s + r.units_produced, 0);
  const ppmToday = units24 > 0 ? Math.round((last24.length / units24) * 1_000_000) : 0;
  const ppmPrev = unitsPrev > 0 ? Math.round((prev24.length / unitsPrev) * 1_000_000) : 0;

  // Lines and their health
  const lines = Array.from(new Set(defects.map((d) => d.line_code))).sort();
  const lineHealth: Record<string, number> = {};
  for (const line of lines) {
    const lineDefects = last24.filter((d) => d.line_code === line);
    const lineUnits = runs
      .filter((r) => r.line_code === line && new Date(r.started_at) >= cutoff24h)
      .reduce((s, r) => s + r.units_produced, 0);
    lineHealth[line] = lineUnits > 0 ? Math.round((lineDefects.length / lineUnits) * 1_000_000) : 0;
  }
  const linesOk = Object.values(lineHealth).filter((p) => p < 200).length;
  const worstLine = Object.entries(lineHealth).sort((a, b) => b[1] - a[1])[0];

  // 14-day Q-PPM trend by line
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (13 - i));
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const trendByLine: Record<string, number[]> = {};
  for (const line of lines) {
    trendByLine[line] = days.map((day) => {
      const dayEnd = new Date(day.getTime() + 86400_000);
      const dDef = defects.filter(
        (d) =>
          d.line_code === line &&
          new Date(d.detected_at) >= day &&
          new Date(d.detected_at) < dayEnd
      ).length;
      const dUnits = runs
        .filter(
          (r) =>
            r.line_code === line &&
            new Date(r.started_at) >= day &&
            new Date(r.started_at) < dayEnd
        )
        .reduce((s, r) => s + r.units_produced, 0);
      return dUnits > 0 ? Math.round((dDef / dUnits) * 1_000_000) : 0;
    });
  }

  // Defects by type, last 7d
  const last7 = defects.filter((d) => new Date(d.detected_at) >= cutoff7d);
  const byType: Record<string, number> = {};
  for (const d of last7) byType[d.defect_type] = (byType[d.defect_type] || 0) + 1;
  const defectByType = Object.entries(byType).sort((a, b) => b[1] - a[1]);

  // Defects by shift, last 7d
  const byShift: Record<string, number> = { morning: 0, afternoon: 0, night: 0 };
  for (const d of last7) byShift[d.shift] = (byShift[d.shift] || 0) + 1;

  return NextResponse.json({
    kpi: {
      ppm_today: ppmToday,
      ppm_delta: ppmToday - ppmPrev,
      defects_24h: last24.length,
      lines_count: lines.length,
      critical_24h: critical24,
      lines_ok: linesOk,
      worst_line: worstLine ? { line: worstLine[0], ppm: worstLine[1] } : null,
    },
    trend: {
      days: days.map((d) => d.toISOString().slice(5, 10)),
      lines: trendByLine,
    },
    defectByType: { labels: defectByType.map((x) => x[0]), values: defectByType.map((x) => x[1]) },
    byShift: { labels: Object.keys(byShift), values: Object.values(byShift) },
    lines,
  });
}
