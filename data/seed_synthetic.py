"""Generate fully synthetic Q-PPM data for PabrikMiMo demo.

NO real customer IP. Lines, part numbers, operator IDs are all fake.
"""
from __future__ import annotations

import os
import random
import sqlite3
from datetime import datetime, timedelta
from pathlib import Path

DB = Path(os.environ.get("PABRIK_DB", "data/qppm.db"))
DB.parent.mkdir(parents=True, exist_ok=True)

LINES = ["JKEI-A1", "JKEI-A2", "JKEI-A3", "EPSON-B1", "EPSON-B2"]
PARTS = ["PRT-1001", "PRT-1002", "PRT-1003", "PRT-2050", "PRT-2051"]
DEFECTS = ["burr", "crack", "dimension", "surface", "missing", "contamination"]
SHIFTS = ["morning", "afternoon", "night"]

random.seed(42)
schema = (Path(__file__).parent / "schema.sql").read_text()

with sqlite3.connect(DB) as conn:
    conn.executescript(schema)
    conn.execute("DELETE FROM defects")
    conn.execute("DELETE FROM production_runs")

    now = datetime.now()
    # 90 days of production
    for d in range(90):
        day = now - timedelta(days=d)
        for line in LINES:
            for shift in SHIFTS:
                start = day.replace(hour=6 if shift == "morning" else 14 if shift == "afternoon" else 22, minute=0, second=0, microsecond=0)
                end = start + timedelta(hours=8)
                units = random.randint(1800, 2400)
                conn.execute(
                    "INSERT INTO production_runs (line_code, part_number, started_at, ended_at, units_produced) VALUES (?, ?, ?, ?, ?)",
                    (line, random.choice(PARTS), start.isoformat(), end.isoformat(), units),
                )
                # Defect rate scales by line "health"
                base_ppm = {"JKEI-A1": 80, "JKEI-A2": 60, "JKEI-A3": 320, "EPSON-B1": 90, "EPSON-B2": 110}[line]
                # spike on day 5 for JKEI-A3
                if line == "JKEI-A3" and d in (3, 4, 5):
                    base_ppm = 480
                n_def = max(0, int(units * base_ppm / 1_000_000) + random.randint(-1, 2))
                for _ in range(n_def):
                    conn.execute(
                        "INSERT INTO defects (line_code, part_number, defect_type, severity, shift, detected_at, operator_id) VALUES (?,?,?,?,?,?,?)",
                        (
                            line,
                            random.choice(PARTS),
                            random.choices(DEFECTS, weights=[3, 1, 2, 4, 1, 1])[0],
                            random.randint(1, 5),
                            shift,
                            (start + timedelta(minutes=random.randint(10, 470))).isoformat(),
                            f"OP-{random.randint(100, 199)}",
                        ),
                    )
    conn.commit()

    counts = conn.execute("SELECT COUNT(*) FROM defects").fetchone()[0]
    runs = conn.execute("SELECT COUNT(*) FROM production_runs").fetchone()[0]
    print(f"Seeded {runs} runs, {counts} defects -> {DB}")
