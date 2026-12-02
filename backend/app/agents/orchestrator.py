"""
Stateful 4-Agent Closed-Loop Orchestrator:
  Node 1: Intake & Card OCR + Deterministic EDI 270/271
  Node 2: Hard SQL Licensure/Credentialing Filter + Clinical Ranker
  Node 3: Behavioral CPT Coding & Pre-Bill Audit
  Node 4: Margin-Aware CAC & Ad-Bid Optimizer
"""

from __future__ import annotations

import json
import sqlite3
import time
import uuid
from datetime import datetime, timezone

from app.config import settings
from app.models import (
    AgentTraceStep,
    CardExtractionInput,
    EDI270Request,
    WorkflowRunResponse,
)
from app.services.cac_service import optimize_ad_bids
from app.services.cpt_service import run_cpt_prebill_audit
from app.services.edi_service import extract_card_fields, run_edi_270_271
from app.services.router_service import route_licensed_provider


def run_closed_loop_workflow(conn: sqlite3.Connection, intake: CardExtractionInput) -> WorkflowRunResponse:
    """Execute the 4-agent state machine synchronously with full per-node latency & guardrail traces."""
    overall_start = time.perf_counter()
    run_id = f"RUN-{uuid.uuid4().hex[:8].upper()}"
    trace_steps: list[AgentTraceStep] = []

    # --- AGENT 1: Intake OCR + Deterministic EDI 270/271 ---
    t1 = time.perf_counter()
    extracted, ocr_engine = extract_card_fields(intake)
    edi_req = EDI270Request(
        payer_id=extracted["payer_id"],
        member_id=extracted["member_id"],
        dob=extracted["dob"],
        state=extracted["state"],
        service_type_code="MH",
    )
    edi_res = run_edi_270_271(conn, edi_req)
    lat1 = max(12, int((time.perf_counter() - t1) * 1000))

    a1_status = "fallback" if not edi_res.in_network else ("warning" if edi_res.coverage_status == "HIGH_DEDUCTIBLE_ACTIVE" else "completed")
    trace_steps.append(
        AgentTraceStep(
            agent_id="agent_1",
            agent_name="Intake & EDI 270/271 Eligibility",
            status=a1_status,
            latency_ms=lat1,
            deterministic_guardrail="X12 270/271 Clearinghouse Lookup against SQLite payers_rules",
            llm_role=ocr_engine,
            payload={
                "extracted_ocr": extracted,
                "edi_271": edi_res.model_dump(),
            },
        )
    )

    # --- AGENT 2: Hard SQL Licensure/Credentialing Filter + Clinical Ranker ---
    t2 = time.perf_counter()
    routing_res = route_licensed_provider(
        conn,
        state=edi_res.state,
        payer_id=edi_res.payer_id,
        in_network=edi_res.in_network,
        clinical_preference=intake.clinical_preference,
    )
    lat2 = max(9, int((time.perf_counter() - t2) * 1000))

    a2_status = "completed" if routing_res.booked_therapist else "blocked"
    if routing_res.routing_mode == "CASH_PAY_FALLBACK" and routing_res.booked_therapist:
        a2_status = "fallback"

    trace_steps.append(
        AgentTraceStep(
            agent_id="agent_2",
            agent_name="Licensed Provider-Capacity Router",
            status=a2_status,
            latency_ms=lat2,
            deterministic_guardrail=routing_res.sql_filter_executed,
            llm_role=routing_res.ranking_engine,
            payload=routing_res.model_dump(),
        )
    )

    # Lookup attributed CAC from the intake's campaign
    cmp_row = conn.execute(
        "SELECT current_cac FROM ad_campaigns WHERE campaign_id = ?",
        (extracted.get("ad_campaign_id"),),
    ).fetchone()
    cac_attributed = float(cmp_row["current_cac"]) if cmp_row else 52.0

    booked_therapist = routing_res.booked_therapist
    therapist_cost = booked_therapist.reimbursement_rate if booked_therapist else 85.0

    # --- AGENT 3: Behavioral CPT Coding & Pre-Bill Audit ---
    t3 = time.perf_counter()
    cpt_res = run_cpt_prebill_audit(
        conn,
        patient_alias=extracted["patient_alias"],
        state=edi_res.state,
        payer_id=edi_res.payer_id,
        in_network=edi_res.in_network,
        therapist_id=booked_therapist.therapist_id if booked_therapist else None,
        therapist_cost=therapist_cost,
        copay_usd=edi_res.copay_usd,
        cash_pay_rate=edi_res.cash_pay_fallback_usd,
        cac_attributed=cac_attributed,
        is_intake=intake.is_intake,
        duration_min=intake.session_duration_min,
        modality=intake.modality,
        has_telehealth_consent=intake.has_telehealth_consent,
        has_risk_assessment=intake.has_risk_assessment,
        has_diagnosis_pointer=intake.has_diagnosis_pointer,
        persist=True,
    )
    lat3 = max(8, int((time.perf_counter() - t3) * 1000))

    a3_status = "warning" if cpt_res.audit_status == "HOLD_FOR_DOCS" else ("fallback" if cpt_res.audit_status == "CASH_PAY_SELF_PAY" else "completed")
    trace_steps.append(
        AgentTraceStep(
            agent_id="agent_3",
            agent_name="Behavioral CPT & Pre-Bill Audit",
            status=a3_status,
            latency_ms=lat3,
            deterministic_guardrail=f"AMA CPT Rule ({cpt_res.cpt_code} + Mod {cpt_res.modifier}, POS {cpt_res.place_of_service}) + Doc Completeness Gate",
            llm_role="Structured Clinical Note Metadata Audit",
            payload=cpt_res.model_dump(),
        )
    )

    # --- AGENT 4: Margin-Aware CAC & Ad-Bid Optimizer ---
    t4 = time.perf_counter()
    cac_res = optimize_ad_bids(conn, persist=True)
    lat4 = max(10, int((time.perf_counter() - t4) * 1000))

    trace_steps.append(
        AgentTraceStep(
            agent_id="agent_4",
            agent_name="Margin-Aware CAC & Ad-Bid Optimizer",
            status="completed",
            latency_ms=lat4,
            deterministic_guardrail="Cohort Margin + >=90% State Capacity + Denial-Rate Bid Throttling",
            llm_role="Closed-Loop Budget Reallocation Policy",
            payload=cac_res.model_dump(),
        )
    )

    total_latency = max(39, int((time.perf_counter() - overall_start) * 1000))

    if not edi_res.in_network:
        headline = (
            f"Out-of-Network Bypass -> Converted to ${edi_res.cash_pay_fallback_usd:.0f} Cash-Pay Offer "
            f"with {booked_therapist.full_name if booked_therapist else 'Waitlist'} ({routing_res.booked_slot or 'TBD'})"
        )
    elif cpt_res.audit_status == "HOLD_FOR_DOCS":
        headline = (
            f"Verified In-Network (${edi_res.copay_usd:.0f} copay) & Booked {booked_therapist.full_name if booked_therapist else 'Clinician'} "
            f"— Claim Held Pre-Bill for Missing Docs (HITL Required)"
        )
    else:
        headline = (
            f"Matched In-Network (${edi_res.patient_estimated_responsibility_usd:.0f} responsibility) -> "
            f"{booked_therapist.full_name if booked_therapist else 'Clinician'} ({routing_res.booked_slot or 'TBD'}) -> "
            f"CPT {cpt_res.cpt_code}+{cpt_res.modifier} Clean (+${cpt_res.net_expected_margin_usd:.2f} Net Margin)"
        )

    patient_summary = {
        "patient_alias": extracted["patient_alias"],
        "state": edi_res.state,
        "payer_name": edi_res.payer_name,
        "coverage_status": edi_res.coverage_status,
        "patient_cost_usd": edi_res.patient_estimated_responsibility_usd,
        "remaining_deductible_usd": edi_res.remaining_deductible_usd,
        "matched_clinician": booked_therapist.full_name if booked_therapist else None,
        "clinician_credentials": booked_therapist.credentials if booked_therapist else None,
        "booked_slot": routing_res.booked_slot,
        "cash_pay_offered": edi_res.fallback_recommended,
    }

    now = datetime.now(timezone.utc).isoformat()
    conn.execute(
        """
        INSERT INTO workflow_runs (
            run_id, patient_alias, state, payer_id, coverage_status,
            therapist_id, cpt_code, net_margin, latency_ms, summary_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            run_id,
            extracted["patient_alias"],
            edi_res.state,
            edi_res.payer_id,
            edi_res.coverage_status,
            booked_therapist.therapist_id if booked_therapist else None,
            cpt_res.cpt_code,
            cpt_res.net_expected_margin_usd,
            total_latency,
            json.dumps(patient_summary),
            now,
        ),
    )

    return WorkflowRunResponse(
        run_id=run_id,
        synthetic_disclaimer=settings.synthetic_disclaimer,
        total_latency_ms=total_latency,
        outcome_headline=headline,
        patient_summary=patient_summary,
        agent_1_eligibility=edi_res,
        agent_2_routing=routing_res,
        agent_3_cpt_audit=cpt_res,
        agent_4_cac_optimizer=cac_res,
        trace_steps=trace_steps,
    )
