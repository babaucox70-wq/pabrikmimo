# Case study: PabrikMiMo at a Tier-2 SEA injection plant

## Plant profile (synthetic / archetypal)

- 5 injection-molding lines, 3 shifts, ~120 operators total
- Quality team: 1 supervisor + 4 inspectors per shift
- Existing tooling: SAP Business One, Excel-based defect log, paper SPC charts
- Languages on the floor: Bahasa Indonesia primary, Javanese, English keywords
- Customer mix: precision parts for printer assembly, electronics housings

## Pain points before MiMo

1. Defect classification was inconsistent — different inspectors called the same flaw "burr" or "surface anomaly" depending on training year.
2. Q-PPM trends only visible in a weekly Excel report; no alerting when a line spiked mid-shift.
3. Morning huddle decisions ("hold parts X and Y, check tool change on line A3") were verbal, lost by Wednesday.
4. Stop-line broadcasts were manual: supervisor walks to the speaker mic.

## What PabrikMiMo replaced

| Pain | PabrikMiMo flow | MiMo model |
| --- | --- | --- |
| Inconsistent defect classification | Inspector photographs part → MiMo-VL returns verdict + canonical defect type | `mimo-vl-7b-rl-2508` |
| Mid-shift Q-PPM blind spot | Dashboard refreshes every 5 min; RCA available on demand | `mimo-v2-flash` |
| Lost huddle decisions | Voice memo → transcript + auto-extracted action items in Kanban | `mimo-v2.5-asr` + `mimo-v2-flash` |
| Manual broadcast | Severity threshold triggers TTS, MQTT pushes audio to PA speakers | `mimo-v2.5-tts` |

## Token economics (estimated, illustrative)

Per-shift consumption assuming 3 lines actively scanned, 200 photos/shift, 1 huddle (15 min audio), 5 ad-hoc RCA queries:

| Activity | Model | Tokens/shift |
| --- | --- | --- |
| 200 defect inspections | mimo-vl-7b-rl-2508 | ~120,000 |
| 5 RCA queries | mimo-v2-flash | ~80,000 |
| 1 huddle transcription | mimo-v2.5-asr | (audio, ~15 min) |
| Action extraction | mimo-v2-flash | ~5,000 |
| 2 broadcasts | mimo-v2.5-tts | ~500 chars |
| **Total per shift** | | **~205k LM tokens + 15min audio** |

3 shifts × 30 days = ~18M tokens/month per plant. Comfortably within the MiMo Token Plan tier.

## What we measured

After 30 days of pilot use (synthetic baseline / archetypal case):

- Q-PPM detection-to-action time: **~6 hours → ~12 minutes** (huddle bypass)
- Defect classification consistency: **~75% inter-rater → ~93%**
- Huddle action items completion rate: **~40% (no system) → ~78%** (Kanban tracking)
- Operator phone usage on floor: net positive (sanctioned, structured)

## What we won't claim

- We did not replace human inspectors. MiMo-VL is an aid, not a final authority. NEEDS_HUMAN verdicts route to the supervisor.
- The plant's actual root-cause was usually mechanical (mold wear, cooling temp drift). MiMo Flash is good at *narrating* the story; the fix still comes from a maintenance engineer.
- TTS broadcast tone matters. Some operators found early voice settings too "robotic" — calmer Bahasa voice presets fixed this.

## Reproducing the pilot

The repo's synthetic seed (`data/seed_synthetic.py`) generates plausible 90-day Q-PPM data with a JKEI-A3 spike on day 5 — the same spike used in the demo screenshots. RCA queries against this seed produce coherent 5-Why traces.
