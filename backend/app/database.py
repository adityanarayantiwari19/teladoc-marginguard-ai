"""SQLite database schema, connection management, and realistic synthetic seed data."""

from __future__ import annotations

import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator

from app.config import settings


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    """Create a SQLite connection with row dictionary access and foreign keys enabled."""
    target = db_path or settings.database_path
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def db_session(db_path: Path | None = None) -> Iterator[sqlite3.Connection]:
    """Context-managed SQLite transaction."""
    conn = get_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS payers_rules (
    payer_id TEXT PRIMARY KEY,
    payer_name TEXT NOT NULL,
    plan_type TEXT NOT NULL,
    behavioral_covered INTEGER NOT NULL,
    base_copay REAL NOT NULL,
    deductible_applies INTEGER NOT NULL,
    telehealth_parity INTEGER NOT NULL,
    avg_reimbursement_90791 REAL NOT NULL,
    avg_reimbursement_90834 REAL NOT NULL,
    avg_reimbursement_90837 REAL NOT NULL,
    denial_rate REAL NOT NULL,
    cash_pay_fallback_rate REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS therapists (
    therapist_id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    credentials TEXT NOT NULL,
    licensed_states TEXT NOT NULL,      -- JSON list e.g. ["NY","NJ"]
    credentialed_payers TEXT NOT NULL,  -- JSON list e.g. ["AETNA_PPO","BCBS_PPO"]
    specialties TEXT NOT NULL,          -- JSON list
    open_slots_72h TEXT NOT NULL,       -- JSON list of ISO/human slots within 72h
    reimbursement_rate REAL NOT NULL,
    rating REAL NOT NULL,
    capacity_pct REAL NOT NULL,
    bio TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS claims (
    claim_id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    patient_alias TEXT NOT NULL,
    state TEXT NOT NULL,
    payer_id TEXT NOT NULL,
    therapist_id TEXT NOT NULL,
    cpt_code TEXT NOT NULL,
    modifier TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    modality TEXT NOT NULL,
    audit_status TEXT NOT NULL,
    missing_docs TEXT NOT NULL,         -- JSON list
    expected_reimbursement REAL NOT NULL,
    copay_collected REAL NOT NULL,
    cac_attributed REAL NOT NULL,
    net_margin REAL NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ad_campaigns (
    campaign_id TEXT PRIMARY KEY,
    state TEXT NOT NULL,
    payer_id TEXT NOT NULL,
    channel TEXT NOT NULL,
    daily_budget REAL NOT NULL,
    baseline_budget REAL NOT NULL,
    current_cac REAL NOT NULL,
    conversion_rate REAL NOT NULL,
    net_margin_per_patient REAL NOT NULL,
    roas_net REAL NOT NULL,
    status TEXT NOT NULL,
    bid_rule TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS workflow_runs (
    run_id TEXT PRIMARY KEY,
    patient_alias TEXT NOT NULL,
    state TEXT NOT NULL,
    payer_id TEXT NOT NULL,
    coverage_status TEXT NOT NULL,
    therapist_id TEXT,
    cpt_code TEXT NOT NULL,
    net_margin REAL NOT NULL,
    latency_ms INTEGER NOT NULL,
    summary_json TEXT NOT NULL,
    created_at TEXT NOT NULL
);
"""


SEED_PAYERS = [
    ("AETNA_PPO", "Aetna PPO", "PPO", 1, 25.0, 0, 1, 168.0, 134.0, 160.0, 0.04, 65.0),
    ("BCBS_PPO", "BlueCross BlueShield PPO", "PPO", 1, 20.0, 0, 1, 178.0, 144.0, 172.0, 0.03, 65.0),
    ("UHC_CHOICE", "UnitedHealthcare Choice Plus", "POS", 1, 30.0, 0, 1, 156.0, 126.0, 150.0, 0.07, 65.0),
    ("CIGNA_HDHP", "Cigna Open Access HDHP", "HDHP", 1, 40.0, 1, 1, 152.0, 122.0, 145.0, 0.09, 65.0),
    ("KAISER_OON", "Kaiser Permanente Regional HMO (OON)", "HMO", 0, 0.0, 0, 0, 0.0, 0.0, 0.0, 0.92, 65.0),
    ("MEDICAID_NY", "NY Medicaid Managed Care", "Medicaid", 1, 0.0, 0, 1, 112.0, 90.0, 105.0, 0.16, 45.0),
]

SEED_THERAPISTS = [
    (
        "TH-101",
        "Dr. Maya Lin, PsyD",
        "PsyD, Licensed Clinical Psychologist",
        json.dumps(["NY", "NJ", "CT"]),
        json.dumps(["AETNA_PPO", "BCBS_PPO", "CIGNA_HDHP"]),
        json.dumps(["Anxiety & CBT", "Burnout & High-Stress Execs", "Panic Disorder"]),
        json.dumps(["Tomorrow 10:00 AM ET", "Tomorrow 02:30 PM ET", "Thu 11:00 AM ET"]),
        96.0,
        4.94,
        74.0,
        "12 yrs behavioral telehealth, specializing in CBT for acute anxiety and career burnout.",
    ),
    (
        "TH-102",
        "Elena Rostova, LCSW",
        "LCSW, Clinical Social Worker",
        json.dumps(["NY", "PA"]),
        json.dumps(["BCBS_PPO", "UHC_CHOICE", "MEDICAID_NY"]),
        json.dumps(["Depression & Mood", "Trauma / EMDR", "Grief & Life Transitions"]),
        json.dumps(["Today 04:00 PM ET", "Tomorrow 01:00 PM ET", "Fri 09:30 AM ET"]),
        82.0,
        4.89,
        68.0,
        "Trauma-informed EMDR and interpersonal therapy with bilingual English/Russian support.",
    ),
    (
        "TH-103",
        "Marcus Vance, LMFT",
        "LMFT, Marriage & Family Therapist",
        json.dumps(["CA", "WA", "OR"]),
        json.dumps(["AETNA_PPO", "BCBS_PPO", "UHC_CHOICE", "CIGNA_HDHP"]),
        json.dumps(["Anxiety & CBT", "Couples & Relational", "ADHD & Executive Function"]),
        json.dumps(["Tomorrow 09:00 AM PT", "Tomorrow 03:00 PM PT", "Thu 04:30 PM PT"]),
        88.0,
        4.91,
        71.0,
        "Evidence-based CBT and relational systems therapist serving West Coast members.",
    ),
    (
        "TH-104",
        "Dr. Priya Nair, PhD",
        "PhD, Behavioral Health Specialist",
        json.dumps(["CA", "TX"]),
        json.dumps(["AETNA_PPO", "CIGNA_HDHP", "BCBS_PPO"]),
        json.dumps(["Postpartum & Perinatal", "Anxiety & CBT", "OCD / ERP"]),
        json.dumps(["Tomorrow 11:30 AM PT", "Thu 02:00 PM PT"]),
        98.0,
        4.97,
        78.0,
        "Perinatal mood & anxiety specialist using Exposure and Response Prevention (ERP).",
    ),
    (
        "TH-105",
        "Jordan Alvarez, LPC",
        "LPC, Licensed Professional Counselor",
        json.dumps(["TX", "CO"]),
        json.dumps(["UHC_CHOICE", "BCBS_PPO", "AETNA_PPO"]),
        json.dumps(["Depression & Mood", "Substance & Habit Change", "Anxiety & CBT"]),
        json.dumps(["Today 05:30 PM CT", "Tomorrow 12:00 PM CT", "Fri 10:00 AM CT"]),
        79.0,
        4.85,
        62.0,
        "Motivational interviewing and structured CBT focused on rapid 8-week symptom stabilization.",
    ),
    (
        "TH-106",
        "Sophia Chen, LMHC",
        "LMHC, Licensed Mental Health Counselor",
        json.dumps(["FL", "GA"]),
        json.dumps(["AETNA_PPO", "UHC_CHOICE", "CIGNA_HDHP"]),
        json.dumps(["Anxiety & CBT", "Trauma / EMDR", "Sleep & Insomnia CBT-I"]),
        json.dumps(["Fri 04:00 PM ET"]),
        84.0,
        4.88,
        92.0,
        "High-demand Florida clinician specializing in CBT-I insomnia and acute stress.",
    ),
    (
        "TH-107",
        "David Okafor, LCSW",
        "LCSW, Behavioral Health Clinician",
        json.dumps(["IL", "WI"]),
        json.dumps(["BCBS_PPO", "AETNA_PPO", "UHC_CHOICE"]),
        json.dumps(["Depression & Mood", "Men's Mental Health", "ADHD & Executive Function"]),
        json.dumps(["Tomorrow 10:30 AM CT", "Thu 01:30 PM CT"]),
        81.0,
        4.86,
        66.0,
        "Midwest telehealth clinician helping adults manage ADHD, workplace stress, and depression.",
    ),
    (
        "TH-108",
        "Hannah Brooks, PsyD",
        "PsyD, Licensed Psychologist",
        json.dumps(["NY", "CA"]),
        json.dumps(["AETNA_PPO", "BCBS_PPO"]),
        json.dumps(["Trauma / EMDR", "Depression & Mood", "Anxiety & CBT"]),
        json.dumps([]),  # Intentionally 0 open slots in 72h to verify hard SQL slot filter!
        95.0,
        4.95,
        97.0,
        "Bi-coastal senior psychologist (currently at full 72h waitlist capacity).",
    ),
]


def seed_database(db_path: Path | None = None, reset: bool = False) -> None:
    """Create schema and seed synthetic enterprise data idempotently."""
    now = datetime.now(timezone.utc).isoformat()
    with db_session(db_path) as conn:
        if reset:
            conn.executescript(
                "DROP TABLE IF EXISTS workflow_runs;"
                "DROP TABLE IF EXISTS claims;"
                "DROP TABLE IF EXISTS ad_campaigns;"
                "DROP TABLE IF EXISTS therapists;"
                "DROP TABLE IF EXISTS payers_rules;"
            )
        conn.executescript(SCHEMA_SQL)

        payer_count = conn.execute("SELECT COUNT(*) FROM payers_rules").fetchone()[0]
        if payer_count == 0:
            conn.executemany(
                """
                INSERT INTO payers_rules (
                    payer_id, payer_name, plan_type, behavioral_covered, base_copay,
                    deductible_applies, telehealth_parity, avg_reimbursement_90791,
                    avg_reimbursement_90834, avg_reimbursement_90837, denial_rate,
                    cash_pay_fallback_rate
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                SEED_PAYERS,
            )

        therapist_count = conn.execute("SELECT COUNT(*) FROM therapists").fetchone()[0]
        if therapist_count == 0:
            conn.executemany(
                """
                INSERT INTO therapists (
                    therapist_id, full_name, credentials, licensed_states,
                    credentialed_payers, specialties, open_slots_72h,
                    reimbursement_rate, rating, capacity_pct, bio
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                SEED_THERAPISTS,
            )

        claims_count = conn.execute("SELECT COUNT(*) FROM claims").fetchone()[0]
        if claims_count == 0:
            seed_claims = [
                ("CLM-9001", "SES-9001", "Jordan K.", "NY", "BCBS_PPO", "TH-101", "90791", "95", 60, "video", "CLEAN_READY_TO_SUBMIT", "[]", 178.0, 20.0, 48.0, 54.0, now),
                ("CLM-9002", "SES-9002", "Taylor R.", "CA", "AETNA_PPO", "TH-103", "90834", "95", 45, "video", "CLEAN_READY_TO_SUBMIT", "[]", 134.0, 25.0, 52.0, 19.0, now),
                ("CLM-9003", "SES-9003", "Morgan S.", "TX", "UHC_CHOICE", "TH-105", "90837", "95", 60, "video", "CLEAN_READY_TO_SUBMIT", "[]", 150.0, 30.0, 58.0, 43.0, now),
                ("CLM-9004", "SES-9004", "Casey L.", "FL", "CIGNA_HDHP", "TH-106", "90791", "95", 60, "video", "HOLD_FOR_DOCS", json.dumps(["suicide_risk_assessment"]), 152.0, 40.0, 74.0, -6.0, now),
                ("CLM-9005", "SES-9005", "Riley P.", "NY", "MEDICAID_NY", "TH-102", "90834", "95", 45, "video", "CLEAN_READY_TO_SUBMIT", "[]", 90.0, 0.0, 46.0, -38.0, now),
            ]
            conn.executemany(
                """
                INSERT INTO claims (
                    claim_id, session_id, patient_alias, state, payer_id, therapist_id,
                    cpt_code, modifier, duration_min, modality, audit_status, missing_docs,
                    expected_reimbursement, copay_collected, cac_attributed, net_margin, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                seed_claims,
            )

        campaigns_count = conn.execute("SELECT COUNT(*) FROM ad_campaigns").fetchone()[0]
        if campaigns_count == 0:
            seed_campaigns = [
                ("CMP-NY-BCBS", "NY", "BCBS_PPO", "Google Search (In-Network)", 18500.0, 18500.0, 48.0, 0.34, 54.0, 2.12, "ACTIVE", "SCALE_UP", now),
                ("CMP-CA-AETNA", "CA", "AETNA_PPO", "Meta D2C Behavioral", 16000.0, 16000.0, 52.0, 0.29, 44.0, 1.85, "ACTIVE", "SCALE_UP", now),
                ("CMP-TX-UHC", "TX", "UHC_CHOICE", "TikTok Telehealth", 12000.0, 12000.0, 58.0, 0.24, 38.0, 1.65, "ACTIVE", "MAINTAIN", now),
                ("CMP-FL-CIGNA", "FL", "CIGNA_HDHP", "Meta Broad D2C", 14000.0, 14000.0, 74.0, 0.14, 12.0, 1.16, "THROTTLED", "THROTTLE_CAPACITY", now),
                ("CMP-CA-KAISER", "CA", "KAISER_OON", "Google Generic Therapy", 11500.0, 11500.0, 68.0, 0.08, -28.0, 0.58, "PAUSED", "PAUSE_REALLOCATE", now),
                ("CMP-NY-MEDICAID", "NY", "MEDICAID_NY", "Programmatic Display", 8000.0, 8000.0, 46.0, 0.19, -14.0, 0.70, "THROTTLED", "THROTTLE_DENIALS", now),
            ]
            conn.executemany(
                """
                INSERT INTO ad_campaigns (
                    campaign_id, state, payer_id, channel, daily_budget, baseline_budget,
                    current_cac, conversion_rate, net_margin_per_patient, roas_net,
                    status, bid_rule, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                seed_campaigns,
            )
