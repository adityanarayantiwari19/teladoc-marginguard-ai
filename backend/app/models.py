"""Pydantic v2 domain models for EDI 270/271, 4-Agent Orchestrator, Claims, and CAC Optimization."""

from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field


class CardExtractionInput(BaseModel):
    """Patient intake input — either parsed from an uploaded card or selected preset."""

    preset_id: str | None = Field(default=None, description="Optional sample card preset ID")
    patient_alias: str = Field(default="Alex M. (Synthetic)", max_length=80)
    payer_id: str | None = Field(default=None, max_length=40)
    payer_name: str | None = Field(default=None, max_length=120)
    member_id: str | None = Field(default=None, max_length=60)
    dob: str | None = Field(default=None, max_length=20)
    state: str = Field(default="NY", min_length=2, max_length=2)
    clinical_preference: str = Field(default="Anxiety & CBT", max_length=120)
    session_duration_min: Literal[30, 45, 60] = Field(default=45)
    is_intake: bool = Field(default=True)
    modality: Literal["video", "audio"] = Field(default="video")
    # Pre-bill documentation simulation toggles
    has_telehealth_consent: bool = Field(default=True)
    has_risk_assessment: bool = Field(default=True)
    has_diagnosis_pointer: bool = Field(default=True)
    ad_campaign_id: str | None = Field(default=None, max_length=40)
    card_image_base64: str | None = Field(default=None, description="Optional base64 insurance card image")
    card_mime_type: str | None = Field(default=None, max_length=40)


class EDI270Request(BaseModel):
    """Deterministic EDI 270 eligibility inquiry payload."""

    payer_id: str = Field(..., min_length=2, max_length=40)
    member_id: str = Field(..., min_length=3, max_length=60)
    dob: str = Field(..., min_length=4, max_length=20)
    state: str = Field(..., min_length=2, max_length=2)
    service_type_code: str = Field(default="MH", description="X12 270 Service Type Code (MH = Mental Health)")


class EDI271Response(BaseModel):
    """Structured EDI 271 eligibility benefit response."""

    transaction_id: str
    clearinghouse: str
    payer_id: str
    payer_name: str
    member_id: str
    state: str
    coverage_status: Literal["IN_NETWORK_COVERED", "HIGH_DEDUCTIBLE_ACTIVE", "OUT_OF_NETWORK"]
    in_network: bool
    behavioral_health_covered: bool
    telehealth_parity: bool
    copay_usd: float
    remaining_deductible_usd: float
    patient_estimated_responsibility_usd: float
    expected_payer_reimbursement_90791: float
    cash_pay_fallback_usd: float | None = None
    fallback_recommended: bool = False
    raw_x12_271_summary: dict[str, Any]


class TherapistCandidate(BaseModel):
    """Therapist record returned by SQL filter and ranked for clinical fit."""

    therapist_id: str
    full_name: str
    credentials: str
    licensed_states: list[str]
    credentialed_payers: list[str]
    specialties: list[str]
    open_slots_72h: list[str]
    reimbursement_rate: float
    rating: float
    capacity_pct: float
    bio: str
    match_score: float = 0.0
    match_reason: str = ""


class ProviderRoutingResult(BaseModel):
    """Agent 2 structured output."""

    sql_filter_executed: str
    total_providers_in_network: int
    hard_filtered_count: int
    booked_therapist: TherapistCandidate | None = None
    booked_slot: str | None = None
    runner_up_therapists: list[TherapistCandidate] = Field(default_factory=list)
    routing_mode: Literal["INSURANCE_IN_NETWORK", "CASH_PAY_FALLBACK", "NO_SUPPLY_WAITLIST"]
    ranking_engine: str


class CPTAuditResult(BaseModel):
    """Agent 3 structured output."""

    claim_id: str
    cpt_code: str
    cpt_description: str
    modifier: str
    place_of_service: str
    duration_min: int
    is_intake: bool
    audit_status: Literal["CLEAN_READY_TO_SUBMIT", "HOLD_FOR_DOCS", "CASH_PAY_SELF_PAY"]
    missing_docs: list[str]
    gross_billed_usd: float
    expected_payer_reimbursement_usd: float
    patient_copay_usd: float
    cac_attributed_usd: float
    net_expected_margin_usd: float
    requires_hitl_signoff: bool
    audit_notes: str


class CampaignOptimizationAction(BaseModel):
    """Individual ad-campaign bid adjustment."""

    campaign_id: str
    state: str
    payer_id: str
    channel: str
    previous_daily_budget: float
    new_daily_budget: float
    budget_delta_pct: float
    current_cac: float
    net_margin_per_patient: float
    denial_rate: float
    state_capacity_pct: float
    action: Literal["SCALE_UP", "MAINTAIN", "THROTTLE_CAPACITY", "THROTTLE_DENIALS", "PAUSE_REALLOCATE"]
    reason: str


class CACOptimizationResult(BaseModel):
    """Agent 4 structured output."""

    total_budget_before: float
    total_budget_after: float
    projected_net_margin_lift_pct: float
    reallocated_dollars: float
    actions: list[CampaignOptimizationAction]
    executive_summary: str


class AgentTraceStep(BaseModel):
    """Telemetry step for the live right-hand executive trace."""

    agent_id: str
    agent_name: str
    status: Literal["completed", "fallback", "warning", "blocked"]
    latency_ms: int
    deterministic_guardrail: str
    llm_role: str
    payload: dict[str, Any]


class WorkflowRunResponse(BaseModel):
    """Full closed-loop 4-agent orchestrator output."""

    run_id: str
    synthetic_disclaimer: str
    total_latency_ms: int
    outcome_headline: str
    patient_summary: dict[str, Any]
    agent_1_eligibility: EDI271Response
    agent_2_routing: ProviderRoutingResult
    agent_3_cpt_audit: CPTAuditResult
    agent_4_cac_optimizer: CACOptimizationResult
    trace_steps: list[AgentTraceStep]


class AuditToggleRequest(BaseModel):
    """Interactive CPT Pre-Bill Audit simulator payload."""

    payer_id: str = "AETNA_PPO"
    state: str = "NY"
    session_duration_min: Literal[30, 45, 60] = 45
    is_intake: bool = True
    modality: Literal["video", "audio"] = "video"
    has_telehealth_consent: bool = True
    has_risk_assessment: bool = True
    has_diagnosis_pointer: bool = True


class CapacityShockRequest(BaseModel):
    """Simulate a state hitting >=90% capacity or payer denial spike to watch Agent 4 react."""

    state: str = Field(..., min_length=2, max_length=2)
    capacity_pct: float = Field(..., ge=0.0, le=100.0)
    payer_id: str | None = None
    denial_rate: float | None = Field(default=None, ge=0.0, le=1.0)
