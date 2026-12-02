"""Agent 3 Service: Deterministic Behavioral CPT Coding & Pre-Bill Documentation Audit."""

from __future__ import annotations

import json
import sqlite3
import uuid
from datetime import datetime, timezone

from app.models import CPTAuditResult

CPT_CATALOG = {
    "90791": ("Psychiatric Diagnostic Evaluation (Initial Intake)", 190.0),
    "90834": ("Psychotherapy, 45 minutes with patient", 145.0),
    "90837": ("Psychotherapy, 60 minutes with patient", 175.0),
}


def select_cpt_code(is_intake: bool, duration_min: int, modality: str) -> tuple[str, str, str, str, float]:
    """Deterministic AMA CPT + Telehealth Modifier assignment."""
    if is_intake:
        code = "90791"
    elif duration_min >= 53:
        code = "90837"
    else:
        code = "90834"

    desc, gross_billed = CPT_CATALOG[code]
    modifier = "95" if modality == "video" else "93"
    place_of_service = "10"  # Telehealth Provided in Patient's Home
    return code, desc, modifier, place_of_service, gross_billed


def run_cpt_prebill_audit(
    conn: sqlite3.Connection,
    *,
    patient_alias: str,
    state: str,
    payer_id: str,
    in_network: bool,
    therapist_id: str | None,
    therapist_cost: float,
    copay_usd: float,
    cash_pay_rate: float | None,
    cac_attributed: float,
    is_intake: bool,
    duration_min: int,
    modality: str,
    has_telehealth_consent: bool,
    has_risk_assessment: bool,
    has_diagnosis_pointer: bool,
    persist: bool = True,
) -> CPTAuditResult:
    """Assign behavioral CPT code, catch missing docs pre-submission, and compute net margin."""
    cpt_code, cpt_desc, modifier, pos, gross_billed = select_cpt_code(is_intake, duration_min, modality)
    claim_id = f"CLM-{uuid.uuid4().hex[:6].upper()}"
    session_id = f"SES-{uuid.uuid4().hex[:6].upper()}"

    missing_docs: list[str] = []
    if not has_telehealth_consent:
        missing_docs.append("telehealth_informed_consent")
    if not has_risk_assessment:
        missing_docs.append("suicide_risk_assessment")
    if not has_diagnosis_pointer:
        missing_docs.append("icd10_diagnosis_pointer")

    if not in_network:
        cash_collected = cash_pay_rate or 65.0
        expected_reimb = 0.0
        net_margin = round(cash_collected - (therapist_cost * 0.65) - cac_attributed, 2)
        audit_status = "CASH_PAY_SELF_PAY"
        audit_notes = (
            f"Out-of-network bypass: avoided $0 denial by converting patient to ${cash_collected:.2f} "
            "sliding-scale cash-pay visit."
        )
        requires_hitl = False
    else:
        row = conn.execute(
            "SELECT * FROM payers_rules WHERE payer_id = ?",
            (payer_id.upper(),),
        ).fetchone()
        col_map = {
            "90791": "avg_reimbursement_90791",
            "90834": "avg_reimbursement_90834",
            "90837": "avg_reimbursement_90837",
        }
        expected_reimb = float(row[col_map[cpt_code]]) if row else 135.0
        denial_rate = float(row["denial_rate"]) if row else 0.05

        if missing_docs:
            audit_status = "HOLD_FOR_DOCS"
            # Holding claim pre-bill saves payer rejection; net margin reflects expected recovery after fix
            net_margin = round(expected_reimb + copay_usd - therapist_cost - cac_attributed, 2)
            requires_hitl = True
            audit_notes = (
                f"PRE-BILL INTERCEPT: Held claim before clearinghouse submission. Missing {', '.join(missing_docs)}. "
                "Clinician & billing HITL sign-off required prior to release."
            )
        else:
            audit_status = "CLEAN_READY_TO_SUBMIT"
            expected_clean_yield = expected_reimb * (1.0 - denial_rate)
            net_margin = round(expected_clean_yield + copay_usd - therapist_cost - cac_attributed, 2)
            requires_hitl = False
            audit_notes = (
                f"Clean claim verified: CPT {cpt_code} + Modifier {modifier} (POS {pos}). "
                f"Denial risk {(denial_rate * 100):.1f}%."
            )

    if persist:
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            INSERT INTO claims (
                claim_id, session_id, patient_alias, state, payer_id, therapist_id,
                cpt_code, modifier, duration_min, modality, audit_status, missing_docs,
                expected_reimbursement, copay_collected, cac_attributed, net_margin, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                claim_id,
                session_id,
                patient_alias,
                state.upper(),
                payer_id.upper(),
                therapist_id or "UNASSIGNED",
                cpt_code,
                modifier,
                duration_min,
                modality,
                audit_status,
                json.dumps(missing_docs),
                expected_reimb,
                copay_usd if in_network else (cash_pay_rate or 65.0),
                cac_attributed,
                net_margin,
                now,
            ),
        )

    return CPTAuditResult(
        claim_id=claim_id,
        cpt_code=cpt_code,
        cpt_description=cpt_desc,
        modifier=modifier,
        place_of_service=pos,
        duration_min=duration_min,
        is_intake=is_intake,
        audit_status=audit_status,
        missing_docs=missing_docs,
        gross_billed_usd=gross_billed,
        expected_payer_reimbursement_usd=round(expected_reimb, 2),
        patient_copay_usd=round(copay_usd if in_network else (cash_pay_rate or 65.0), 2),
        cac_attributed_usd=round(cac_attributed, 2),
        net_expected_margin_usd=net_margin,
        requires_hitl_signoff=requires_hitl,
        audit_notes=audit_notes,
    )
