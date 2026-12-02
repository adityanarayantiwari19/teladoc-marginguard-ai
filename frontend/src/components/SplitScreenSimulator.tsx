"use client";

import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  Loader2,
  Play,
  Upload,
} from "lucide-react";
import type { CardExtractionInput, CardPreset, WorkflowRunResponse } from "@/types/workflow";

interface SplitScreenSimulatorProps {
  presets: CardPreset[];
  states: string[];
  onRunWorkflow: (input: CardExtractionInput) => Promise<void>;
  result: WorkflowRunResponse | null;
  running: boolean;
  onFocusAgent: (agentIdx: number) => void;
}

const PREFERENCES = [
  "Anxiety & CBT",
  "Depression & Mood",
  "Trauma / EMDR",
  "ADHD & Executive Function",
  "Sleep & Insomnia CBT-I",
  "Postpartum & Perinatal",
];

export default function SplitScreenSimulator({
  presets,
  states,
  onRunWorkflow,
  result,
  running,
  onFocusAgent,
}: SplitScreenSimulatorProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>("aetna_ny_covered");
  const [patientAlias, setPatientAlias] = useState("Maya T. (Synthetic)");
  const [stateCode, setStateCode] = useState("NY");
  const [clinicalPref, setClinicalPref] = useState("Anxiety & CBT");
  const [durationMin, setDurationMin] = useState<30 | 45 | 60>(60);
  const [isIntake, setIsIntake] = useState(true);
  const [modality, setModality] = useState<"video" | "audio">("video");
  const [hasConsent, setHasConsent] = useState(true);
  const [hasRisk, setHasRisk] = useState(true);
  const [hasDx, setHasDx] = useState(true);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [uploadedBase64, setUploadedBase64] = useState<string | null>(null);
  const [uploadedMime, setUploadedMime] = useState<string | null>(null);
  const [expandedAgent, setExpandedAgent] = useState<string>("agent_1");

  const activePreset = presets.find((p) => p.preset_id === selectedPresetId) || presets[0];

  const handleSelectPreset = (preset: CardPreset) => {
    setSelectedPresetId(preset.preset_id);
    setPatientAlias(preset.patient_alias);
    setStateCode(preset.state);
    setClinicalPref(preset.clinical_preference);
    setUploadedPreview(null);
    setUploadedBase64(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert("File exceeds 5 MB limit.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setUploadedPreview(dataUrl);
      setUploadedBase64(dataUrl.split(",")[1] || "");
      setUploadedMime(file.type || "image/png");
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onFocusAgent(1);
    await onRunWorkflow({
      preset_id: uploadedBase64 ? null : selectedPresetId,
      patient_alias: patientAlias,
      payer_id: activePreset?.payer_id || "AETNA_PPO",
      payer_name: activePreset?.payer_name || "Aetna PPO",
      member_id: activePreset?.member_id || "AET-99418201",
      dob: activePreset?.dob || "1991-06-14",
      state: stateCode,
      clinical_preference: clinicalPref,
      session_duration_min: durationMin,
      is_intake: isIntake,
      modality,
      has_telehealth_consent: hasConsent,
      has_risk_assessment: hasRisk,
      has_diagnosis_pointer: hasDx,
      ad_campaign_id: activePreset?.ad_campaign_id || "CMP-NY-BCBS",
      card_image_base64: uploadedBase64,
      card_mime_type: uploadedMime,
    });
    onFocusAgent(4);
  };

  const a1 = result?.agent_1_eligibility;
  const a2 = result?.agent_2_routing;

  return (
    <section id="simulator" className="relative z-10 py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto border-t border-hairline">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-pine mb-2">
            01 · Live Intake & Routing Workbench
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
            Patient coverage check &amp; executive execution trace
          </h2>
          <p className="text-mutedInk mt-1.5 max-w-2xl text-sm">
            Test in-network, high-deductible, and out-of-network cards on the left. Inspect the deterministic EDI 271 response, SQL licensure query, CPT audit, and ad-bid shift on the right.
          </p>
        </div>
        {result && (
          <div className="text-xs font-mono text-mutedInk bg-white px-3 py-1.5 rounded-md border border-hairline tabular-nums">
            {result.run_id} · {result.total_latency_ms} ms
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: MEMBER INTAKE PORTAL */}
        <div className="lg:col-span-5 studio-card rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">Member Intake</h3>
              <p className="text-xs text-mutedInk">BetterHelp / Teladoc onboarding view</p>
            </div>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-stone-100 text-mutedInk border border-hairline">
              Synthetic
            </span>
          </div>

          {/* Preset cards */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-ink">Sample insurance card</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {presets.map((p) => {
                const selected = p.preset_id === selectedPresetId && !uploadedBase64;
                return (
                  <button
                    key={p.preset_id}
                    type="button"
                    onClick={() => handleSelectPreset(p)}
                    className={`text-left p-2.5 rounded-lg border transition-colors ${
                      selected
                        ? "bg-pine/[0.06] border-pine text-ink"
                        : "bg-white border-hairline hover:border-stone-400 text-ink"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold truncate">
                        {p.payer_name.split(" ")[0]} ({p.state})
                      </span>
                      <span className="text-[10px] font-mono text-mutedInk">{p.badge}</span>
                    </div>
                    <p className="text-[11px] font-mono text-mutedInk mt-0.5 truncate">{p.member_id}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Physical-style synthetic insurance card mockup */}
          <div className="rounded-xl border border-hairline bg-white overflow-hidden shadow-sm">
            {uploadedPreview ? (
              <img src={uploadedPreview} alt="Uploaded Synthetic Card" className="w-full h-36 object-cover" />
            ) : (
              <div>
                <div
                  className="px-4 py-2.5 flex items-center justify-between text-white"
                  style={{ backgroundColor: activePreset?.card_color || "#0F5C54" }}
                >
                  <span className="font-display font-semibold text-xs tracking-wide">
                    {activePreset?.payer_name || "Aetna PPO"}
                  </span>
                  <span className="text-[10px] font-mono uppercase opacity-85">Sample ID Card</span>
                </div>
                <div className="p-4 grid grid-cols-3 gap-3 text-xs bg-[#FCFBF8]">
                  <div>
                    <div className="text-[10px] font-mono uppercase text-mutedInk">Member</div>
                    <div className="font-medium text-ink truncate mt-0.5">{patientAlias}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase text-mutedInk">Member ID</div>
                    <div className="font-mono text-ink mt-0.5">{activePreset?.member_id}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase text-mutedInk">State / DOB</div>
                    <div className="font-mono text-ink mt-0.5">
                      {stateCode} · {activePreset?.dob}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-mutedInk mb-1">State of residence</label>
                <select
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  className="w-full rounded-md bg-white border border-hairline px-2.5 py-2 text-xs text-ink focus:outline-none focus:border-pine"
                >
                  {states.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                  <option value="WY">WY (No licensed supply)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-mutedInk mb-1">Care focus</label>
                <select
                  value={clinicalPref}
                  onChange={(e) => setClinicalPref(e.target.value)}
                  className="w-full rounded-md bg-white border border-hairline px-2.5 py-2 text-xs text-ink focus:outline-none focus:border-pine"
                >
                  {PREFERENCES.map((pref) => (
                    <option key={pref} value={pref}>
                      {pref}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-mutedInk mb-1">Visit type</label>
                <select
                  value={isIntake ? "intake" : "followup"}
                  onChange={(e) => setIsIntake(e.target.value === "intake")}
                  className="w-full rounded-md bg-white border border-hairline px-2 py-2 text-xs text-ink"
                >
                  <option value="intake">Intake (90791)</option>
                  <option value="followup">Follow-up</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-mutedInk mb-1">Length</label>
                <select
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value) as 30 | 45 | 60)}
                  className="w-full rounded-md bg-white border border-hairline px-2 py-2 text-xs text-ink"
                >
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-mutedInk mb-1">Format</label>
                <select
                  value={modality}
                  onChange={(e) => setModality(e.target.value as "video" | "audio")}
                  className="w-full rounded-md bg-white border border-hairline px-2 py-2 text-xs text-ink"
                >
                  <option value="video">Video (95)</option>
                  <option value="audio">Audio (93)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <label className="inline-flex items-center gap-1.5 text-pine hover:underline cursor-pointer font-medium">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadedBase64 ? "Card uploaded" : "Upload card image"}</span>
                <input type="file" accept="image/png,image/jpeg" onChange={handleFileUpload} className="hidden" />
              </label>

              <div className="flex items-center gap-3 text-mutedInk">
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={hasConsent} onChange={(e) => setHasConsent(e.target.checked)} className="accent-pine" />
                  Consent
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={hasRisk} onChange={(e) => setHasRisk(e.target.checked)} className="accent-pine" />
                  Risk note
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={hasDx} onChange={(e) => setHasDx(e.target.checked)} className="accent-pine" />
                  ICD-10
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={running}
              className="w-full py-2.5 px-4 rounded-lg font-medium text-sm bg-pine hover:bg-[#0B4942] text-white transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {running ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Running verification...
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" /> Verify coverage &amp; match clinician
                </>
              )}
            </button>
          </form>

          {/* Patient outcome */}
          {result && a1 && a2 && (
            <div
              className={`rounded-lg p-4 border ${
                a1.fallback_recommended
                  ? "bg-rose-50/80 border-rose-200"
                  : a1.coverage_status === "HIGH_DEDUCTIBLE_ACTIVE"
                  ? "bg-amber-50/80 border-amber-200"
                  : "bg-emerald-50/70 border-emerald-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                  {a1.fallback_recommended ? (
                    <AlertCircle className="w-4 h-4 text-rose-700 shrink-0" />
                  ) : (
                    <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                  )}
                  <span>
                    {a1.fallback_recommended
                      ? "Out-of-network · Cash-pay offer"
                      : a1.coverage_status === "HIGH_DEDUCTIBLE_ACTIVE"
                      ? "In-network · High-deductible plan"
                      : "In-network verified · Booked"}
                  </span>
                </div>
                <span className="text-sm font-mono font-semibold text-ink tabular-nums">
                  ${a1.patient_estimated_responsibility_usd.toFixed(2)}
                </span>
              </div>

              {a2.booked_therapist ? (
                <div className="text-xs text-mutedInk space-y-1">
                  <div className="flex items-center gap-1.5 font-medium text-ink">
                    <Calendar className="w-3.5 h-3.5 text-pine" />
                    {a2.booked_therapist.full_name} · {a2.booked_slot}
                  </div>
                  <p>{a2.booked_therapist.match_reason}</p>
                </div>
              ) : (
                <p className="text-xs text-rose-800">
                  No clinician passed state licensure and 72-hour slot checks in {a1.state}. Member routed to supply waitlist.
                </p>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: EXECUTIVE TRACE INSPECTOR */}
        <div className="lg:col-span-7 studio-card rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">Agent Execution Trace</h3>
              <p className="text-xs text-mutedInk">Deterministic guardrails + LLM ranking payloads</p>
            </div>
            {result && (
              <span className="text-xs font-mono px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 tabular-nums">
                Net margin: ${result.agent_3_cpt_audit.net_expected_margin_usd.toFixed(2)}
              </span>
            )}
          </div>

          {!result ? (
            <div className="py-16 text-center text-mutedInk text-sm">
              Run a member card check on the left to inspect each agent&apos;s output, latency, and SQL/X12 guardrails.
            </div>
          ) : (
            <div className="space-y-2.5">
              {result.trace_steps.map((step, idx) => {
                const isOpen = expandedAgent === step.agent_id;
                const statusClass =
                  step.status === "completed"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : step.status === "fallback"
                    ? "bg-rose-50 text-rose-800 border-rose-200"
                    : step.status === "warning"
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-red-50 text-red-800 border-red-200";

                return (
                  <div
                    key={step.agent_id}
                    className="rounded-lg border border-hairline bg-[#FAF9F6] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedAgent(isOpen ? "" : step.agent_id);
                        onFocusAgent(idx + 1);
                      }}
                      className="w-full px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:bg-stone-100/70 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4 text-mutedInk shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-mutedInk shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-medium text-ink truncate">
                            {idx + 1}. {step.agent_name}
                          </div>
                          <div className="text-[11px] font-mono text-mutedInk truncate">
                            {step.deterministic_guardrail}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase border ${statusClass}`}>
                          {step.status}
                        </span>
                        <span className="text-[11px] font-mono text-mutedInk tabular-nums">{step.latency_ms} ms</span>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-3.5 pb-3.5 pt-2 border-t border-hairline bg-white space-y-2">
                        <div className="text-[11px] font-mono text-mutedInk">
                          Engine: <span className="text-ink">{step.llm_role}</span>
                        </div>
                        <pre className="p-3 rounded-md bg-[#F6F5F1] border border-hairline text-[11px] font-mono text-ink overflow-x-auto max-h-60">
                          {JSON.stringify(step.payload, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="p-3.5 rounded-lg bg-[#FAF9F6] border border-hairline text-xs text-ink">
                <span className="font-semibold">Summary: </span>
                {result.outcome_headline}
              </div>

              {result.agent_3_cpt_audit.requires_hitl_signoff && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-2 text-xs text-amber-900">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    Pre-bill hold triggered: missing documentation requires clinician/billing sign-off before claim release.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
