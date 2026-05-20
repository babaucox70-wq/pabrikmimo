<div align="center">
  <h1>🏭 PabrikMiMo</h1>
  <p><strong>Industrial Q-PPM co-pilot powered end-to-end by Xiaomi MiMo V2.5.</strong></p>
  <p>Defect detection, root-cause analysis, shift-meeting transcription, and Indonesian voice broadcast — for SME manufacturing in Southeast Asia.</p>
  <p><a href="https://pabrikmimo.vercel.app"><strong>🌐 Live demo →</strong></a></p>
</div>

---

## TL;DR

A web-based Quality co-pilot for an injection-molding plant in Indonesia. Every AI feature is powered by a different model in the **Xiaomi MiMo V2.5** lineup:

| Use case | MiMo model |
| --- | --- |
| Defect photo classification | **MiMo-VL-7B-RL-2508** (vision) |
| Root-cause analysis from Q-PPM history | **MiMo-V2-Flash** (309B reasoning) |
| Morning shift huddle transcription | **MiMo-V2.5-ASR** (multi-language ASR) |
| Indonesian floor-broadcast alerts | **MiMo-V2.5-TTS** (voice synthesis) |

PabrikMiMo is built for **real Indonesian SME plants** that already have basic ERP/MES but no AI. It plugs into existing data, adds vision + voice on top, and gives shop-floor supervisors a single dashboard.

> Submitted to the [Xiaomi MiMo Orbit 100T Token Creator Program](https://100t.xiaomimimo.com/).

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                   PabrikMiMo Web (Next.js + ECharts)         │
│   Q-PPM dashboard │ Defect viewer │ Shift huddle log         │
└──────────────────────────────┬───────────────────────────────┘
                               │
                  ┌────────────┴────────────┐
                  │     FastAPI Backend     │
                  │  /api/defect-inspect    │
                  │  /api/qppm-rca          │
                  │  /api/transcribe        │
                  │  /api/broadcast         │
                  └────┬─────┬─────┬────┬───┘
                       │     │     │    │
              ┌────────▼┐ ┌──▼─┐ ┌─▼──┐ ▼─────────┐
              │ MiMo-VL │ │Flash│ │ASR │ │ MiMo-TTS │
              └─────────┘ └────┘ └────┘ └──────────┘
                       │     │     │    │
                       └─────┴─────┴────┘
                       Xiaomi MiMo Open Platform
```

## Features

### 1. Vision-based defect detection
Operators photograph a part on the line, dashboard returns a verdict in seconds.
- Compares against a golden reference image
- Classifies defect type (burr, crack, dimensional, surface, contamination)
- Severity rating + region call-out
- Powered by `mimo-vl-7b-rl-2508`

### 2. Q-PPM root-cause analysis
"Why did line JKEI-A3 spike to 380 PPM yesterday?"
- Pulls historical defect + production data via SQL
- MiMo V2 Flash reasons over the data with 256k context
- Generates 5-Why chain + recommended corrective actions
- Optional thinking trace surfaced for engineer review

### 3. Shift huddle transcription
Morning meeting voice memo → searchable transcript + extracted action items.
- `mimo-v2.5-asr` transcribes (Bahasa Indonesia / Javanese / English code-switching)
- Speaker diarization for shift leader vs operators
- MiMo Flash extracts action items into Kanban tickets

### 4. Indonesian voice broadcast
When a critical defect spikes, system can broadcast a TTS alert to the floor PA system.
- `mimo-v2.5-tts` synthesizes calm, clear Bahasa Indonesia
- Templates per severity (notification, warning, stop-line)
- Audio cached and pushed to MQTT-connected speakers

## Repository layout

```
pabrikmimo/
├── README.md
├── apps/
│   └── web/                    # Next.js dashboard
│       ├── package.json
│       ├── app/
│       │   ├── page.tsx        # KPIs + line status grid
│       │   ├── defects/
│       │   │   └── page.tsx    # defect viewer + upload
│       │   ├── rca/
│       │   │   └── page.tsx    # root cause analyzer
│       │   └── huddle/
│       │       └── page.tsx    # transcripts & action items
│       └── lib/api.ts
├── services/
│   └── api/                    # FastAPI backend
│       ├── main.py
│       ├── routes/
│       │   ├── defect.py
│       │   ├── rca.py
│       │   ├── transcribe.py
│       │   └── broadcast.py
│       ├── mimo_clients.py
│       └── requirements.txt
├── data/
│   ├── schema.sql              # SQLite Q-PPM schema
│   └── seed_synthetic.py       # Generates safe demo data
├── docs/
│   ├── deployment.md
│   ├── data-privacy.md         # PII handling, IP-safe synthetic data
│   └── case-study.md
└── scripts/
    └── demo.sh                 # End-to-end smoke test
```

## Quick start

```bash
git clone https://github.com/babaucox70-wq/pabrikmimo.git
cd pabrikmimo
export MIMO_API_KEY=...        # from platform.xiaomimimo.com

# Backend
cd services/api
pip install -r requirements.txt
python -m uvicorn main:app --port 8001 &

# Synthetic seed data (anonymized — no real customer IP)
python ../../data/seed_synthetic.py

# Frontend
cd ../../apps/web
npm install
npm run dev
# open http://localhost:3000
```

See [docs/deployment.md](docs/deployment.md) for production setup (PM2, Nginx, MQTT broadcast).

## Why this matters

Indonesia and Southeast Asia have hundreds of mid-size precision manufacturers (Tier-2/3 suppliers to Epson, Sharp, Foxconn, Astra). They have:
- Basic ERP/MES, manual quality logs in Excel
- Shop-floor language is Bahasa Indonesia + Javanese, not English
- No budget for $100k+ per-line AI inspection systems
- Mobile phones in every operator's pocket

PabrikMiMo runs a per-plant AI co-pilot for cents per shift on MiMo's pricing. It speaks their language. It's the smallest possible "AI-driven" footprint that delivers real value.

## Data privacy & IP

All committed examples use **synthetic data** generated by `data/seed_synthetic.py`. No real customer IP, real defect photos, or real operator information is in this repository. Production deployments use a private fork with the customer's data.

See [docs/data-privacy.md](docs/data-privacy.md).

## License

MIT.

## Acknowledgements

- Xiaomi MiMo team for releasing the V2.5 lineup as open weights + a generous credit program
- Companion repo: [mimo-skills-pack](https://github.com/babaucox70-wq/mimo-skills-pack) — the agent skills that power this app
