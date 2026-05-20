"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const ReactECharts = dynamic(() => import("echarts-for-react"), { ssr: false });

type DashboardData = {
  kpi: {
    ppm_today: number;
    ppm_delta: number;
    defects_24h: number;
    lines_count: number;
    critical_24h: number;
    lines_ok: number;
    worst_line: { line: string; ppm: number } | null;
  };
  trend: { days: string[]; lines: Record<string, number[]> };
  defectByType: { labels: string[]; values: number[] };
  byShift: { labels: string[]; values: number[] };
  lines: string[];
};

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then(setData)
      .catch((e) => setError(String(e)));
  }, []);

  if (error) return <p style={{ color: "var(--bad)" }}>Error: {error}</p>;
  if (!data) return <p style={{ color: "var(--muted)" }}>Loading dashboard…</p>;

  const { kpi, trend, defectByType, byShift } = data;

  const trendOption = {
    title: { text: "Q-PPM trend (last 14 days)", textStyle: { color: "#e6edf3", fontSize: 14 } },
    tooltip: { trigger: "axis" },
    legend: { textStyle: { color: "#8b949e" } },
    grid: { left: 50, right: 20, top: 60, bottom: 40 },
    xAxis: { type: "category", data: trend.days, axisLabel: { color: "#8b949e" } },
    yAxis: { type: "value", axisLabel: { color: "#8b949e" } },
    series: Object.entries(trend.lines).map(([line, values]) => ({
      name: line,
      type: "line",
      data: values,
      smooth: true,
      lineStyle: line === "JKEI-A3" ? { color: "#f85149" } : undefined,
    })),
  };

  const defectByTypeOption = {
    title: { text: "Defects by type (7d)", textStyle: { color: "#e6edf3", fontSize: 14 } },
    tooltip: { trigger: "axis" },
    grid: { left: 50, right: 20, top: 50, bottom: 30 },
    xAxis: { type: "category", data: defectByType.labels, axisLabel: { color: "#8b949e" } },
    yAxis: { type: "value", axisLabel: { color: "#8b949e" } },
    series: [{ type: "bar", data: defectByType.values, itemStyle: { color: "#ff6900" } }],
  };

  const shiftOption = {
    title: { text: "Defects by shift (7d)", textStyle: { color: "#e6edf3", fontSize: 14 } },
    tooltip: { trigger: "item" },
    series: [
      {
        type: "pie",
        radius: ["40%", "65%"],
        label: { color: "#e6edf3" },
        data: byShift.labels.map((label, i) => ({ name: label, value: byShift.values[i] })),
      },
    ],
  };

  const deltaSign = kpi.ppm_delta > 0 ? "↗" : kpi.ppm_delta < 0 ? "↘" : "→";
  const deltaColor =
    kpi.ppm_delta > 0 ? "var(--bad)" : kpi.ppm_delta < 0 ? "var(--ok)" : "var(--muted)";

  return (
    <>
      <h1>Dashboard</h1>
      <div className="grid kpi">
        <div className="card">
          <div className="kpi-label">Q-PPM (24h)</div>
          <div className="kpi-value">{kpi.ppm_today.toLocaleString()}</div>
          <div className="kpi-label" style={{ color: deltaColor }}>
            {deltaSign} {Math.abs(kpi.ppm_delta).toLocaleString()} vs prior 24h
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Defects (24h)</div>
          <div className="kpi-value">{kpi.defects_24h}</div>
          <div className="kpi-label">across {kpi.lines_count} lines</div>
        </div>
        <div className="card">
          <div className="kpi-label">Critical (24h)</div>
          <div className="kpi-value" style={{ color: kpi.critical_24h > 0 ? "var(--bad)" : "var(--ok)" }}>
            {kpi.critical_24h}
          </div>
          <div className="kpi-label">severity ≥ 4</div>
        </div>
        <div className="card">
          <div className="kpi-label">Lines OK</div>
          <div className="kpi-value">
            {kpi.lines_ok} / {kpi.lines_count}
          </div>
          <div className="kpi-label">{kpi.worst_line ? `${kpi.worst_line.line} @ ${kpi.worst_line.ppm} PPM` : "all green"}</div>
        </div>
      </div>
      <div className="grid charts">
        <div className="card" style={{ gridColumn: "span 2" }}>
          <ReactECharts option={trendOption} style={{ height: 320 }} theme="dark" />
        </div>
        <div className="card">
          <ReactECharts option={shiftOption} style={{ height: 320 }} theme="dark" />
        </div>
        <div className="card" style={{ gridColumn: "span 3" }}>
          <ReactECharts option={defectByTypeOption} style={{ height: 280 }} theme="dark" />
        </div>
      </div>
    </>
  );
}
