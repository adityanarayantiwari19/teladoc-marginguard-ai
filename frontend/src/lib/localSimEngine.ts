import type {
  CACOptimizationResult,
  CPTAuditResult,
  CampaignOptimizationAction,
  CardExtractionInput,
  CardPreset,
  DashboardResponse,
  EDI271Response,
  TherapistCandidate,
  WorkflowRunResponse,
} from "@/types/workflow";

export const SYNTHETIC_DISCLAIMER =
  "SYNTHETIC ENTERPRISE SIMULATION — Zero real PHI. Production requires HIPAA BAA VPC, KMS encryption, and mandatory human-in-the-loop sign-off on adverse determinations.";

const PRESETS: CardPreset[] = [
  {
    preset_id: "aetna_ny_covered",
    label: "Aetna PPO (NY — In-Network Covered)",
    badge: "IN-NETWORK",
    patient_alias: "Maya T. (Synthetic)",
    payer_id: "AETNA_PPO",
    payer_name: "Aetna PPO",
    member_id: "AET-99418201",
    dob: "1991-06-14",
    state: "NY",
    clinical_preference: "Anxiety & CBT",
    ad_campaign_id: "CMP-NY-BCBS",
    card_color: "#0F766E",
  },
  {
    preset_id: "bcbs_ca_covered",
    label: "BlueCross PPO (CA — High-Margin In-Network)",
    badge: "HIGH MARGIN",
    patient_alias: "Liam V. (Synthetic)",
    payer_id: "BCBS_PPO",
    payer_name: "BlueCross BlueShield PPO",
    member_id: "BCB-44109822",
    dob: "1988-11-03",
    state: "CA",
    clinical_preference: "ADHD & Executive Function",
    ad_campaign_id: "CMP-CA-AETNA",
    card_color: "#1D4ED8",
  },
  {
    preset_id: "cigna_fl_hdhp",
    label: "Cigna HDHP (FL — High-Deductible + 92% Capacity)",
    badge: "HDHP + CAPACITY ALERT",
    patient_alias: "Sofia G. (Synthetic)",
    payer_id: "CIGNA_HDHP",
    payer_name: "Cigna Open Access HDHP",
    member_id: "CIG-HDHP-77210",
    dob: "1994-02-22",
    state: "FL",
    clinical_preference: "Sleep & Insomnia CBT-I",
    ad_campaign_id: "CMP-FL-CIGNA",
    card_color: "#B45309",
  },
  {
    preset_id: "kaiser_ca_oon",
    label: "Kaiser Regional HMO (CA — Out-of-Network Fallback)",
    badge: "OUT-OF-NETWORK",
    patient_alias: "Noah B. (Synthetic)",
    payer_id: "KAISER_OON",
    payer_name: "Kaiser Permanente Regional HMO (OON)",
    member_id: "KPR-00192834",
    dob: "1996-09-19",
    state: "CA",
    clinical_preference: "Anxiety & CBT",
    ad_campaign_id: "CMP-CA-KAISER",
    card_color: "#BE123C",
  },
];

interface PayerRule {
  payer_id: string;
  payer_name: string;
  plan_type: string;
  behavioral_covered: number;
  base_copay: number;
  deductible_applies: number;
  telehealth_parity: number;
  avg_90791: number;
  avg_90834: number;
  avg_90837: number;
  denial_rate: number;
  cash_pay_fallback_rate: number;
}

