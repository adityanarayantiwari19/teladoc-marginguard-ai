"""Agent 2 Service: Hard SQL Licensure/Credentialing Filter + Clinical Specialty Ranker."""

from __future__ import annotations

import json
import sqlite3

from app.config import settings
from app.models import ProviderRoutingResult, TherapistCandidate


def _row_to_candidate(row: sqlite3.Row) -> TherapistCandidate:
    return TherapistCandidate(
        therapist_id=str(row["therapist_id"]),
        full_name=str(row["full_name"]),
        credentials=str(row["credentials"]),
        licensed_states=json.loads(row["licensed_states"]),
        credentialed_payers=json.loads(row["credentialed_payers"]),
        specialties=json.loads(row["specialties"]),
        open_slots_72h=json.loads(row["open_slots_72h"]),
        reimbursement_rate=float(row["reimbursement_rate"]),
        rating=float(row["rating"]),
        capacity_pct=float(row["capacity_pct"]),
        bio=str(row["bio"]),
    )


def _deterministic_score(candidate: TherapistCandidate, clinical_preference: str) -> tuple[float, str]:
    pref_tokens = {tok.strip().lower() for tok in clinical_preference.replace("&", " ").replace("/", " ").split() if len(tok) > 2}
    spec_text = " ".join(candidate.specialties).lower() + " " + candidate.bio.lower()
    overlap = [tok for tok in pref_tokens if tok in spec_text]
    specialty_bonus = min(len(overlap) * 12.0, 30.0)
    capacity_headroom = max(0.0, (100.0 - candidate.capacity_pct) * 0.25)
    score = round((candidate.rating * 10.0) + specialty_bonus + capacity_headroom, 2)
    if overlap:
        reason = f"Specialty match ({', '.join(sorted(overlap))}), {candidate.rating:.2f}★, {len(candidate.open_slots_72h)} slots in 72h"
    else:
        reason = f"High clinical rating ({candidate.rating:.2f}★), {len(candidate.open_slots_72h)} slots in 72h"
    return score, reason


def route_licensed_provider(
    conn: sqlite3.Connection,
    state: str,
    payer_id: str,
    in_network: bool,
    clinical_preference: str,
) -> ProviderRoutingResult:
    """
    1. Execute deterministic SQL query enforcing:
       - active license in patient's state
       - credentialed with payer (when in-network)
       - at least 1 open slot within 72h
    2. Rank ONLY the candidates that passed hard SQL constraints.
    """
    target_state = state.upper()
    target_payer = payer_id.upper()
    total_count = int(conn.execute("SELECT COUNT(*) FROM therapists").fetchone()[0])

    if in_network:
        sql_desc = (
            f"SELECT * FROM therapists WHERE licensed_states LIKE '%\"{target_state}\"%' "
            f"AND credentialed_payers LIKE '%\"{target_payer}\"%' "
            "AND json_array_length(open_slots_72h) > 0"
        )
        rows = conn.execute(
            """
            SELECT * FROM therapists
            WHERE licensed_states LIKE ?
              AND credentialed_payers LIKE ?
              AND json_array_length(open_slots_72h) > 0
            """,
            (f'%"{target_state}"%', f'%"{target_payer}"%'),
        ).fetchall()
        routing_mode = "INSURANCE_IN_NETWORK"
    else:
        # Cash-pay fallback still enforces strict state licensure + 72h slot availability!
        sql_desc = (
            f"SELECT * FROM therapists WHERE licensed_states LIKE '%\"{target_state}\"%' "
            "AND json_array_length(open_slots_72h) > 0  -- Cash-Pay State Licensure Guardrail"
        )
        rows = conn.execute(
            """
            SELECT * FROM therapists
            WHERE licensed_states LIKE ?
              AND json_array_length(open_slots_72h) > 0
            """,
            (f'%"{target_state}"%',),
        ).fetchall()
        routing_mode = "CASH_PAY_FALLBACK"

    candidates = [_row_to_candidate(r) for r in rows]

    # Hard programmatic verification in addition to SQL LIKE guardrails
    verified: list[TherapistCandidate] = []
    for cand in candidates:
        if target_state not in cand.licensed_states:
            continue
        if in_network and target_payer not in cand.credentialed_payers:
            continue
        if len(cand.open_slots_72h) == 0:
            continue
        verified.append(cand)

    if not verified:
        return ProviderRoutingResult(
            sql_filter_executed=sql_desc,
            total_providers_in_network=total_count,
            hard_filtered_count=0,
            booked_therapist=None,
            booked_slot=None,
            runner_up_therapists=[],
            routing_mode="NO_SUPPLY_WAITLIST",
            ranking_engine="Deterministic SQL Guardrail (0 supply matched)",
        )

    ranking_engine = "Deterministic Specialty & Capacity Scorer"
    for cand in verified:
        score, reason = _deterministic_score(cand, clinical_preference)
        cand.match_score = score
        cand.match_reason = reason

    if settings.gemini_api_key and len(verified) > 1:
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.gemini_api_key)
            summary_list = [
                {
                    "therapist_id": c.therapist_id,
                    "specialties": c.specialties,
                    "bio": c.bio,
                    "rating": c.rating,
                    "capacity_pct": c.capacity_pct,
                }
                for c in verified
            ]
            prompt = (
                f"Patient preference: '{clinical_preference}'. Rank these pre-verified licensed clinicians "
                f"by clinical fit. Return JSON: {{\"best_id\": \"...\", \"reason\": \"...\"}}.\n"
                f"Candidates: {json.dumps(summary_list)}"
            )
            resp = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
                config=types.GenerateContentConfig(response_mime_type="application/json"),
            )
            parsed = json.loads(resp.text)
            best_id = parsed.get("best_id")
            for c in verified:
                if c.therapist_id == best_id:
                    c.match_score += 25.0
                    c.match_reason = parsed.get("reason") or c.match_reason
                    ranking_engine = "Gemini 2.5 Flash Clinical Ranker (Post-SQL Guardrail)"
                    break
        except Exception:
            pass

    verified.sort(key=lambda c: c.match_score, reverse=True)
    top = verified[0]
    booked_slot = top.open_slots_72h[0]

    return ProviderRoutingResult(
        sql_filter_executed=sql_desc,
        total_providers_in_network=total_count,
        hard_filtered_count=len(verified),
        booked_therapist=top,
        booked_slot=booked_slot,
        runner_up_therapists=verified[1:3],
        routing_mode=routing_mode,
        ranking_engine=ranking_engine,
    )
