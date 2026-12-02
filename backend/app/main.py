"""FastAPI entry point for the Teladoc Health / BetterHelp MarginGuard AI Simulator."""

from __future__ import annotations

import json
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.agents.orchestrator import run_closed_loop_workflow
from app.config import settings
from app.database import db_session, seed_database
from app.models import (
    AuditToggleRequest,
    CapacityShockRequest,
    CardExtractionInput,
    EDI270Request,
    EDI271Response,
    WorkflowRunResponse,
)
from app.services.cac_service import optimize_ad_bids
from app.services.cpt_service import run_cpt_prebill_audit
from app.services.edi_service import CARD_PRESETS, run_edi_270_271


@asynccontextmanager
async def lifespan(_: FastAPI):
    seed_database()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.api_version,
    description=settings.synthetic_disclaimer,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins) or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check():
    """Liveness check including Gemini mode indicator."""
    return {
        "status": "ok",
        "service": settings.app_name,
        "gemini_enabled": bool(settings.gemini_api_key),
        "synthetic_disclaimer": settings.synthetic_disclaimer,
    }


@app.get("/api/presets")
def list_presets():
    """Return sample synthetic insurance card presets + payer/state options."""
    with db_session() as conn:
        payers = [dict(r) for r in conn.execute("SELECT payer_id, payer_name, plan_type, behavioral_covered, base_copay, denial_rate FROM payers_rules").fetchall()]
    return {
        "presets": list(CARD_PRESETS.values()),
        "payers": payers,
        "states": ["NY", "CA", "TX", "FL", "IL"],
        "synthetic_disclaimer": settings.synthetic_disclaimer,
    }


@app.post("/api/edi-270-271", response_model=EDI271Response)
def edi_270_271_endpoint(payload: EDI270Request):
    """Deterministic X12 EDI 270/271 mock clearinghouse endpoint."""
    with db_session() as conn:
        return run_edi_270_271(conn, payload)


@app.post("/api/workflow/run", response_model=WorkflowRunResponse)
def run_workflow_endpoint(payload: CardExtractionInput):
    """Execute the full 4-Agent Closed-Loop Orchestrator."""
    with db_session() as conn:
        return run_closed_loop_workflow(conn, payload)


@app.post("/api/audit/simulate")
def simulate_cpt_audit(payload: AuditToggleRequest):
    """Interactive Pre-Bill CPT Audit sandbox (does not mutate DB claims)."""
    with db_session() as conn:
        payer_row = conn.execute(
            "SELECT behavioral_covered, base_copay, cash_pay_fallback_rate FROM payers_rules WHERE payer_id = ?",
            (payload.payer_id.upper(),),
        ).fetchone()
        in_network = bool(payer_row["behavioral_covered"]) if payer_row else False
        copay = float(payer_row["base_copay"]) if payer_row else 0.0
        cash_rate = float(payer_row["cash_pay_fallback_rate"]) if payer_row else 65.0

        result = run_cpt_prebill_audit(
            conn,
            patient_alias="Audit Sandbox Patient",
            state=payload.state,
            payer_id=payload.payer_id,
            in_network=in_network,
            therapist_id="TH-101",
            therapist_cost=88.0,
            copay_usd=copay,
            cash_pay_rate=cash_rate,
            cac_attributed=50.0,
            is_intake=payload.is_intake,
            duration_min=payload.session_duration_min,
            modality=payload.modality,
            has_telehealth_consent=payload.has_telehealth_consent,
            has_risk_assessment=payload.has_risk_assessment,
            has_diagnosis_pointer=payload.has_diagnosis_pointer,
            persist=False,
        )
        return result


@app.post("/api/campaigns/capacity-shock")
def apply_capacity_shock(payload: CapacityShockRequest):
    """Simulate therapist capacity saturation (>=90%) or payer denial spike and re-run Agent 4."""
    target_state = payload.state.upper()
    with db_session() as conn:
        rows = conn.execute("SELECT therapist_id, licensed_states FROM therapists").fetchall()
        for r in rows:
            states = json.loads(r["licensed_states"])
            if target_state in states:
                conn.execute(
                    "UPDATE therapists SET capacity_pct = ? WHERE therapist_id = ?",
                    (payload.capacity_pct, r["therapist_id"]),
                )
        if payload.payer_id and payload.denial_rate is not None:
            conn.execute(
                "UPDATE payers_rules SET denial_rate = ? WHERE payer_id = ?",
                (payload.denial_rate, payload.payer_id.upper()),
            )
        cac_result = optimize_ad_bids(conn, persist=True)
        return cac_result


@app.get("/api/dashboard")
def get_dashboard_state():
    """Return live executive dashboard state (campaigns, claims, therapists, recent runs, KPIs)."""
    with db_session() as conn:
        campaigns = [dict(r) for r in conn.execute("SELECT * FROM ad_campaigns ORDER BY net_margin_per_patient DESC").fetchall()]
        claims = [dict(r) for r in conn.execute("SELECT * FROM claims ORDER BY created_at DESC LIMIT 12").fetchall()]
        for c in claims:
            c["missing_docs"] = json.loads(c["missing_docs"])

        therapists = [dict(r) for r in conn.execute("SELECT * FROM therapists ORDER BY rating DESC").fetchall()]
        for t in therapists:
            t["licensed_states"] = json.loads(t["licensed_states"])
            t["credentialed_payers"] = json.loads(t["credentialed_payers"])
            t["specialties"] = json.loads(t["specialties"])
            t["open_slots_72h"] = json.loads(t["open_slots_72h"])

        runs = [dict(r) for r in conn.execute("SELECT * FROM workflow_runs ORDER BY created_at DESC LIMIT 8").fetchall()]
        for run in runs:
            run["summary_json"] = json.loads(run["summary_json"])

        total_claims = len(claims)
        clean_claims = sum(1 for c in claims if c["audit_status"] == "CLEAN_READY_TO_SUBMIT")
        held_claims = sum(1 for c in claims if c["audit_status"] == "HOLD_FOR_DOCS")
        avg_net_margin = round(sum(float(c["net_margin"]) for c in claims) / total_claims, 2) if total_claims else 0.0
        cac_snapshot = optimize_ad_bids(conn, persist=False)

        return {
            "synthetic_disclaimer": settings.synthetic_disclaimer,
            "teladoc_baseline_context": {
                "q3_2026_gaap_net_loss_m": 26.93,
                "nine_m_2026_net_loss_m": 129.68,
                "nine_m_2026_operating_loss_m": 126.96,
                "betterhelp_q3_rev_yoy_pct": -13.0,
                "nine_m_2026_ad_spend_m": 418.9,
            },
            "kpis": {
                "total_simulated_claims": total_claims,
                "clean_claim_rate_pct": round((clean_claims / total_claims) * 100.0, 1) if total_claims else 100.0,
                "pre_bill_holds_prevented": held_claims,
                "avg_net_margin_per_visit": avg_net_margin,
                "projected_margin_lift_pct": cac_snapshot.projected_net_margin_lift_pct,
                "reallocated_daily_ad_spend": cac_snapshot.reallocated_dollars,
            },
            "campaigns": campaigns,
            "claims": claims,
            "therapists": therapists,
            "recent_runs": runs,
            "cac_optimization": cac_snapshot.model_dump(),
        }


@app.post("/api/reset")
def reset_simulation():
    """Restore SQLite database to clean synthetic baseline."""
    seed_database(reset=True)
    return {"status": "reset_complete"}
