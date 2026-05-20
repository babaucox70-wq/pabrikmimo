"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const ReactECharts = dynamic(() => import("echarts-for-react"), { ssr: false });

type Kpi = { label: string; value: string; sub?: string };

export default function Dashboard() {
  const [kpis] = useState<Kpi[]>([
    { label: "Q-PPM (today)", value: "172", sub: "↘ 24 vs yesterday" },
    { label: "Defects (24h)", value: "38", sub: "5 lines" },
    { label: "Critical defects", value: "3", sub: "needs review" },
    { label: "Lines OK", value: "4 / 5", sub: "JKEI-A3 spike" }
  ]);

  const trend = {
    title: { text: "Q-PPM trend (last 14 days)", textStyle: { color: "#e6edf3", fontSize: 14 } },
    tooltip: { trigger: "axis" },
    legend: { textStyle: { color: "#8b949e" } },
    grid: { left: 40, right: 20, top: 50, bottom: 30 },
    xAxis: { type: "category", data: Array.from({ length: 14 }, (_, i) => `D-${13 - i}`), axisLabel: { color: "#8b949e" } },
    yAxis: { type: "value", axisLabel: { color: "#8b949e" } },
    series: [
      { name: "JKEI-A1", type: "line", data: [78, 82, 75, 80, 88, 76, 70, 72, 79, 84, 80, 77, 81, 75], smooth: true },
      { name: "JKEI-A3", type: "line", data: [310, 322, 305, 480, 475, 470, 360, 340, 330, 318, 312, 308, 315, 320], smooth: true, lineStyle: { color: "#f85149" } },
      { name: "EPSON-B1", type: "line", data: [88, 90, 92, 86, 89, 95, 84, 90, 87, 92, 88, 85, 91, 90], smooth: true }
    ]
  };

  const defectByType = {
    title: { text: "Defects by type (7d)", textStyle: { color: "#e6edf3", fontSize: 14 } },
    tooltip: { trigger: "axis" },
    grid: { left: 40, right: 20, top: 50, bottom: 30 },
    xAxis: { type: "category", data: ["surface", "burr", "dimension", "crack", "missing", "contam."], axisLabel: { color: "#8b949e" } },
    yAxis: { type: "value", axisLabel: { color: "#8b949e" } },
    series: [{ type: "bar", data: [62, 48, 31, 18, 12, 9], itemStyle: { color: "#ff6900" } }]
  };

  const shiftMix = {
    title: { text: "Defects by shift (7d)", textStyle: { color: "#e6edf3", fontSize: 14 } },
    tooltip: { trigger: "item" },
    series: [
      {
        type: "pie",
        radius: ["40%", "65%"],
        label: { color: "#e6edf3" },
        data: [
          { name: "morning", value: 58 },
          { name: "afternoon", value: 71 },
          { name: "night", value: 51 }
        ]
      }
    ]
  };

  return (
    <>
      <h1>Dashboard</h1>
      <div className="grid kpi">
        {kpis.map((k) => (
          <div className="card" key={k.label}>
            <div className="kpi-label">{k.label}</div>
            <div className="kpi-value">{k.value}</div>
            <div className="kpi-label">{k.sub}</div>
          </div>
        ))}
      </div>
      <div className="grid charts">
        <div className="card" style={{ gridColumn: "span 2" }}>
          <ReactECharts option={trend} style={{ height: 320 }} theme="dark" />
        </div>
        <div className="card">
          <ReactECharts option={shiftMix} style={{ height: 320 }} theme="dark" />
        </div>
        <div className="card" style={{ gridColumn: "span 3" }}>
          <ReactECharts option={defectByType} style={{ height: 280 }} theme="dark" />
        </div>
      </div>
    </>
  );
}