const initialPayers = (): Record<string, PayerRule> => ({
  AETNA_PPO: { payer_id: "AETNA_PPO", payer_name: "Aetna PPO", plan_type: "PPO", behavioral_covered: 1, base_copay: 25, deductible_applies: 0, telehealth_parity: 1, avg_90791: 168, avg_90834: 134, avg_90837: 160, denial_rate: 0.04, cash_pay_fallback_rate: 65 },
  BCBS_PPO: { payer_id: "BCBS_PPO", payer_name: "BlueCross BlueShield PPO", plan_type: "PPO", behavioral_covered: 1, base_copay: 20, deductible_applies: 0, telehealth_parity: 1, avg_90791: 178, avg_90834: 144, avg_90837: 172, denial_rate: 0.03, cash_pay_fallback_rate: 65 },
  UHC_CHOICE: { payer_id: "UHC_CHOICE", payer_name: "UnitedHealthcare Choice Plus", plan_type: "POS", behavioral_covered: 1, base_copay: 30, deductible_applies: 0, telehealth_parity: 1, avg_90791: 156, avg_90834: 126, avg_90837: 150, denial_rate: 0.07, cash_pay_fallback_rate: 65 },
  CIGNA_HDHP: { payer_id: "CIGNA_HDHP", payer_name: "Cigna Open Access HDHP", plan_type: "HDHP", behavioral_covered: 1, base_copay: 40, deductible_applies: 1, telehealth_parity: 1, avg_90791: 152, avg_90834: 122, avg_90837: 145, denial_rate: 0.09, cash_pay_fallback_rate: 65 },
  KAISER_OON: { payer_id: "KAISER_OON", payer_name: "Kaiser Permanente Regional HMO (OON)", plan_type: "HMO", behavioral_covered: 0, base_copay: 0, deductible_applies: 0, telehealth_parity: 0, avg_90791: 0, avg_90834: 0, avg_90837: 0, denial_rate: 0.92, cash_pay_fallback_rate: 65 },
  MEDICAID_NY: { payer_id: "MEDICAID_NY", payer_name: "NY Medicaid Managed Care", plan_type: "Medicaid", behavioral_covered: 1, base_copay: 0, deductible_applies: 0, telehealth_parity: 1, avg_90791: 112, avg_90834: 90, avg_90837: 105, denial_rate: 0.16, cash_pay_fallback_rate: 45 },
});

const initialTherapists = (): TherapistCandidate[] => [
  { therapist_id: "TH-101", full_name: "Dr. Maya Lin, PsyD", credentials: "PsyD, Licensed Clinical Psychologist", licensed_states: ["NY", "NJ", "CT"], credentialed_payers: ["AETNA_PPO", "BCBS_PPO", "CIGNA_HDHP"], specialties: ["Anxiety & CBT", "Burnout & High-Stress Execs", "Panic Disorder"], open_slots_72h: ["Tomorrow 10:00 AM ET", "Tomorrow 02:30 PM ET", "Thu 11:00 AM ET"], reimbursement_rate: 96, rating: 4.94, capacity_pct: 74, bio: "12 yrs behavioral telehealth, specializing in CBT for acute anxiety and career burnout.", match_score: 0, match_reason: "" },
  { therapist_id: "TH-102", full_name: "Elena Rostova, LCSW", credentials: "LCSW, Clinical Social Worker", licensed_states: ["NY", "PA"], credentialed_payers: ["BCBS_PPO", "UHC_CHOICE", "MEDICAID_NY"], specialties: ["Depression & Mood", "Trauma / EMDR", "Grief & Life Transitions"], open_slots_72h: ["Today 04:00 PM ET", "Tomorrow 01:00 PM ET", "Fri 09:30 AM ET"], reimbursement_rate: 82, rating: 4.89, capacity_pct: 68, bio: "Trauma-informed EMDR and interpersonal therapy.", match_score: 0, match_reason: "" },
  { therapist_id: "TH-103", full_name: "Marcus Vance, LMFT", credentials: "LMFT, Marriage & Family Therapist", licensed_states: ["CA", "WA", "OR"], credentialed_payers: ["AETNA_PPO", "BCBS_PPO", "UHC_CHOICE", "CIGNA_HDHP"], specialties: ["Anxiety & CBT", "Couples & Relational", "ADHD & Executive Function"], open_slots_72h: ["Tomorrow 09:00 AM PT", "Tomorrow 03:00 PM PT", "Thu 04:30 PM PT"], reimbursement_rate: 88, rating: 4.91, capacity_pct: 71, bio: "Evidence-based CBT and relational systems therapist serving West Coast members.", match_score: 0, match_reason: "" },
  { therapist_id: "TH-104", full_name: "Dr. Priya Nair, PhD", credentials: "PhD, Behavioral Health Specialist", licensed_states: ["CA", "TX"], credentialed_payers: ["AETNA_PPO", "CIGNA_HDHP", "BCBS_PPO"], specialties: ["Postpartum & Perinatal", "Anxiety & CBT", "OCD / ERP"], open_slots_72h: ["Tomorrow 11:30 AM PT", "Thu 02:00 PM PT"], reimbursement_rate: 98, rating: 4.97, capacity_pct: 78, bio: "Perinatal mood & anxiety specialist using Exposure and Response Prevention (ERP).", match_score: 0, match_reason: "" },
  { therapist_id: "TH-105", full_name: "Jordan Alvarez, LPC", credentials: "LPC, Licensed Professional Counselor", licensed_states: ["TX", "CO"], credentialed_payers: ["UHC_CHOICE", "BCBS_PPO", "AETNA_PPO"], specialties: ["Depression & Mood", "Substance & Habit Change", "Anxiety & CBT"], open_slots_72h: ["Today 05:30 PM CT", "Tomorrow 12:00 PM CT", "Fri 10:00 AM CT"], reimbursement_rate: 79, rating: 4.85, capacity_pct: 62, bio: "Motivational interviewing and structured CBT.", match_score: 0, match_reason: "" },
  { therapist_id: "TH-106", full_name: "Sophia Chen, LMHC", credentials: "LMHC, Licensed Mental Health Counselor", licensed_states: ["FL", "GA"], credentialed_payers: ["AETNA_PPO", "UHC_CHOICE", "CIGNA_HDHP"], specialties: ["Anxiety & CBT", "Trauma / EMDR", "Sleep & Insomnia CBT-I"], open_slots_72h: ["Fri 04:00 PM ET"], reimbursement_rate: 84, rating: 4.88, capacity_pct: 92, bio: "High-demand Florida clinician specializing in CBT-I insomnia and acute stress.", match_score: 0, match_reason: "" },
  { therapist_id: "TH-107", full_name: "David Okafor, LCSW", credentials: "LCSW, Behavioral Health Clinician", licensed_states: ["IL", "WI"], credentialed_payers: ["BCBS_PPO", "AETNA_PPO", "UHC_CHOICE"], specialties: ["Depression & Mood", "Men's Mental Health", "ADHD & Executive Function"], open_slots_72h: ["Tomorrow 10:30 AM CT", "Thu 01:30 PM CT"], reimbursement_rate: 81, rating: 4.86, capacity_pct: 66, bio: "Midwest telehealth clinician helping adults manage ADHD and depression.", match_score: 0, match_reason: "" },
  { therapist_id: "TH-108", full_name: "Hannah Brooks, PsyD", credentials: "PsyD, Licensed Psychologist", licensed_states: ["NY", "CA"], credentialed_payers: ["AETNA_PPO", "BCBS_PPO"], specialties: ["Trauma / EMDR", "Depression & Mood", "Anxiety & CBT"], open_slots_72h: [], reimbursement_rate: 95, rating: 4.95, capacity_pct: 97, bio: "Bi-coastal senior psychologist (currently at full 72h waitlist capacity).", match_score: 0, match_reason: "" },
];

