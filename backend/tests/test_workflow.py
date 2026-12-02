"""Automated pytest suite verifying deterministic guardrails and closed-loop 4-agent workflow."""

from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.database import db_session, seed_database
from app.main import app
from app.models import CardExtractionInput, EDI270Request
from app.services.cac_service import optimize_ad_bids
from app.services.cpt_service import run_cpt_prebill_audit
from app.services.edi_service import run_edi_270_271
from app.services.router_service import route_licensed_provider


@pytest.fixture()
def temp_db(tmp_path: Path):
    db_file = tmp_path / "test_teladoc.db"
    seed_database(db_path=db_file, reset=True)
    return db_file


def test_edi_270_271_edge_cases(temp_db: Path):
    with db_session(temp_db) as conn:
        # 1. In-network covered
        covered = run_edi_270_271(
            conn,
            EDI270Request(payer_id="AETNA_PPO", member_id="AET-101", dob="1990-01-01", state="NY"),
        )
        assert covered.in_network is True
        assert covered.coverage_status == "IN_NETWORK_COVERED"
        assert covered.copay_usd == 25.0
        assert covered.fallback_recommended is False

        # 2. High-deductible edge case
        hdhp = run_edi_270_271(
            conn,
            EDI270Request(payer_id="CIGNA_HDHP", member_id="CIG-HDHP-22", dob="1992-03-04", state="FL"),
        )
        assert hdhp.in_network is True
        assert hdhp.coverage_status == "HIGH_DEDUCTIBLE_ACTIVE"
        assert hdhp.remaining_deductible_usd > 0
        assert hdhp.patient_estimated_responsibility_usd == 152.0

        # 3. Out-of-network -> Cash-pay fallback
        oon = run_edi_270_271(
            conn,
            EDI270Request(payer_id="KAISER_OON", member_id="KPR-99", dob="1995-07-08", state="CA"),
        )
        assert oon.in_network is False
        assert oon.coverage_status == "OUT_OF_NETWORK"
        assert oon.fallback_recommended is True
        assert oon.cash_pay_fallback_usd == 65.0


def test_hard_sql_licensure_and_slot_guardrails(temp_db: Path):
    with db_session(temp_db) as conn:
        # NY + AETNA_PPO should match TH-101 (Dr. Maya Lin) and strictly EXCLUDE TH-108 (0 open slots)
        res = route_licensed_provider(
            conn,
            state="NY",
            payer_id="AETNA_PPO",
            in_network=True,
            clinical_preference="Anxiety & CBT",
        )
        assert res.booked_therapist is not None
        assert res.booked_therapist.therapist_id == "TH-101"
        assert "NY" in res.booked_therapist.licensed_states
        assert "AETNA_PPO" in res.booked_therapist.credentialed_payers
        all_ids = [res.booked_therapist.therapist_id] + [r.therapist_id for r in res.runner_up_therapists]
        assert "TH-108" not in all_ids  # 0 slots in 72h must never pass

        # State with zero therapists (e.g. WY) returns NO_SUPPLY_WAITLIST instead of hallucinating
        no_supply = route_licensed_provider(
            conn,
            state="WY",
            payer_id="AETNA_PPO",
            in_network=True,
            clinical_preference="Anxiety & CBT",
        )
        assert no_supply.booked_therapist is None
        assert no_supply.hard_filtered_count == 0
        assert no_supply.routing_mode == "NO_SUPPLY_WAITLIST"


def test_cpt_coding_and_prebill_hold(temp_db: Path):
    with db_session(temp_db) as conn:
        # Intake -> 90791 + 95, clean
        intake_clean = run_cpt_prebill_audit(
            conn,
            patient_alias="Test Patient",
            state="NY",
            payer_id="BCBS_PPO",
            in_network=True,
            therapist_id="TH-101",
            therapist_cost=96.0,
            copay_usd=20.0,
            cash_pay_rate=None,
            cac_attributed=48.0,
            is_intake=True,
            duration_min=60,
            modality="video",
            has_telehealth_consent=True,
            has_risk_assessment=True,
            has_diagnosis_pointer=True,
            persist=False,
        )
        assert intake_clean.cpt_code == "90791"
        assert intake_clean.modifier == "95"
        assert intake_clean.audit_status == "CLEAN_READY_TO_SUBMIT"
        assert intake_clean.requires_hitl_signoff is False

        # Follow-up 60m with missing risk assessment -> 90837 + HOLD_FOR_DOCS
        hold_claim = run_cpt_prebill_audit(
            conn,
            patient_alias="Test Patient 2",
            state="CA",
            payer_id="AETNA_PPO",
            in_network=True,
            therapist_id="TH-103",
            therapist_cost=88.0,
            copay_usd=25.0,
            cash_pay_rate=None,
            cac_attributed=52.0,
            is_intake=False,
            duration_min=60,
            modality="video",
            has_telehealth_consent=True,
            has_risk_assessment=False,
            has_diagnosis_pointer=True,
            persist=False,
        )
        assert hold_claim.cpt_code == "90837"
        assert hold_claim.audit_status == "HOLD_FOR_DOCS"
        assert "suicide_risk_assessment" in hold_claim.missing_docs
        assert hold_claim.requires_hitl_signoff is True


def test_cac_optimizer_throttles_saturated_state_and_conserves_budget(temp_db: Path):
    with db_session(temp_db) as conn:
        result = optimize_ad_bids(conn, persist=True)
        # FL capacity is 92% -> must throttle CMP-FL-CIGNA; KAISER_OON must PAUSE_REALLOCATE
        actions_by_id = {a.campaign_id: a for a in result.actions}
        assert actions_by_id["CMP-FL-CIGNA"].action == "THROTTLE_CAPACITY"
        assert actions_by_id["CMP-CA-KAISER"].action == "PAUSE_REALLOCATE"
        assert actions_by_id["CMP-NY-BCBS"].action == "SCALE_UP"
        assert actions_by_id["CMP-NY-BCBS"].new_daily_budget > actions_by_id["CMP-NY-BCBS"].previous_daily_budget
        # Total daily budget conserved within rounding precision
        assert abs(result.total_budget_after - result.total_budget_before) < 1.0


def test_fastapi_end_to_end_workflow(tmp_path: Path, monkeypatch):
    from app.config import Settings

    db_file = tmp_path / "api_e2e.db"
    seed_database(db_path=db_file, reset=True)
    patched = Settings(database_path=db_file)
    monkeypatch.setattr("app.database.settings", patched)
    monkeypatch.setattr("app.main.settings", patched)

    with TestClient(app) as client:
        health = client.get("/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        run_resp = client.post(
            "/api/workflow/run",
            json=CardExtractionInput(preset_id="aetna_ny_covered").model_dump(),
        )
        assert run_resp.status_code == 200
        body = run_resp.json()
        assert len(body["trace_steps"]) == 4
        assert body["agent_1_eligibility"]["in_network"] is True
        assert body["agent_2_routing"]["booked_therapist"]["therapist_id"] == "TH-101"
        assert body["agent_3_cpt_audit"]["cpt_code"] == "90791"
        assert body["agent_4_cac_optimizer"]["reallocated_dollars"] > 0

        dash = client.get("/api/dashboard")
        assert dash.status_code == 200
        assert dash.json()["kpis"]["total_simulated_claims"] >= 6
