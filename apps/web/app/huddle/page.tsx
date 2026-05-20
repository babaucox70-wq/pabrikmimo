"use client";

import { useState } from "react";
import { postForm } from "../../lib/api";

type Action = { owner: string | null; action: string; due: string | null; priority: "low" | "med" | "high" };
type Result = { text: string; segments?: any[]; duration?: number; actions: Action[] };

export default function Huddle() {
  const [audio, setAudio] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function transcribe() {
    if (!audio) return;
    setBusy(true); setError(null); setResult(null);
    try {
      const fd = new FormData();
      fd.append("audio", audio);
      fd.append("language", "id");
      fd.append("extract_actions", "true");
      const res = await postForm<Result>("/api/transcribe/", fd);
      setResult(res);
    } catch (e: any) {
      setError(e.message || String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Shift huddle · MiMo ASR + Flash</h1>
      <div className="card" style={{ marginBottom: 16 }}>
        <input type="file" accept="audio/*" onChange={(e) => setAudio(e.target.files?.[0] ?? null)} />
        <div style={{ marginTop: 12 }}>
          <button className="primary" disabled={!audio || busy} onClick={transcribe}>
            {busy ? "Transcribing…" : "Transcribe & extract actions"}
          </button>
        </div>
        {error && <p style={{ color: "var(--bad)" }}>{error}</p>}
      </div>

      {result && (
        <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div className="card">
            <h2>Transcript</h2>
            <div style={{ whiteSpace: "pre-wrap" }}>{result.text}</div>
          </div>
          <div className="card">
            <h2>Action items ({result.actions.length})</h2>
            {result.actions.length === 0 && <p style={{ color: "var(--muted)" }}>No clear actions.</p>}
            <ul>
              {result.actions.map((a, i) => (
                <li key={i} style={{ marginBottom: 8 }}>
                  <strong>{a.action}</strong>
                  <div className="kpi-label">
                    owner: {a.owner ?? "—"} · due: {a.due ?? "—"} · priority: <span style={{
                      color: a.priority === "high" ? "var(--bad)" : a.priority === "med" ? "var(--warn)" : "var(--muted)"
                    }}>{a.priority}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
