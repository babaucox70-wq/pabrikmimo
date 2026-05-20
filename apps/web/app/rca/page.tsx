"use client";

import { useEffect, useState } from "react";

type RcaResult = { row_count: number; answer: string };

export default function Rca() {
  const [question, setQuestion] = useState(
    "Kenapa Q-PPM line JKEI-A3 melonjak beberapa hari lalu? Apa root cause-nya?"
  );
  const [line, setLine] = useState("JKEI-A3");
  const [days, setDays] = useState(14);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RcaResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lines, setLines] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/dashboard").then((r) => r.json()).then((d) => setLines(d.lines || []));
  }, []);

  async function ask() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/rca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, line_filter: line || null, days }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setResult(data);
    } catch (e: any) {
      setError(e.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Root cause analysis · MiMo V2.5 Pro</h1>
      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Question</h2>
        <textarea value={question} onChange={(e) => setQuestion(e.target.value)} />
        <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
          <select
            value={line}
            onChange={(e) => setLine(e.target.value)}
            style={{ flex: 1, padding: "8px 10px", background: "var(--bg)", color: "var(--fg)", border: "1px solid var(--border)", borderRadius: 8 }}
          >
            <option value="">All lines</option>
            {lines.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={days}
            onChange={(e) => setDays(Number(e.target.value) || 14)}
            style={{ width: 120 }}
          />
          <button className="primary" disabled={busy} onClick={ask}>
            {busy ? "Analyzing…" : "Ask MiMo"}
          </button>
        </div>
        {error && <p style={{ color: "var(--bad)" }}>{error}</p>}
      </div>

      {result && (
        <div className="card">
          <div className="kpi-label">{result.row_count} defect rows analyzed</div>
          <div style={{ marginTop: 12, whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{result.answer}</div>
        </div>
      )}
    </>
  );
}