const initialCampaigns = () => [
  { campaign_id: "CMP-NY-BCBS", state: "NY", payer_id: "BCBS_PPO", channel: "Google Search (In-Network)", daily_budget: 18500, baseline_budget: 18500, current_cac: 48, conversion_rate: 0.34, net_margin_per_patient: 54, roas_net: 2.12, status: "ACTIVE", bid_rule: "SCALE_UP" },
  { campaign_id: "CMP-CA-AETNA", state: "CA", payer_id: "AETNA_PPO", channel: "Meta D2C Behavioral", daily_budget: 16000, baseline_budget: 16000, current_cac: 52, conversion_rate: 0.29, net_margin_per_patient: 44, roas_net: 1.85, status: "ACTIVE", bid_rule: "SCALE_UP" },
  { campaign_id: "CMP-TX-UHC", state: "TX", payer_id: "UHC_CHOICE", channel: "TikTok Telehealth", daily_budget: 12000, baseline_budget: 12000, current_cac: 58, conversion_rate: 0.24, net_margin_per_patient: 38, roas_net: 1.65, status: "ACTIVE", bid_rule: "MAINTAIN" },
  { campaign_id: "CMP-FL-CIGNA", state: "FL", payer_id: "CIGNA_HDHP", channel: "Meta Broad D2C", daily_budget: 14000, baseline_budget: 14000, current_cac: 74, conversion_rate: 0.14, net_margin_per_patient: 12, roas_net: 1.16, status: "THROTTLED", bid_rule: "THROTTLE_CAPACITY" },
  { campaign_id: "CMP-CA-KAISER", state: "CA", payer_id: "KAISER_OON", channel: "Google Generic Therapy", daily_budget: 11500, baseline_budget: 11500, current_cac: 68, conversion_rate: 0.08, net_margin_per_patient: -28, roas_net: 0.58, status: "PAUSED", bid_rule: "PAUSE_REALLOCATE" },
  { campaign_id: "CMP-NY-MEDICAID", state: "NY", payer_id: "MEDICAID_NY", channel: "Programmatic Display", daily_budget: 8000, baseline_budget: 8000, current_cac: 46, conversion_rate: 0.19, net_margin_per_patient: -14, roas_net: 0.7, status: "THROTTLED", bid_rule: "THROTTLE_DENIALS" },
];

