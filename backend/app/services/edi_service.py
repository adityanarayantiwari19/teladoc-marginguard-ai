"""Agent 1 Service: Multimodal Card OCR + Deterministic EDI 270/271 Clearinghouse."""

from __future__ import annotations

import base64
import json
import sqlite3
import uuid
from typing import Any

from app.config import settings
from app.models import CardExtractionInput, EDI270Request, EDI271Response

CARD_PRESETS: dict[str, dict[str, Any]] = {
    "aetna_ny_covered": {
        "preset_id": "aetna_ny_covered",
        "label": "Aetna PPO (NY — In-Network Covered)",
        "badge": "IN-NETWORK",
        "patient_alias": "Maya T. (Synthetic)",
        "payer_id": "AETNA_PPO",
        "payer_name": "Aetna PPO",
        "member_id": "AET-99418201",
        "dob": "1991-06-14",
        "state": "NY",
        "clinical_preference": "Anxiety & CBT",
        "ad_campaign_id": "CMP-NY-BCBS",
        "card_color": "#0F766E",
    },
    "bcbs_ca_covered": {
        "preset_id": "bcbs_ca_covered",
        "label": "BlueCross PPO (CA — High-Margin In-Network)",
        "badge": "HIGH MARGIN",
        "patient_alias": "Liam V. (Synthetic)",
        "payer_id": "BCBS_PPO",
        "payer_name": "BlueCross BlueShield PPO",
        "member_id": "BCB-44109822",
        "dob": "1988-11-03",
        "state": "CA",
        "clinical_preference": "ADHD & Executive Function",
        "ad_campaign_id": "CMP-CA-AETNA",
        "card_color": "#1D4ED8",
    },
    "cigna_fl_hdhp": {
        "preset_id": "cigna_fl_hdhp",
        "label": "Cigna HDHP (FL — High-Deductible + 92% Capacity)",
        "badge": "HDHP + CAPACITY ALERT",
        "patient_alias": "Sofia G. (Synthetic)",
        "payer_id": "CIGNA_HDHP",
        "payer_name": "Cigna Open Access HDHP",
        "member_id": "CIG-HDHP-77210",
        "dob": "1994-02-22",
        "state": "FL",
        "clinical_preference": "Sleep & Insomnia CBT-I",
        "ad_campaign_id": "CMP-FL-CIGNA",
        "card_color": "#B45309",
    },
    "kaiser_ca_oon": {
        "preset_id": "kaiser_ca_oon",
        "label": "Kaiser Regional HMO (CA — Out-of-Network Fallback)",
        "badge": "OUT-OF-NETWORK",
        "patient_alias": "Noah B. (Synthetic)",
        "payer_id": "KAISER_OON",
        "payer_name": "Kaiser Permanente Regional HMO (OON)",
        "member_id": "KPR-00192834",
        "dob": "1996-09-19",
        "state": "CA",
        "clinical_preference": "Anxiety & CBT",
        "ad_campaign_id": "CMP-CA-KAISER",
        "card_color": "#BE123C",
    },
}


def extract_card_fields(payload: CardExtractionInput) -> tuple[dict[str, Any], str]:
    """
    Extract structured insurance card fields.
    Uses Gemini multimodal vision if a card image + GEMINI_API_KEY are supplied;
    otherwise uses deterministic preset / structured form extraction.
    """
    if payload.preset_id and payload.preset_id in CARD_PRESETS:
        preset = CARD_PRESETS[payload.preset_id]
        extracted = {
            "patient_alias": payload.patient_alias or preset["patient_alias"],
            "payer_id": payload.payer_id or preset["payer_id"],
            "payer_name": payload.payer_name or preset["payer_name"],
            "member_id": payload.member_id or preset["member_id"],
            "dob": payload.dob or preset["dob"],
            "state": (payload.state or preset["state"]).upper(),
            "ad_campaign_id": payload.ad_campaign_id or preset["ad_campaign_id"],
            "ocr_confidence": 0.99,
            "extraction_source": "preset_card_ocr",
        }
        return extracted, "Deterministic Sample Card OCR"

    if payload.card_image_base64 and settings.gemini_api_key:
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.gemini_api_key)
            image_bytes = base64.b64decode(payload.card_image_base64)
            prompt = (
                "Extract payer_id (one of AETNA_PPO, BCBS_PPO, UHC_CHOICE, CIGNA_HDHP, KAISER_OON, MEDICAID_NY), "
                "payer_name, member_id, dob (YYYY-MM-DD), and state (2-letter US code) as JSON."
            )
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=[
                    types.Part.from_bytes(
                        data=image_bytes,
                        mime_type=payload.card_mime_type or "image/png",
                    ),
                    prompt,
                ],
                config=types.GenerateContentConfig(response_mime_type="application/json"),
            )
            parsed = json.loads(response.text)
            return {
                "patient_alias": payload.patient_alias,
                "payer_id": parsed.get("payer_id") or payload.payer_id or "AETNA_PPO",
                "payer_name": parsed.get("payer_name") or payload.payer_name or "Aetna PPO",
                "member_id": parsed.get("member_id") or payload.member_id or "SYN-882910",
                "dob": parsed.get("dob") or payload.dob or "1992-05-10",
                "state": str(parsed.get("state") or payload.state or "NY").upper()[:2],
                "ad_campaign_id": payload.ad_campaign_id or "CMP-NY-BCBS",
                "ocr_confidence": 0.96,
                "extraction_source": "gemini_vision_ocr",
            }, "Gemini 2.5 Flash Multimodal OCR"
        except Exception:
            pass

    payer_id = (payload.payer_id or "AETNA_PPO").upper()
    return {
        "patient_alias": payload.patient_alias,
        "payer_id": payer_id,
        "payer_name": payload.payer_name or payer_id.replace("_", " ").title(),
        "member_id": payload.member_id or "SYN-5510293",
        "dob": payload.dob or "1990-08-15",
        "state": payload.state.upper(),
        "ad_campaign_id": payload.ad_campaign_id or "CMP-NY-BCBS",
        "ocr_confidence": 0.97,
        "extraction_source": "deterministic_intake_parser",
    }, "Deterministic Intake Parser"


