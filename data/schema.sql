-- PabrikMiMo Q-PPM schema (SQLite)

CREATE TABLE IF NOT EXISTS production_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    line_code TEXT NOT NULL,
    part_number TEXT NOT NULL,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    units_produced INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS defects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    line_code TEXT NOT NULL,
    part_number TEXT NOT NULL,
    defect_type TEXT NOT NULL CHECK(defect_type IN ('burr','crack','dimension','surface','missing','contamination')),
    severity INTEGER NOT NULL CHECK(severity BETWEEN 1 AND 5),
    shift TEXT NOT NULL CHECK(shift IN ('morning','afternoon','night')),
    detected_at TEXT NOT NULL,
    operator_id TEXT
);

CREATE INDEX IF NOT EXISTS ix_defects_line ON defects(line_code);
CREATE INDEX IF NOT EXISTS ix_defects_time ON defects(detected_at);
CREATE INDEX IF NOT EXISTS ix_runs_line ON production_runs(line_code);

CREATE TABLE IF NOT EXISTS huddle_transcripts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    occurred_at TEXT NOT NULL,
    shift TEXT NOT NULL,
    transcript TEXT NOT NULL,
    actions_json TEXT
);

CREATE TABLE IF NOT EXISTS broadcasts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sent_at TEXT NOT NULL,
    template TEXT NOT NULL,
    text TEXT NOT NULL,
    line_code TEXT,
    severity TEXT
);