const initialClaims = () => [
  { claim_id: "CLM-9001", patient_alias: "Jordan K.", state: "NY", payer_id: "BCBS_PPO", therapist_id: "TH-101", cpt_code: "90791", modifier: "95", audit_status: "CLEAN_READY_TO_SUBMIT", missing_docs: [] as string[], expected_reimbursement: 178, copay_collected: 20, net_margin: 54 },
  { claim_id: "CLM-9002", patient_alias: "Taylor R.", state: "CA", payer_id: "AETNA_PPO", therapist_id: "TH-103", cpt_code: "90834", modifier: "95", audit_status: "CLEAN_READY_TO_SUBMIT", missing_docs: [] as string[], expected_reimbursement: 134, copay_collected: 25, net_margin: 19 },
  { claim_id: "CLM-9003", patient_alias: "Morgan S.", state: "TX", payer_id: "UHC_CHOICE", therapist_id: "TH-105", cpt_code: "90837", modifier: "95", audit_status: "CLEAN_READY_TO_SUBMIT", missing_docs: [] as string[], expected_reimbursement: 150, copay_collected: 30, net_margin: 43 },
  { claim_id: "CLM-9004", patient_alias: "Casey L.", state: "FL", payer_id: "CIGNA_HDHP", therapist_id: "TH-106", cpt_code: "90791", modifier: "95", audit_status: "HOLD_FOR_DOCS", missing_docs: ["suicide_risk_assessment"], expected_reimbursement: 152, copay_collected: 40, net_margin: -6 },
  { claim_id: "CLM-9005", patient_alias: "Riley P.", state: "NY", payer_id: "MEDICAID_NY", therapist_id: "TH-102", cpt_code: "90834", modifier: "95", audit_status: "CLEAN_READY_TO_SUBMIT", missing_docs: [] as string[], expected_reimbursement: 90, copay_collected: 0, net_margin: -38 },
];

const stateStore = {
  payers: initialPayers(),
  therapists: initialTherapists(),
  campaigns: initialCampaigns(),
  claims: initialClaims(),
};

const uid = (n: number) => Math.random().toString(16).slice(2, 2 + n).toUpperCase();

