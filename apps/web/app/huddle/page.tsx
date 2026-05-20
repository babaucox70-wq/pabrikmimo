"use client";

import { useState } from "react";

type Action = { owner: string | null; action: string; due: string | null; priority: "low" | "med" | "high" };
type Result = { text: string; actions: Action[] };

const SAMPLE = `Selamat pagi semua. Hari ini fokus kita line JKEI-A3 yang Q-PPM-nya naik 4 hari belakangan. Pak Budi, tolong cek mold cooling temperature shift pagi sebelum start. Bu Sari, koordinasi sama operator A3 untuk reduce cycle time 2 detik dulu sampai we troubleshoot. Quality team siap-siap audit Friday besok. Yang penting: jangan hold parts kalau belum ada decision dari supervisor. Ada pertanyaan?`;

export default function Huddle() {
  const [audio, setAudio] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      let res: Response;
      if (audio) {
        const fd = new FormData();
        fd.append("audio", audio);
        res = await fetch("/api/transcribe", { method: "POST", body: fd });
      } else if (text.trim()) {
        res = await fetch("/api/transcribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
      } else {
        setError("Provide an audio file or paste a transcript.");
        setBusy(false);
        return;
      }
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
      <h1>Shift huddle · MiMo V2.5 Pro</h1>
      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Option A — upload audio</h2>
        <input type="file" accept="audio/*" onChange={(e) => setAudio(e.target.files?.[0] ?? null)} />
        <h2 style={{ marginTop: 16 }}>Option B — paste transcript</h2>
        <textarea
          placeholder="Paste a Bahasa Indonesia / English shift huddle transcript…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div style={{ marginTop: 8 }}>
          <button
            type="button"
            className="primary"
            style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--muted)" }}
            onClick={() => setText(SAMPLE)}
          >
            Load sample transcript
          </button>
        </div>
        <div style={{ marginTop: 12 }}>
          <button className="primary" disabled={busy} onClick={run}>
            {busy ? "Processing…" : "Extract action items"}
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
            {result.actions.length === 0 && <p style={{ color: "var(--muted)" }}>No clear actions extracted.</p>}
            <ul>
              {result.actions.map((a, i) => (
                <li key={i} style={{ marginBottom: 10 }}>
                  <strong>{a.action}</strong>
                  <div className="kpi-label">
                    owner: {a.owner ?? "—"} · due: {a.due ?? "—"} · priority:{" "}
                    <span
                      style={{
                        color:
                          a.priority === "high"
                            ? "var(--bad)"
                            : a.priority === "med"
                            ? "var(--warn)"
                            : "var(--muted)",
                      }}
                    >
                      {a.priority}
                    </span>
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
