"use client";

import { useState } from "react";
import { postForm } from "../../lib/api";

type Defect = {
  type: string;
  location: string;
  severity: "low" | "medium" | "high" | "critical";
  notes: string;
};
type Verdict = {
  verdict: "PASS" | "FAIL" | "NEEDS_HUMAN";
  defects: Defect[];
  confidence: number;
};

export default function Defects() {
  const [part, setPart] = useState<File | null>(null);
  const [reference, setReference] = useState<File | null>(null);
  const [spec, setSpec] = useState(
    "part_number: PRT-1003\ncritical_features:\n  - clean edges, no burrs > 0.1mm\n  - no surface cracks\n  - hole_diameter: 5.0 ± 0.1mm"
  );
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Verdict | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function inspect() {
    if (!part) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("part", part);
      if (reference) fd.append("reference", reference);
      fd.append("spec", spec);
      const res = await postForm<Verdict>("/api/defect/inspect", fd);
      setResult(res);
    } catch (e: any) {
      setError(e.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Defect inspection · MiMo-VL</h1>
      <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div className="card">
          <h2>Part image</h2>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setPart(e.target.files?.[0] ?? null)}
          />
          <h2 style={{ marginTop: 16 }}>Reference (optional)</h2>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setReference(e.target.files?.[0] ?? null)}
          />
          <h2 style={{ marginTop: 16 }}>Spec</h2>
          <textarea value={spec} onChange={(e) => setSpec(e.target.value)} />
          <div style={{ marginTop: 12 }}>
            <button className="primary" disabled={!part || busy} onClick={inspect}>
              {busy ? "Inspecting…" : "Run inspection"}
            </button>
          </div>
          {error && (
            <p style={{ color: "var(--bad)", marginTop: 12 }}>{error}</p>
          )}
        </div>

        <div className="card">
          <h2>Result</h2>
          {!result && <p style={{ color: "var(--muted)" }}>Upload a part image and click Run.</p>}
          {result && (
            <>
              <div style={{ display: "flex", gap: 16, alignItems: "baseline" }}>
                <div style={{ fontSize: 28, fontWeight: 700, color:
                  result.verdict === "PASS" ? "var(--ok)" :
                  result.verdict === "FAIL" ? "var(--bad)" : "var(--warn)"
                }}>
                  {result.verdict}
                </div>
                <div className="kpi-label">confidence {(result.confidence * 100).toFixed(0)}%</div>
              </div>
              {result.defects.length > 0 ? (
                <ul style={{ marginTop: 12 }}>
                  {result.defects.map((d, i) => (
                    <li key={i} style={{ marginBottom: 6 }}>
                      <strong>{d.type}</strong> · {d.location} · <span style={{ color:
                        d.severity === "critical" ? "var(--bad)" :
                        d.severity === "high" ? "var(--bad)" :
                        d.severity === "medium" ? "var(--warn)" : "var(--muted)"
                      }}>{d.severity}</span>
                      <div className="kpi-label">{d.notes}</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ color: "var(--ok)" }}>No defects detected.</p>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