function computeCAC(persist: boolean): CACOptimizationResult {
  const capTotals: Record<string, number[]> = {};
  for (const t of stateStore.therapists) {
    for (const s of t.licensed_states) {
      capTotals[s] = capTotals[s] || [];
      capTotals[s].push(t.capacity_pct);
    }
  }
  const stateCaps: Record<string, number> = {};
  for (const [s, arr] of Object.entries(capTotals)) {
    stateCaps[s] = Math.round((arr.reduce((a, b) => a + b, 0) / arr.length) * 10) / 10;
  }

  let freed = 0;
  let totalBefore = 0;

  const staged = stateStore.campaigns.map((cmp) => {
    totalBefore += cmp.daily_budget;
    const capPct = stateCaps[cmp.state] ?? 75;
    const denialRate = stateStore.payers[cmp.payer_id]?.denial_rate ?? 0.05;
    const matchingClaims = stateStore.claims.filter((c) => c.state === cmp.state && c.payer_id === cmp.payer_id);
    const netMargin = matchingClaims.length
      ? Math.round((matchingClaims.reduce((a, c) => a + c.net_margin, 0) / matchingClaims.length) * 100) / 100
      : cmp.net_margin_per_patient;

    let action: CampaignOptimizationAction["action"] = "MAINTAIN";
    let newBudget = cmp.daily_budget;
    let reason = `Balanced unit economics ($${netMargin.toFixed(2)}/pt) at ${capPct.toFixed(1)}% ${cmp.state} capacity.`;

    if (denialRate >= 0.5 || netMargin <= -15) {
      action = "PAUSE_REALLOCATE";
      newBudget = Math.round(cmp.daily_budget * 0.15 * 100) / 100;
      reason = `High denial/OON rate (${Math.round(denialRate * 100)}%) & negative net margin ($${netMargin.toFixed(2)}). Redirected to Cash-Pay / In-Network.`;
    } else if (capPct >= 90) {
      action = "THROTTLE_CAPACITY";
      newBudget = Math.round(cmp.daily_budget * 0.55 * 100) / 100;
      reason = `${cmp.state} therapist supply at ${capPct.toFixed(1)}% (>=90% threshold). Throttled bids to prevent intake waitlist churn.`;
    } else if (denialRate >= 0.12 || netMargin < 5) {
      action = "THROTTLE_DENIALS";
      newBudget = Math.round(cmp.daily_budget * 0.65 * 100) / 100;
      reason = `Elevated denial rate (${(denialRate * 100).toFixed(1)}%) compressing unit economics ($${netMargin.toFixed(2)}/pt).`;
    } else if (netMargin >= 30 && capPct < 85) {
      action = "SCALE_UP";
      reason = `High net margin ($${netMargin.toFixed(2)}/pt) with ${(100 - capPct).toFixed(1)}% open ${cmp.state} therapist capacity.`;
    }

    if (cmp.daily_budget - newBudget > 0) {
      freed += cmp.daily_budget - newBudget;
    }

    return { cmp, capPct, denialRate, netMargin, action, newBudget, reason };
  });

  let winners = staged.filter((s) => s.action === "SCALE_UP");
  if (!winners.length) winners = staged.filter((s) => s.action === "MAINTAIN");

  if (freed > 0 && winners.length) {
    const wSum = winners.reduce((a, w) => a + Math.max(w.netMargin, 10), 0);
    for (const w of winners) {
      const add = Math.round((freed * (Math.max(w.netMargin, 10) / wSum)) * 100) / 100;
      w.newBudget = Math.round((w.newBudget + add) * 100) / 100;
      w.reason += ` +$${Math.round(add).toLocaleString()}/day shifted from throttled cohorts.`;
    }
  }

  let totalAfter = 0;
  let wBefore = 0;
  let wAfter = 0;
  const actions: CampaignOptimizationAction[] = staged.map((item) => {
    const prev = item.cmp.daily_budget;
    const next = item.newBudget;
    totalAfter += next;
    wBefore += (prev / item.cmp.current_cac) * item.netMargin;
    wAfter += (next / item.cmp.current_cac) * item.netMargin;
    const deltaPct = prev > 0 ? Math.round(((next - prev) / prev) * 1000) / 10 : 0;

    if (persist) {
      item.cmp.daily_budget = next;
      item.cmp.net_margin_per_patient = item.netMargin;
      item.cmp.bid_rule = item.action;
      item.cmp.status = item.action === "PAUSE_REALLOCATE" ? "PAUSED" : item.action.includes("THROTTLE") ? "THROTTLED" : "ACTIVE";
    }

    return {
      campaign_id: item.cmp.campaign_id,
      state: item.cmp.state,
      payer_id: item.cmp.payer_id,
      channel: item.cmp.channel,
      previous_daily_budget: prev,
      new_daily_budget: next,
      budget_delta_pct: deltaPct,
      current_cac: item.cmp.current_cac,
      net_margin_per_patient: item.netMargin,
      denial_rate: item.denialRate,
      state_capacity_pct: item.capPct,
      action: item.action,
      reason: item.reason,
    };
  });

  const lift = Math.abs(wBefore) > 1e-6 ? Math.round(((wAfter - wBefore) / Math.abs(wBefore)) * 1000) / 10 : 0;
  return {
    total_budget_before: Math.round(totalBefore * 100) / 100,
    total_budget_after: Math.round(totalAfter * 100) / 100,
    projected_net_margin_lift_pct: lift,
    reallocated_dollars: Math.round(freed * 100) / 100,
    actions,
    executive_summary: `Reallocated $${Math.round(freed).toLocaleString()}/day out of saturated/high-denial cohorts into ${winners.length} high-margin in-network campaigns (+${lift.toFixed(1)}% projected daily net contribution).`,
  };
}

