export interface CardPreset {
  preset_id: string;
  label: string;
  badge: string;
  patient_alias: string;
  payer_id: string;
  payer_name: string;
  member_id: string;
  dob: string;
  state: string;
  clinical_preference: string;
  ad_campaign_id: string;
  card_color: string;
}

export interface CardExtractionInput {
  preset_id?: string | null;
  patient_alias: string;
  payer_id?: string | null;
  payer_name?: string | null;
  member_id?: string | null;
  dob?: string | null;
  state: string;
  clinical_preference: string;
  session_duration_min: 30 | 45 | 60;
  is_intake: boolean;
  modality: "video" | "audio";
  has_telehealth_consent: boolean;
  has_risk_assessment: boolean;
  has_diagnosis_pointer: boolean;
  ad_campaign_id?: string | null;
  card_image_base64?: string | null;
  card_mime_type?: string | null;
}

export interface EDI271Response {
  transaction_id: string;
  clearinghouse: string;
  payer_id: string;
  payer_name: string;
  member_id: string;
  state: string;
  coverage_status: "IN_NETWORK_COVERED" | "HIGH_DEDUCTIBLE_ACTIVE" | "OUT_OF_NETWORK";
  in_network: boolean;
  behavioral_health_covered: boolean;
  telehealth_parity: boolean;
  copay_usd: number;
  remaining_deductible_usd: number;
  patient_estimated_responsibility_usd: number;
  expected_payer_reimbursement_90791: number;
  cash_pay_fallback_usd: number | null;
  fallback_recommended: boolean;
  raw_x12_271_summary: Record<string, string>;
}

export interface TherapistCandidate {
  therapist_id: string;
  full_name: string;
  credentials: string;
  licensed_states: string[];
  credentialed_payers: string[];
  specialties: string[];
  open_slots_72h: string[];
  reimbursement_rate: number;
  rating: number;
  capacity_pct: number;
  bio: string;
  match_score: number;
  match_reason: string;
}

export interface ProviderRoutingResult {
  sql_filter_executed: string;
  total_providers_in_network: number;
  hard_filtered_count: number;
  booked_therapist: TherapistCandidate | null;
  booked_slot: string | null;
  runner_up_therapists: TherapistCandidate[];
  routing_mode: "INSURANCE_IN_NETWORK" | "CASH_PAY_FALLBACK" | "NO_SUPPLY_WAITLIST";
  ranking_engine: string;
}

export interface CPTAuditResult {
  claim_id: string;
  cpt_code: string;
  cpt_description: string;
  modifier: string;
  place_of_service: string;
  duration_min: number;
  is_intake: boolean;
  audit_status: "CLEAN_READY_TO_SUBMIT" | "HOLD_FOR_DOCS" | "CASH_PAY_SELF_PAY";
  missing_docs: string[];
  gross_billed_usd: number;
  expected_payer_reimbursement_usd: number;
  patient_copay_usd: number;
  cac_attributed_usd: number;
  net_expected_margin_usd: number;
  requires_hitl_signoff: boolean;
  audit_notes: string;
}

export interface CampaignOptimizationAction {
  campaign_id: string;
  state: string;
  payer_id: string;
  channel: string;
  previous_daily_budget: number;
  new_daily_budget: number;
  budget_delta_pct: number;
  current_cac: number;
  net_margin_per_patient: number;
  denial_rate: number;
  state_capacity_pct: number;
  action: "SCALE_UP" | "MAINTAIN" | "THROTTLE_CAPACITY" | "THROTTLE_DENIALS" | "PAUSE_REALLOCATE";
  reason: string;
}

export interface CACOptimizationResult {
  total_budget_before: number;
  total_budget_after: number;
  projected_net_margin_lift_pct: number;
  reallocated_dollars: number;
  actions: CampaignOptimizationAction[];
  executive_summary: string;
}

export interface AgentTraceStep {
  agent_id: string;
  agent_name: string;
  status: "completed" | "fallback" | "warning" | "blocked";
  latency_ms: number;
  deterministic_guardrail: string;
  llm_role: string;
  payload: Record<string, unknown>;
}

export interface WorkflowRunResponse {
  run_id: string;
  synthetic_disclaimer: string;
  total_latency_ms: number;
  outcome_headline: string;
  patient_summary: Record<string, unknown>;
  agent_1_eligibility: EDI271Response;
  agent_2_routing: ProviderRoutingResult;
  agent_3_cpt_audit: CPTAuditResult;
  agent_4_cac_optimizer: CACOptimizationResult;
  trace_steps: AgentTraceStep[];
}

export interface DashboardResponse {
  synthetic_disclaimer: string;
  teladoc_baseline_context: {
    q3_2026_gaap_net_loss_m: number;
    nine_m_2026_net_loss_m: number;
    nine_m_2026_operating_loss_m: number;
    betterhelp_q3_rev_yoy_pct: number;
    nine_m_2026_ad_spend_m: number;
  };
  kpis: {
    total_simulated_claims: number;
    clean_claim_rate_pct: number;
    pre_bill_holds_prevented: number;
    avg_net_margin_per_visit: number;
    projected_margin_lift_pct: number;
    reallocated_daily_ad_spend: number;
  };
  campaigns: Array<{
    campaign_id: string;
    state: string;
    payer_id: string;
    channel: string;
    daily_budget: number;
    baseline_budget: number;
    current_cac: number;
    conversion_rate: number;
    net_margin_per_patient: number;
    roas_net: number;
    status: string;
    bid_rule: string;
  }>;
  claims: Array<{
    claim_id: string;
    patient_alias: string;
    state: string;
    payer_id: string;
    therapist_id: string;
    cpt_code: string;
    modifier: string;
    audit_status: string;
    missing_docs: string[];
    expected_reimbursement: number;
    copay_collected: number;
    net_margin: number;
  }>;
  therapists: TherapistCandidate[];
  cac_optimization: CACOptimizationResult;
}
