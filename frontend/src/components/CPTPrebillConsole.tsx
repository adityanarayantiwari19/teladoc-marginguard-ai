"use client";

import { useEffect, useState } from "react";
import { AlertOctagon, CheckCircle2, FileCheck2, ShieldAlert } from "lucide-react";
import { simulatePrebillAudit } from "@/lib/api";
import type { CPTAuditResult } from "@/types/workflow";

export default function CPTPrebillConsole() {
  const [payerId, setPayerId] = useState("BCBS_PPO");
  const [isIntake, setIsIntake] = useState(true);
  const [durationMin, setDurationMin] = useState<30 | 45 | 60>(60);
  const [modality, setModality] = useState<"video" | "audio">("video");
  const [hasConsent, setHasConsent] = useState(true);
  const [hasRisk, setHasRisk] = useState(true);
  const [hasDx, setHasDx] = useState(true);
  const [audit, setAudit] = useState<CPTAuditResult | null>(null);

  useEffect(() => {
    let active = true;
    simulatePrebillAudit({
      payer_id: payerId,
      state: "NY",
      session_duration_min: durationMin,
      is_intake: isIntake,
      modality,
      has_telehealth_consent: hasConsent,
      has_risk_assessment: hasRisk,
      has_diagnosis_pointer: hasDx,
    })
      .then((res) => {
        if (active) setAudit(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [payerId, isIntake, durationMin, modality, hasConsent, hasRisk, hasDx]);

  return (
    <section id="cpt-audit" className="relative z-10 py-20 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="mb-10">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 mb-3">
          <FileCheck2 className="w-3.5 h-3.5" /> CHAPTER 03 · AGENT 3 PRE-BILL AUDIT
        </span>
        <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Behavioral CPT Coding & Pre-Bill Denial Interception
        </h2>
        <p className="text-slate-400 mt-2 max-w-2xl text-sm sm:text-base">
          Deterministic AMA CPT rules (<code className="text-teal-300">90791</code>, <code className="text-teal-300">90834</code>, <code className="text-teal-300">90837</code> + Modifier <code className="text-teal-300">95</code>) verify clinical note completeness before the claim ever reaches the clearinghouse.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-5 glass-panel glass-card-3d rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-display font-semibold text-white">Session Metadata & Documentation Gates</h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Payer Contract</label>
              <select
                value={payerId}
                onChange={(e) => setPayerId(e.target.value)}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                <option value="BCBS_PPO">BlueCross PPO</option>
                <option value="AETNA_PPO">Aetna PPO</option>
                <option value="UHC_CHOICE">UnitedHealthcare</option>
                <option value="CIGNA_HDHP">Cigna HDHP</option>
                <option value="MEDICAID_NY">NY Medicaid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Session Type</label>
              <select
                value={isIntake ? "intake" : "therapy"}
                onChange={(e) => setIsIntake(e.target.value === "intake")}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                <option value="intake">Initial Intake (90791)</option>
                <option value="therapy">Follow-up Therapy</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Duration</label>
              <select
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value) as 30 | 45 | 60)}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                <option value={30}>30 min (90834)</option>
                <option value={45}>45 min (90834)</option>
                <option value={60}>60 min (90837)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Telehealth Modality</label>
              <select
                value={modality}
                onChange={(e) => setModality(e.target.value as "video" | "audio")}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white"
              >
                <option value="video">Synchronous Video (Mod 95)</option>
                <option value="audio">Audio-Only (Mod 93)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 space-y-2.5 border-t border-slate-800">
            <p className="text-xs font-mono text-slate-400 uppercase">Toggle Missing Documentation to Test Pre-Bill Gate</p>
            {[
              { label: "Telehealth Informed Consent Signed", val: hasConsent, set: setHasConsent },
              { label: "Suicide / Safety Risk Assessment Logged", val: hasRisk, set: setHasRisk },
              { label: "ICD-10 Behavioral Diagnosis Pointer", val: hasDx, set: setHasDx },
            ].map((item) => (
              <label
                key={item.label}
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/70 border border-slate-800 cursor-pointer hover:border-slate-700"
              >
                <span className="text-xs text-slate-200">{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.val}
                  onChange={(e) => item.set(e.target.checked)}
                  className="w-4 h-4 accent-teal-400"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Live Audit Result */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 flex flex-col justify-between space-y-5">
          {audit ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-mono text-slate-400">PRE-SUBMISSION CLAIM {audit.claim_id}</div>
                  <div className="text-2xl font-display font-bold text-white mt-1">
                    CPT {audit.cpt_code}{" "}
                    <span className="text-teal-400">· Modifier {audit.modifier}</span>{" "}
                    <span className="text-sm font-mono text-slate-400">POS {audit.place_of_service}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{audit.cpt_description}</div>
                </div>

                <div
                  className={`px-3.5 py-2 rounded-xl border font-mono text-xs flex items-center gap-2 ${
                    audit.audit_status === "CLEAN_READY_TO_SUBMIT"
                      ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                      : "bg-amber-500/15 border-amber-400/40 text-amber-300"
                  }`}
                >
                  {audit.audit_status === "CLEAN_READY_TO_SUBMIT" ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertOctagon className="w-4 h-4" />
                  )}
                  {audit.audit_status}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Expected Payer Reimb.</div>
                  <div className="text-lg font-mono font-bold text-white mt-1">
                    ${audit.expected_payer_reimbursement_usd.toFixed(2)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Patient Copay</div>
                  <div className="text-lg font-mono font-bold text-sky-300 mt-1">
                    ${audit.patient_copay_usd.toFixed(2)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Attributed CAC</div>
                  <div className="text-lg font-mono font-bold text-amber-300 mt-1">
                    -${audit.cac_attributed_usd.toFixed(2)}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="text-[11px] text-slate-400">Net Margin / Visit</div>
                  <div
                    className={`text-lg font-mono font-bold mt-1 ${
                      audit.net_expected_margin_usd >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    ${audit.net_expected_margin_usd.toFixed(2)}
                  </div>
                </div>
              </div>

              <div
                className={`p-4 rounded-xl border text-xs leading-relaxed flex items-start gap-2.5 ${
                  audit.requires_hitl_signoff
                    ? "bg-amber-500/10 border-amber-500/35 text-amber-200"
                    : "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                }`}
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold mb-0.5">
                    {audit.requires_hitl_signoff ? "Human-in-the-Loop Hold Triggered" : "Automated Clean-Claim Clearance"}
                  </div>
                  {audit.audit_notes}
                </div>
              </div>
            </>
          ) : (
            <div className="text-sm text-slate-400 py-12 text-center">Loading CPT Pre-Bill Audit Sandbox...</div>
          )}
        </div>
      </div>
    </section>
  );
}