export const localSim = {
  getPresets: () => ({
    presets: PRESETS,
    states: ["NY", "CA", "TX", "FL", "IL"],
    payers: Object.values(stateStore.payers),
  }),

  getDashboard: (): DashboardResponse => {
    const total = stateStore.claims.length;
    const clean = stateStore.claims.filter((c) => c.audit_status === "CLEAN_READY_TO_SUBMIT").length;
    const holds = stateStore.claims.filter((c) => c.audit_status === "HOLD_FOR_DOCS").length;
    const avgM = total ? Math.round((stateStore.claims.reduce((a, c) => a + c.net_margin, 0) / total) * 100) / 100 : 0;
    const cacOpt = computeCAC(false);

    return {
      synthetic_disclaimer: SYNTHETIC_DISCLAIMER,
      teladoc_baseline_context: {
        q3_2026_gaap_net_loss_m: 26.93,
        nine_m_2026_net_loss_m: 129.68,
        nine_m_2026_operating_loss_m: 126.96,
        betterhelp_q3_rev_yoy_pct: -13.0,
        nine_m_2026_ad_spend_m: 418.9,
      },
      kpis: {
        total_simulated_claims: total,
        clean_claim_rate_pct: total ? Math.round((clean / total) * 1000) / 10 : 100,
        pre_bill_holds_prevented: holds,
        avg_net_margin_per_visit: avgM,
        projected_margin_lift_pct: cacOpt.projected_net_margin_lift_pct,
        reallocated_daily_ad_spend: cacOpt.reallocated_dollars,
      },
      campaigns: stateStore.campaigns.map((c) => ({ ...c })),
      claims: [...stateStore.claims].reverse(),
      therapists: stateStore.therapists,
      cac_optimization: cacOpt,
    };
  },

  simulateAudit: (payload: {
    payer_id: string;
    state: string;
    session_duration_min: 30 | 45 | 60;
    is_intake: boolean;
    modality: "video" | "audio";
    has_telehealth_consent: boolean;
    has_risk_assessment: boolean;
    has_diagnosis_pointer: boolean;
  }): CPTAuditResult => {
    const payer = stateStore.payers[payload.payer_id.toUpperCase()];
    const inNet = Boolean(payer?.behavioral_covered);
    const code = payload.is_intake ? "90791" : payload.session_duration_min >= 53 ? "90837" : "90834";
    const desc =
      code === "90791"
        ? "Psychiatric Diagnostic Evaluation (Initial Intake)"
        : code === "90837"
        ? "Psychotherapy, 60 minutes with patient"
        : "Psychotherapy, 45 minutes with patient";
    const modifier = payload.modality === "video" ? "95" : "93";
    const missing: string[] = [];
    if (!payload.has_telehealth_consent) missing.push("telehealth_informed_consent");
    if (!payload.has_risk_assessment) missing.push("suicide_risk_assessment");
    if (!payload.has_diagnosis_pointer) missing.push("icd10_diagnosis_pointer");

    const reimb = !inNet ? 0 : code === "90791" ? payer.avg_90791 : code === "90837" ? payer.avg_90837 : payer.avg_90834;
    const copay = inNet ? payer.base_copay : payer?.cash_pay_fallback_rate ?? 65;
    const denial = payer?.denial_rate ?? 0.05;
    const netMargin = !inNet
      ? Math.round((copay - 88 * 0.65 - 50) * 100) / 100
      : missing.length
      ? Math.round((reimb + copay - 88 - 50) * 100) / 100
      : Math.round((reimb * (1 - denial) + copay - 88 - 50) * 100) / 100;

    return {
      claim_id: `CLM-${uid(6)}`,
      cpt_code: code,
      cpt_description: desc,
      modifier,
      place_of_service: "10",
      duration_min: payload.session_duration_min,
      is_intake: payload.is_intake,
      audit_status: !inNet ? "CASH_PAY_SELF_PAY" : missing.length ? "HOLD_FOR_DOCS" : "CLEAN_READY_TO_SUBMIT",
      missing_docs: missing,
      gross_billed_usd: code === "90791" ? 190 : code === "90837" ? 175 : 145,
      expected_payer_reimbursement_usd: reimb,
      patient_copay_usd: copay,
      cac_attributed_usd: 50,
      net_expected_margin_usd: netMargin,
      requires_hitl_signoff: inNet && missing.length > 0,
      audit_notes: !inNet
        ? `Out-of-network bypass: avoided $0 denial by converting patient to $${copay.toFixed(2)} sliding-scale cash-pay visit.`
        : missing.length
        ? `PRE-BILL INTERCEPT: Held claim before clearinghouse submission. Missing ${missing.join(", ")}. Clinician & billing HITL sign-off required.`
        : `Clean claim verified: CPT ${code} + Modifier ${modifier} (POS 10). Denial risk ${(denial * 100).toFixed(1)}%.`,
    };
  },

  runWorkflow: (input: CardExtractionInput): WorkflowRunResponse => {
    const preset = PRESETS.find((p) => p.preset_id === input.preset_id);
    const payerId = (input.payer_id || preset?.payer_id || "AETNA_PPO").toUpperCase();
    const state = (input.state || preset?.state || "NY").toUpperCase();
    const memberId = input.member_id || preset?.member_id || "SYN-551029";
    const patientAlias = input.patient_alias || preset?.patient_alias || "Alex M. (Synthetic)";
    const payer = stateStore.payers[payerId];
    const inNetwork = Boolean(payer?.behavioral_covered);
    const hdhp = Boolean(payer?.deductible_applies) || memberId.toUpperCase().includes("HDHP");

    const a1: EDI271Response = !inNetwork
      ? {
          transaction_id: `271-${uid(10)}`,
          clearinghouse: "Stedi-Mock Clearinghouse (Deterministic X12 271)",
          payer_id: payerId,
          payer_name: payer?.payer_name || payerId,
          member_id: memberId,
          state,
          coverage_status: "OUT_OF_NETWORK",
          in_network: false,
          behavioral_health_covered: false,
          telehealth_parity: false,
          copay_usd: 0,
          remaining_deductible_usd: 0,
          patient_estimated_responsibility_usd: payer?.cash_pay_fallback_rate ?? 65,
          expected_payer_reimbursement_90791: 0,
          cash_pay_fallback_usd: payer?.cash_pay_fallback_rate ?? 65,
          fallback_recommended: true,
          raw_x12_271_summary: { ST: "271*0001*005010X279A1", EB_01: "N (Out-of-Network)", MSG: "Instant $65 Cash-Pay Fallback" },
        }
      : {
          transaction_id: `271-${uid(10)}`,
          clearinghouse: "Stedi-Mock Clearinghouse (Deterministic X12 271)",
          payer_id: payer.payer_id,
          payer_name: payer.payer_name,
          member_id: memberId,
          state,
          coverage_status: hdhp ? "HIGH_DEDUCTIBLE_ACTIVE" : "IN_NETWORK_COVERED",
          in_network: true,
          behavioral_health_covered: true,
          telehealth_parity: true,
          copay_usd: payer.base_copay,
          remaining_deductible_usd: hdhp ? 420 : 0,
          patient_estimated_responsibility_usd: hdhp ? Math.min(payer.avg_90791, 420) : payer.base_copay,
          expected_payer_reimbursement_90791: payer.avg_90791,
          cash_pay_fallback_usd: null,
          fallback_recommended: false,
          raw_x12_271_summary: { ST: "271*0001*005010X279A1", EB_01: hdhp ? "C (Deductible Active)" : `B (Copay $${payer.base_copay})`, MODIFIER_PARITY: "95" },
        };

    const filtered = stateStore.therapists
      .filter((t) => t.licensed_states.includes(state) && t.open_slots_72h.length > 0 && (!inNetwork || t.credentialed_payers.includes(payerId)))
      .map((t) => {
        const prefTokens = input.clinical_preference.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
        const text = `${t.specialties.join(" ")} ${t.bio}`.toLowerCase();
        const hits = prefTokens.filter((tok) => text.includes(tok));
        return {
          ...t,
          match_score: Math.round((t.rating * 10 + Math.min(hits.length * 12, 30) + Math.max(0, (100 - t.capacity_pct) * 0.25)) * 100) / 100,
          match_reason: hits.length ? `Specialty match (${hits.join(", ")}), ${t.rating}★, ${t.open_slots_72h.length} slots in 72h` : `High clinical rating (${t.rating}★), ${t.open_slots_72h.length} slots in 72h`,
        };
      })
      .sort((a, b) => b.match_score - a.match_score);

    const booked = filtered[0] || null;
    const a2 = {
      sql_filter_executed: `SELECT * FROM therapists WHERE licensed_states LIKE '%"${state}"%' ${inNetwork ? `AND credentialed_payers LIKE '%"${payerId}"%' ` : ""}AND json_array_length(open_slots_72h) > 0`,
      total_providers_in_network: stateStore.therapists.length,
      hard_filtered_count: filtered.length,
      booked_therapist: booked,
      booked_slot: booked ? booked.open_slots_72h[0] : null,
      runner_up_therapists: filtered.slice(1, 3),
      routing_mode: !booked ? ("NO_SUPPLY_WAITLIST" as const) : inNetwork ? ("INSURANCE_IN_NETWORK" as const) : ("CASH_PAY_FALLBACK" as const),
      ranking_engine: booked ? "Deterministic Specialty & Capacity Scorer" : "Deterministic SQL Guardrail (0 supply matched)",
    };

    const a3 = localSim.simulateAudit({
      payer_id: payerId,
      state,
      session_duration_min: input.session_duration_min,
      is_intake: input.is_intake,
      modality: input.modality,
      has_telehealth_consent: input.has_telehealth_consent,
      has_risk_assessment: input.has_risk_assessment,
      has_diagnosis_pointer: input.has_diagnosis_pointer,
    });
    // Adjust net margin for booked therapist rate & campaign CAC
    const cmp = stateStore.campaigns.find((c) => c.campaign_id === (input.ad_campaign_id || preset?.ad_campaign_id));
    const cac = cmp?.current_cac ?? 52;
    const tCost = booked?.reimbursement_rate ?? 85;
    a3.cac_attributed_usd = cac;
    a3.net_expected_margin_usd = !inNetwork
      ? Math.round(((a1.cash_pay_fallback_usd ?? 65) - tCost * 0.65 - cac) * 100) / 100
      : Math.round((a3.expected_payer_reimbursement_usd * (1 - (payer?.denial_rate ?? 0.05)) + a1.copay_usd - tCost - cac) * 100) / 100;

    stateStore.claims.push({
      claim_id: a3.claim_id,
      patient_alias: patientAlias,
      state,
      payer_id: payerId,
      therapist_id: booked?.therapist_id || "UNASSIGNED",
      cpt_code: a3.cpt_code,
      modifier: a3.modifier,
      audit_status: a3.audit_status,
      missing_docs: a3.missing_docs,
      expected_reimbursement: a3.expected_payer_reimbursement_usd,
      copay_collected: a3.patient_copay_usd,
      net_margin: a3.net_expected_margin_usd,
    });

    const a4 = computeCAC(true);

    return {
      run_id: `RUN-${uid(8)}`,
      synthetic_disclaimer: SYNTHETIC_DISCLAIMER,
      total_latency_ms: 34,
      outcome_headline: !inNetwork
        ? `Out-of-Network Bypass -> Converted to $${a1.cash_pay_fallback_usd} Cash-Pay Offer with ${booked?.full_name || "Waitlist"}`
        : `Matched In-Network ($${a1.patient_estimated_responsibility_usd} responsibility) -> ${booked?.full_name || "Waitlist"} -> CPT ${a3.cpt_code}+${a3.modifier} (+$${a3.net_expected_margin_usd.toFixed(2)} Net Margin)`,
      patient_summary: { patient_alias: patientAlias, state, payer_name: a1.payer_name },
      agent_1_eligibility: a1,
      agent_2_routing: a2,
      agent_3_cpt_audit: a3,
      agent_4_cac_optimizer: a4,
      trace_steps: [
        { agent_id: "agent_1", agent_name: "Intake & EDI 270/271 Eligibility", status: a1.in_network ? (a1.coverage_status === "HIGH_DEDUCTIBLE_ACTIVE" ? "warning" : "completed") : "fallback", latency_ms: 11, deterministic_guardrail: "X12 270/271 Clearinghouse Lookup", llm_role: "Deterministic Sample Card OCR", payload: { edi_271: a1 } },
        { agent_id: "agent_2", agent_name: "Licensed Provider-Capacity Router", status: !booked ? "blocked" : inNetwork ? "completed" : "fallback", latency_ms: 8, deterministic_guardrail: a2.sql_filter_executed, llm_role: a2.ranking_engine, payload: a2 },
        { agent_id: "agent_3", agent_name: "Behavioral CPT & Pre-Bill Audit", status: a3.audit_status === "HOLD_FOR_DOCS" ? "warning" : a3.audit_status === "CASH_PAY_SELF_PAY" ? "fallback" : "completed", latency_ms: 7, deterministic_guardrail: `AMA CPT Rule (${a3.cpt_code} + Mod ${a3.modifier}, POS 10)`, llm_role: "Structured Clinical Note Metadata Audit", payload: a3 as unknown as Record<string, unknown> },
        { agent_id: "agent_4", agent_name: "Margin-Aware CAC & Ad-Bid Optimizer", status: "completed", latency_ms: 8, deterministic_guardrail: "Cohort Margin + >=90% State Capacity + Denial-Rate Bid Throttling", llm_role: "Closed-Loop Budget Reallocation Policy", payload: a4 as unknown as Record<string, unknown> },
      ],
    };
  },

  shockCapacity: (payload: { state: string; capacity_pct: number; payer_id?: string; denial_rate?: number }): CACOptimizationResult => {
    const st = payload.state.toUpperCase();
    for (const t of stateStore.therapists) {
      if (t.licensed_states.includes(st)) {
        t.capacity_pct = payload.capacity_pct;
      }
    }
    if (payload.payer_id && payload.denial_rate !== undefined && stateStore.payers[payload.payer_id.toUpperCase()]) {
      stateStore.payers[payload.payer_id.toUpperCase()].denial_rate = payload.denial_rate;
    }
    return computeCAC(true);
  },

  reset: () => {
    stateStore.payers = initialPayers();
    stateStore.therapists = initialTherapists();
    stateStore.campaigns = initialCampaigns();
    stateStore.claims = initialClaims();
    return { status: "reset_complete" };
  },
};
