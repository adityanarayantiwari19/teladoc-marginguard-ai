"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Check } from "lucide-react";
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
    <section id="cpt-audit" className="relative z-10 py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto border-t border-hairline">
      <div className="mb-8">
        <p className="text-xs font-mono uppercase tracking-wider text-pine mb-2">
          02 · Pre-Bill Coding &amp; Claims Audit
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
          Behavioral CPT validation before clearinghouse submission
        </h2>
        <p className="text-mutedInk mt-1.5 max-w-2xl text-sm">
          Session duration and visit type map deterministically to <code className="font-mono text-ink">90791</code>, <code className="font-mono text-ink">90834</code>, or <code className="font-mono text-ink">90837</code> with modifier <code className="font-mono text-ink">95</code>. Uncheck a clinical note field below to see a pre-bill hold.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 studio-card rounded-xl p-5 sm:p-6 space-y-4">
          <h3 className="text-sm font-semibold text-ink">Session parameters</h3>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-mutedInk mb-1">Payer contract</label>
              <select
                value={payerId}
                onChange={(e) => setPayerId(e.target.value)}
                className="w-full rounded-md bg-white border border-hairline px-2.5 py-2 text-xs text-ink"
              >
                <option value="BCBS_PPO">BlueCross PPO</option>
                <option value="AETNA_PPO">Aetna PPO</option>
                <option value="UHC_CHOICE">UnitedHealthcare</option>
                <option value="CIGNA_HDHP">Cigna HDHP</option>
                <option value="MEDICAID_NY">NY Medicaid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-mutedInk mb-1">Encounter type</label>
              <select
                value={isIntake ? "intake" : "therapy"}
                onChange={(e) => setIsIntake(e.target.value === "intake")}
                className="w-full rounded-md bg-white border border-hairline px-2.5 py-2 text-xs text-ink"
              >
                <option value="intake">Initial Intake (90791)</option>
                <option value="therapy">Follow-up Therapy</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-mutedInk mb-1">Duration</label>
              <select
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value) as 30 | 45 | 60)}
                className="w-full rounded-md bg-white border border-hairline px-2.5 py-2 text-xs text-ink"
              >
                <option value={30}>30 min (90834)</option>
                <option value={45}>45 min (90834)</option>
                <option value={60}>60 min (90837)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-mutedInk mb-1">Modality</label>
              <select
                value={modality}
                onChange={(e) => setModality(e.target.value as "video" | "audio")}
                className="w-full rounded-md bg-white border border-hairline px-2.5 py-2 text-xs text-ink"
              >
                <option value="video">Video (Mod 95)</option>
                <option value="audio">Audio-only (Mod 93)</option>
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-hairline space-y-2">
            <span className="block text-xs font-medium text-ink">Required clinical chart elements</span>
            {[
              { label: "Telehealth informed consent signed", val: hasConsent, set: setHasConsent },
              { label: "Safety / suicide risk screen completed", val: hasRisk, set: setHasRisk },
              { label: "ICD-10 behavioral diagnosis pointer", val: hasDx, set: setHasDx },
            ].map((item) => (
              <label
                key={item.label}
                className="flex items-center justify-between p-2.5 rounded-md studio-subcard cursor-pointer hover:border-stone-400"
              >
                <span className="text-xs text-ink">{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.val}
                  onChange={(e) => item.set(e.target.checked)}
                  className="w-4 h-4 accent-pine"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 studio-card rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
          {audit ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
                <div>
                  <div className="text-[11px] font-mono text-mutedInk">CLAIM {audit.claim_id}</div>
                  <div className="text-xl sm:text-2xl font-display font-semibold text-ink mt-1 tabular-nums">
                    CPT {audit.cpt_code} · Mod {audit.modifier}{" "}
                    <span className="text-sm font-mono font-normal text-mutedInk">POS {audit.place_of_service}</span>
                  </div>
                  <div className="text-xs text-mutedInk mt-0.5">{audit.cpt_description}</div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-md border font-mono text-xs inline-flex items-center gap-1.5 ${
                    audit.audit_status === "CLEAN_READY_TO_SUBMIT"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-amber-50 border-amber-200 text-amber-800"
                  }`}
                >
                  {audit.audit_status === "CLEAN_READY_TO_SUBMIT" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5" />
                  )}
                  {audit.audit_status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg studio-subcard">
                  <div className="text-[11px] text-mutedInk">Payer allowed</div>
                  <div className="text-lg font-mono font-semibold text-ink mt-1 tabular-nums">
                    ${audit.expected_payer_reimbursement_usd.toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded-lg studio-subcard">
                  <div className="text-[11px] text-mutedInk">Patient copay</div>
                  <div className="text-lg font-mono font-semibold text-ink mt-1 tabular-nums">
                    ${audit.patient_copay_usd.toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded-lg studio-subcard">
                  <div className="text-[11px] text-mutedInk">Attributed CAC</div>
                  <div className="text-lg font-mono font-semibold text-terracotta mt-1 tabular-nums">
                    -${audit.cac_attributed_usd.toFixed(2)}
                  </div>
                </div>
                <div className="p-3 rounded-lg studio-subcard">
                  <div className="text-[11px] text-mutedInk">Net visit margin</div>
                  <div
                    className={`text-lg font-mono font-semibold mt-1 tabular-nums ${
                      audit.net_expected_margin_usd >= 0 ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    ${audit.net_expected_margin_usd.toFixed(2)}
                  </div>
                </div>
              </div>

              <div
                className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
                  audit.requires_hitl_signoff
                    ? "bg-amber-50 border-amber-200 text-amber-900"
                    : "bg-[#FAF9F6] border-hairline text-ink"
                }`}
              >
                <span className="font-semibold">
                  {audit.requires_hitl_signoff ? "Human-in-the-loop hold: " : "Audit passed: "}
                </span>
                {audit.audit_notes}
              </div>
            </>
          ) : (
            <div className="text-sm text-mutedInk py-12 text-center">Loading CPT sandbox...</div>
          )}
        </div>
      </div>
    </section>
  );
}