def run_edi_270_271(conn: sqlite3.Connection, req: EDI270Request) -> EDI271Response:
    """
    Deterministic X12 EDI 270 -> 271 clearinghouse lookup against SQLite payers_rules.
    Zero LLM guessing on coverage, copay, or deductible.
    """
    row = conn.execute(
        "SELECT * FROM payers_rules WHERE payer_id = ?",
        (req.payer_id.upper(),),
    ).fetchone()

    tx_id = f"271-{uuid.uuid4().hex[:10].upper()}"
    state = req.state.upper()

    if row is None or not bool(row["behavioral_covered"]):
        payer_name = row["payer_name"] if row else f"Uncontracted Payer ({req.payer_id})"
        cash_rate = float(row["cash_pay_fallback_rate"]) if row else 65.0
        return EDI271Response(
            transaction_id=tx_id,
            clearinghouse="Stedi-Mock Clearinghouse (Deterministic X12 271)",
            payer_id=req.payer_id.upper(),
            payer_name=payer_name,
            member_id=req.member_id,
            state=state,
            coverage_status="OUT_OF_NETWORK",
            in_network=False,
            behavioral_health_covered=False,
            telehealth_parity=False,
            copay_usd=0.0,
            remaining_deductible_usd=0.0,
            patient_estimated_responsibility_usd=cash_rate,
            expected_payer_reimbursement_90791=0.0,
            cash_pay_fallback_usd=cash_rate,
            fallback_recommended=True,
            raw_x12_271_summary={
                "ST": "271*0001*005010X279A1",
                "NM1_PR": payer_name,
                "EB_01": "N (Non-Covered / Out-of-Network Behavioral)",
                "STC": req.service_type_code,
                "MSG": f"Immediate Cash-Pay / Sliding-Scale Offer: ${cash_rate:.2f}/session",
            },
        )

    deductible_applies = bool(row["deductible_applies"]) or ("HDHP" in req.member_id.upper())
    remaining_deductible = 420.0 if deductible_applies else 0.0
    copay = float(row["base_copay"])
    allowed_90791 = float(row["avg_reimbursement_90791"])

    if deductible_applies:
        # High-deductible edge case: patient owes allowed amount toward deductible until met
        patient_resp = min(allowed_90791, remaining_deductible)
        coverage_status = "HIGH_DEDUCTIBLE_ACTIVE"
        eb_code = "C (Deductible Applies Before Copay)"
    else:
        patient_resp = copay
        coverage_status = "IN_NETWORK_COVERED"
        eb_code = f"B (Co-Payment ${copay:.2f} | Telehealth Parity Active)"

    return EDI271Response(
        transaction_id=tx_id,
        clearinghouse="Stedi-Mock Clearinghouse (Deterministic X12 271)",
        payer_id=str(row["payer_id"]),
        payer_name=str(row["payer_name"]),
        member_id=req.member_id,
        state=state,
        coverage_status=coverage_status,
        in_network=True,
        behavioral_health_covered=True,
        telehealth_parity=bool(row["telehealth_parity"]),
        copay_usd=copay,
        remaining_deductible_usd=remaining_deductible,
        patient_estimated_responsibility_usd=round(patient_resp, 2),
        expected_payer_reimbursement_90791=allowed_90791,
        cash_pay_fallback_usd=None,
        fallback_recommended=False,
        raw_x12_271_summary={
            "ST": "271*0001*005010X279A1",
            "NM1_PR": str(row["payer_name"]),
            "EB_01": eb_code,
            "STC": req.service_type_code,
            "DTP_291": "Active Plan Year 2026",
            "MODIFIER_PARITY": "95 (Synchronous Telehealth Covered)",
        },
    )
