# Data privacy & IP handling

PabrikMiMo is built for plants that handle real customer IP. Read this before deploying.

## What's in this repo

Everything committed here is **synthetic**:
- Line codes (`JKEI-A1`, `EPSON-B1`) are illustrative SME archetypes, not real customer line names
- Part numbers (`PRT-1001`...) are fake
- Operator IDs (`OP-100`..`OP-199`) are randomly generated
- All defect photos and reference images in examples are CC0 stock or generated
- The Q-PPM seed (`data/seed_synthetic.py`) produces deterministic random data with a fixed seed

**No customer data, no real defect images, no real operator info has been committed to this repository.**

## What stays out of git

For a real plant deployment, fork this repo to a private location and add the customer-specific layer there:
- `data/qppm.db` — production data (gitignored)
- `data/reference_parts/` — golden reference images
- `data/specs/` — part spec sheets
- `.env` files — DB URLs, API keys, MQTT creds

The repo's `.gitignore` excludes those paths by default.

## API call privacy

When PabrikMiMo calls the MiMo API:
- Defect images are sent as base64 in the request body and **not stored by Xiaomi** beyond the standard inference window (per MiMo platform terms)
- Q-PPM rows are sent as CSV; no PII columns (operator IDs) are included by default — the RCA endpoint redacts operator IDs before sending
- Audio is sent for transcription only; consult your local labour laws before recording huddles

See [Xiaomi MiMo API platform terms](https://platform.xiaomimimo.com/) for current data handling terms.

## Mitigations included

- `services/api/routes/rca.py` strips `operator_id` from CSV before calling MiMo — operators are referenced only as anonymized tokens
- `mimo_clients.flash_extract_actions` operates on transcripts only, no audio retention
- `data/schema.sql` marks `operator_id` for client-side redaction
- Synthetic seed uses fixed-seed pseudonyms (no real PII even by accident)
