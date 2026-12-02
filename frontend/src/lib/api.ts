import type {
  CACOptimizationResult,
  CPTAuditResult,
  CardExtractionInput,
  CardPreset,
  DashboardResponse,
  WorkflowRunResponse,
} from "@/types/workflow";
import { localSim } from "@/lib/localSimEngine";

const EXPLICIT_API = process.env.NEXT_PUBLIC_API_URL || "";

function shouldTryRemoteBackend(): boolean {
  if (EXPLICIT_API) return true;
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    return host === "localhost" || host === "127.0.0.1";
  }
  return false;
}

async function requestWithFallback<T>(path: string, fallback: () => T, init?: RequestInit): Promise<T> {
  if (!shouldTryRemoteBackend()) {
    return fallback();
  }
  const base = EXPLICIT_API || "http://127.0.0.1:8000";
  try {
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`API ${res.status}`);
    return (await res.json()) as T;
  } catch {
    return fallback();
  }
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
  return requestWithFallback("/api/presets", () => localSim.getPresets());
}

export async function fetchDashboard(): Promise<DashboardResponse> {
  return requestWithFallback("/api/dashboard", () => localSim.getDashboard());
}

export async function runAgenticWorkflow(payload: CardExtractionInput): Promise<WorkflowRunResponse> {
  return requestWithFallback(
    "/api/workflow/run",
    () => localSim.runWorkflow(payload),
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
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
  return requestWithFallback(
    "/api/audit/simulate",
    () => localSim.simulateAudit(payload),
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function triggerCapacityShock(payload: {
  state: string;
  capacity_pct: number;
  payer_id?: string;
  denial_rate?: number;
}): Promise<CACOptimizationResult> {
  return requestWithFallback(
    "/api/campaigns/capacity-shock",
    () => localSim.shockCapacity(payload),
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function resetSimulation(): Promise<{ status: string }> {
  return requestWithFallback("/api/reset", () => localSim.reset(), { method: "POST" });
}
