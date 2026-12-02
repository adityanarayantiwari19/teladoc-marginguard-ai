"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Database,
  FileCode2,
  Loader2,
  Play,
  ShieldAlert,
  Sparkles,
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
      const base64 = dataUrl.split(",")[1] || "";
      setUploadedBase64(base64);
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
    <section id="simulator" className="relative z-10 py-20 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono bg-teal-500/10 text-teal-300 border border-teal-500/25 mb-3">
            <Sparkles className="w-3.5 h-3.5" /> CHAPTER 02 · LIVE SPLIT-SCREEN ORCHESTRATOR
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Patient Onboarding <span className="text-teal-400">vs.</span> Executive Agent Trace
          </h2>
          <p className="text-slate-400 mt-2 max-w-2xl text-sm sm:text-base">
            Pick a synthetic insurance card (In-Network, High-Deductible, or Out-of-Network) or upload a sample card image. Watch all 4 agents execute in under 5 seconds with deterministic SQL & X12 271 guardrails.
          </p>
        </div>
        {result && (
          <div className="px-4 py-2 rounded-xl glass-panel border-teal-500/30 text-xs font-mono text-teal-300">
            RUN {result.run_id} · {result.total_latency_ms}ms END-TO-END
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT SPLIT: PATIENT EXPERIENCE */}
        <div className="lg:col-span-5 glass-panel glass-card-3d rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-teal-400">Left Screen · Patient UX</p>
              <h3 className="text-lg font-display font-semibold text-white">BetterHelp Insurance Intake</h3>
            </div>
            <span className="px-2.5 py-1 rounded-md text-[11px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
              SYNTHETIC
            </span>
          </div>

          {/* Preset Selector Pills */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-300">1. Select Synthetic Member Card Scenario</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {presets.map((p) => {
                const selected = p.preset_id === selectedPresetId && !uploadedBase64;
                return (
                  <button
                    key={p.preset_id}
                    type="button"
                    onClick={() => handleSelectPreset(p)}
                    className={`text-left p-2.5 rounded-xl border transition-all ${
                      selected
                        ? "bg-teal-500/15 border-teal-400/60 shadow-[0_0_18px_rgba(20,184,166,0.18)]"
                        : "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-xs font-semibold text-white truncate">{p.payer_name.split(" ")[0]} · {p.state}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-950/70 text-teal-300">
                        {p.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">{p.member_id}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive 3D Synthetic Insurance Card Preview */}
          <div
            className="relative rounded-xl p-4 border border-white/15 shadow-xl overflow-hidden transition-transform duration-300 hover:scale-[1.01]"
            style={{
              background: uploadedPreview
                ? "#0b1224"
                : `linear-gradient(135deg, ${activePreset?.card_color || "#0F766E"} 0%, #091124 85%)`,
            }}
          >
            {uploadedPreview ? (
              <img src={uploadedPreview} alt="Uploaded Synthetic Card" className="w-full h-32 object-cover rounded-lg opacity-90" />
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-teal-200" />
                    <span className="font-display font-semibold text-sm text-white">
                      {activePreset?.payer_name || "Aetna PPO"}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-white">
                    SYNTHETIC CARD
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                  <div>
                    <div className="text-[10px] text-slate-300/75">MEMBER</div>
                    <div className="text-white truncate">{patientAlias}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-300/75">MEMBER ID</div>
                    <div className="text-white">{activePreset?.member_id}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-300/75">STATE / DOB</div>
                    <div className="text-white">{stateCode} · {activePreset?.dob}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Patient State</label>
                <select
                  value={stateCode}
                  onChange={(e) => setStateCode(e.target.value)}
                  className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-400"
                >
                  {states.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                  <option value="WY">WY (Test Zero-Supply Guardrail)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Clinical Specialty</label>
                <select
                  value={clinicalPref}
                  onChange={(e) => setClinicalPref(e.target.value)}
                  className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-400"
                >
                  {PREFERENCES.map((pref) => (
                    <option key={pref} value={pref}>
                      {pref}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Visit Type</label>
                <select
                  value={isIntake ? "intake" : "followup"}
                  onChange={(e) => setIsIntake(e.target.value === "intake")}
                  className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-2.5 py-2 text-xs text-white"
                >
                  <option value="intake">Intake (90791)</option>
                  <option value="followup">Therapy</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Duration</label>
                <select
                  value={durationMin}
                  onChange={(e) => setDurationMin(Number(e.target.value) as 30 | 45 | 60)}
                  className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-2.5 py-2 text-xs text-white"
                >
                  <option value={30}>30 min</option>
                  <option value={45}>45 min</option>
                  <option value={60}>60 min</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Modality</label>
                <select
                  value={modality}
                  onChange={(e) => setModality(e.target.value as "video" | "audio")}
                  className="w-full rounded-lg bg-slate-900/90 border border-slate-700 px-2.5 py-2 text-xs text-white"
                >
                  <option value="video">Video (Mod 95)</option>
                  <option value="audio">Audio (Mod 93)</option>
                </select>
              </div>
            </div>

            {/* Optional Card Image Upload + Doc Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-1.5 text-xs text-teal-300 hover:text-teal-200 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadedBase64 ? "Card image loaded" : "Upload card image (OCR)"}</span>
                <input type="file" accept="image/png,image/jpeg" onChange={handleFileUpload} className="hidden" />
              </label>

              <div className="flex items-center gap-3 text-[11px] text-slate-300">
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={hasConsent} onChange={(e) => setHasConsent(e.target.checked)} className="accent-teal-400" />
                  Consent
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={hasRisk} onChange={(e) => setHasRisk(e.target.checked)} className="accent-teal-400" />
                  Risk Note
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={hasDx} onChange={(e) => setHasDx(e.target.checked)} className="accent-teal-400" />
                  ICD-10
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={running}
              className="w-full py-3 px-4 rounded-xl font-display font-semibold text-sm bg-gradient-to-r from-teal-500 to-sky-500 hover:from-teal-400 hover:to-sky-400 text-slate-950 shadow-[0_0_25px_rgba(20,184,166,0.35)] transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {running ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Running 4-Agent Pipeline...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" /> Verify Coverage & Match Therapist
                </>
              )}
            </button>
          </form>

          {/* Instant Patient Result Card */}
          {result && a1 && a2 && (
            <div
              className={`rounded-xl p-4 border ${
                a1.fallback_recommended
                  ? "bg-rose-500/10 border-rose-400/35"
                  : a1.coverage_status === "HIGH_DEDUCTIBLE_ACTIVE"
                  ? "bg-amber-500/10 border-amber-400/35"
                  : "bg-emerald-500/10 border-emerald-400/35"
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  {a1.fallback_recommended ? (
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  <span className="text-xs font-mono font-semibold text-white">
                    {a1.fallback_recommended
                      ? "OUT-OF-NETWORK · INSTANT CASH-PAY OFFER"
                      : a1.coverage_status === "HIGH_DEDUCTIBLE_ACTIVE"
                      ? "IN-NETWORK HDHP · DEDUCTIBLE TRANSPARENCY"
                      : "IN-NETWORK VERIFIED · AUTO-BOOKED"}
                  </span>
                </div>
                <span className="text-sm font-mono font-bold text-white">
                  ${a1.patient_estimated_responsibility_usd.toFixed(2)}
                </span>
              </div>

              {a2.booked_therapist ? (
                <div className="text-xs text-slate-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-medium text-teal-300">
                    <CalendarCheck className="w-3.5 h-3.5" />
                    {a2.booked_therapist.full_name} · {a2.booked_slot}
                  </div>
                  <p className="text-slate-400">{a2.booked_therapist.match_reason}</p>
                </div>
              ) : (
                <p className="text-xs text-rose-300">
                  No clinician passed hard SQL licensure + 72h slot constraint in {a1.state}. Patient placed in priority supply alert (no unlicensed match permitted).
                </p>
              )}
            </div>
          )}
        </div>

        {/* RIGHT SPLIT: LIVE EXECUTIVE TRACE */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-sky-400">
                Right Screen · Executive Telemetry
              </p>
              <h3 className="text-lg font-display font-semibold text-white">
                Closed-Loop 4-Agent Execution Trace
              </h3>
            </div>
            {result && (
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Net Visit Margin: ${result.agent_3_cpt_audit.net_expected_margin_usd.toFixed(2)}
              </span>
            )}
          </div>

          {!result ? (
            <div className="py-16 text-center text-slate-400 text-sm">
              Select a synthetic insurance card on the left and click{" "}
              <span className="text-teal-300 font-medium">Verify Coverage & Match Therapist</span> to inspect the live EDI 271 JSON, SQL filter, CPT 90791 audit, and CAC reallocation trace.
            </div>
          ) : (
            <div className="space-y-3">
              {result.trace_steps.map((step, idx) => {
                const isOpen = expandedAgent === step.agent_id;
                const badgeColor =
                  step.status === "completed"
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : step.status === "fallback"
                    ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                    : step.status === "warning"
                    ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    : "bg-red-500/20 text-red-300 border-red-500/40";

                return (
                  <div
                    key={step.agent_id}
                    className="rounded-xl border border-slate-800/90 bg-slate-950/60 overflow-hidden transition-colors hover:border-slate-700"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setExpandedAgent(isOpen ? "" : step.agent_id);
                        onFocusAgent(idx + 1);
                      }}
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-slate-800 text-teal-300 font-mono text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">{step.agent_name}</div>
                          <div className="text-[11px] font-mono text-slate-400 truncate">
                            Guardrail: {step.deterministic_guardrail}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase border ${badgeColor}`}>
                          {step.status}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">{step.latency_ms}ms</span>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 border-t border-slate-800/80 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-400">
                          <span className="inline-flex items-center gap-1 text-sky-300">
                            <Activity className="w-3 h-3" /> {step.llm_role}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-teal-300">
                            <Database className="w-3 h-3" /> Deterministic Boundary Enforced
                          </span>
                        </div>
                        <pre className="p-3 rounded-lg bg-obsidian border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-60">
                          {JSON.stringify(step.payload, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Headline Summary */}
              <div className="p-3.5 rounded-xl bg-teal-500/10 border border-teal-500/25 flex items-start gap-2.5">
                <FileCode2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-200 leading-relaxed">
                  <span className="font-semibold text-teal-300">Outcome: </span>
                  {result.outcome_headline}
                </div>
              </div>
              {result.agent_3_cpt_audit.requires_hitl_signoff && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    HITL Guardrail Active: Missing documentation caught prior to clearinghouse submission. Claim held safely until clinician sign-off.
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
