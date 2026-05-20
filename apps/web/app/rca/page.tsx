"use client";

import { useState } from "react";
import { fetchJson } from "../../lib/api";

type RcaResult = {
  row_count: number;
  answer: string;
  thinking?: string;
};

export default function Rca() {
  const [question, setQuestion] = useState(
    "Kenapa Q-PPM line JKEI-A3 melonjak 4 hari lalu? Apa root cause-nya?"
  );
  const [line, setLine] = useState("JKEI-A3");
  const [days, setDays] = useState(14);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RcaResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function ask() {
    setBusy(true); setError(null); setResult(null);
    try {
      const res = await fetchJson<RcaResult>("/api/rca/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, line_filter: line || null, days })
      });
      setResult(res);
    } catch (e: any) {
      setError(e.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Root cause analysis · MiMo V2 Flash</h1>
      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Question</h2>
        <textarea value={question} onChange={(e) => setQuestion(e.target.value)} />
        <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
          <input type="text" placeholder="line filter (e.g. JKEI-A3)" value={line} onChange={(e) => setLine(e.target.value)} style={{ flex: 1 }} />
          <input type="text" placeholder="days back" value={days} onChange={(e) => setDays(Number(e.target.value) || 14)} style={{ width: 120 }} />
          <button className="primary" disabled={busy} onClick={ask}>{busy ? "Analyzing…" : "Ask"}</button>
        </div>
        {error && <p style={{ color: "var(--bad)" }}>{error}</p>}
      </div>

      {result && (
        <div className="card">
          <div className="kpi-label">{result.row_count} rows analyzed</div>
          <div style={{ marginTop: 12, whiteSpace: "pre-wrap" }}>{result.answer}</div>
          {result.thinking && (
            <details style={{ marginTop: 16 }}>
              <summary className="kpi-label">Thinking trace</summary>
              <pre style={{ whiteSpace: "pre-wrap" }}>{result.thinking}</pre>
            </details>
          )}
        </div>
      )}
    </>
  );
}
