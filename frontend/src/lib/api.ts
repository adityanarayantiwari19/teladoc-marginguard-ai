import type {
  CACOptimizationResult,
  CPTAuditResult,
  CardExtractionInput,
  CardPreset,
  DashboardResponse,
  WorkflowRunResponse,
} from "@/types/workflow";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`API ${res.status}: ${detail}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchPresets(): Promise<{
  presets: CardPreset[];
  states: string[];
  payers: Array<{
    payer_id: string;
    payer_name: string;
    plan_type: string;
    behavioral_covered: number;
    base_copay: number;
    denial_rate: number;
  }>;
}> {
  return request("/api/presets");
}

export async function fetchDashboard(): Promise<DashboardResponse> {
  return request("/api/dashboard");
}

export async function runAgenticWorkflow(payload: CardExtractionInput): Promise<WorkflowRunResponse> {
  return request("/api/workflow/run", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function simulatePrebillAudit(payload: {
  payer_id: string;
  state: string;
  session_duration_min: 30 | 45 | 60;
  is_intake: boolean;
  modality: "video" | "audio";
  has_telehealth_consent: boolean;
  has_risk_assessment: boolean;
  has_diagnosis_pointer: boolean;
}): Promise<CPTAuditResult> {
  return request("/api/audit/simulate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function triggerCapacityShock(payload: {
  state: string;
  capacity_pct: number;
  payer_id?: string;
  denial_rate?: number;
}): Promise<CACOptimizationResult> {
  return request("/api/campaigns/capacity-shock", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function resetSimulation(): Promise<{ status: string }> {
  return request("/api/reset", { method: "POST" });
}
