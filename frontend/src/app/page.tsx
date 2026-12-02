"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowDownRight } from "lucide-react";
import CACOptimizerSection from "@/components/CACOptimizerSection";
import CPTPrebillConsole from "@/components/CPTPrebillConsole";
import Scene3D from "@/components/Scene3D";
import ScrollProgressHUD from "@/components/ScrollProgressHUD";
import SplitScreenSimulator from "@/components/SplitScreenSimulator";
import {
  fetchDashboard,
  fetchPresets,
  resetSimulation,
  runAgenticWorkflow,
  triggerCapacityShock,
} from "@/lib/api";
import type {
  CardExtractionInput,
  CardPreset,
  DashboardResponse,
  WorkflowRunResponse,
} from "@/types/workflow";

const PIPELINE_STEPS = [
  {
    idx: 1,
    num: "01",
    title: "EDI 270/271 Eligibility",
    desc: "Extracts card details and runs a clearinghouse check. Out-of-network members receive a $65 cash-pay offer immediately.",
  },
  {
    idx: 2,
    num: "02",
    title: "Licensure & Capacity SQL",
    desc: "Filters strictly by active state license, payer credentialing, and 72-hour openings before ranking clinical fit.",
  },
  {
    idx: 3,
    num: "03",
    title: "CPT Coding & Pre-Bill Audit",
    desc: "Assigns 90791, 90834, or 90837 with modifier 95 and holds incomplete documentation prior to submission.",
  },
  {
    idx: 4,
    num: "04",
    title: "Margin-Aware Bid Control",
    desc: "Throttles ad spend when state clinician capacity hits 90% or denial rates climb, shifting budget to higher-margin cohorts.",
  },
];

export default function HomePage() {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeChapter, setActiveChapter] = useState(0);
  const [activeAgent, setActiveAgent] = useState(0);

  const [presets, setPresets] = useState<CardPreset[]>([]);
  const [states, setStates] = useState<string[]>(["NY", "CA", "TX", "FL", "IL"]);
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [workflowResult, setWorkflowResult] = useState<WorkflowRunResponse | null>(null);

  const [running, setRunning] = useState(false);
  const [shockLoading, setShockLoading] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadInitialData = useCallback(async () => {
    try {
      const [presetRes, dashRes] = await Promise.all([fetchPresets(), fetchDashboard()]);
      setPresets(presetRes.presets);
      setStates(presetRes.states);
      setDashboard(dashRes);
      setApiError(null);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to initialize simulation data.");
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const prog = docHeight > 0 ? Math.min(Math.max(window.scrollY / docHeight, 0), 1) : 0;
      setScrollProgress(prog);

      const sectionIds = ["overview", "simulator", "cpt-audit", "cac-optimizer", "guardrails"];
      let current = 0;
      sectionIds.forEach((id, idx) => {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.42) {
            current = idx;
          }
        }
      });
      setActiveChapter(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleRunWorkflow = async (input: CardExtractionInput) => {
    setRunning(true);
    setApiError(null);
    try {
      const res = await runAgenticWorkflow(input);
      setWorkflowResult(res);
      const updatedDash = await fetchDashboard();
      setDashboard(updatedDash);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Workflow execution failed.");
    } finally {
      setRunning(false);
    }
  };

  const handleShockCapacity = async (
    state: string,
    capacityPct: number,
    payerId?: string,
    denialRate?: number
  ) => {
    setShockLoading(true);
    try {
      await triggerCapacityShock({
        state,
        capacity_pct: capacityPct,
        payer_id: payerId,
        denial_rate: denialRate,
      });
      const updatedDash = await fetchDashboard();
      setDashboard(updatedDash);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to update capacity rules.");
    } finally {
      setShockLoading(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      await resetSimulation();
      setWorkflowResult(null);
      await loadInitialData();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="relative min-h-screen paper-grid">
      {/* Studio 3D Kinetic Sculpture */}
      <Scene3D scrollProgress={scrollProgress} activeAgent={activeAgent} />

      <ScrollProgressHUD
        scrollProgress={scrollProgress}
        activeChapter={activeChapter}
        onReset={handleReset}
        resetting={resetting}
      />

      <main className="relative z-10 pt-16">
        {apiError && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-4">
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-mono text-rose-800">
              {apiError}
            </div>
          </div>
        )}

        {/* OVERVIEW / HERO */}
        <section id="overview" className="min-h-[88vh] flex flex-col justify-center py-14 px-4 sm:px-6 max-w-6xl mx-auto">
          <div className="max-w-2xl space-y-6">
            <p className="text-xs font-mono uppercase tracking-wider text-pine">
              Teladoc Health · Q3 2026 Behavioral Revenue Architecture
            </p>

            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-ink leading-[1.08]">
              Closing the gap between BetterHelp ad spend and{" "}
              <span className="font-serif italic font-normal text-pine">verified, in-network care</span>.
            </h1>

            <p className="text-base text-mutedInk leading-relaxed max-w-xl">
              Teladoc reported a <span className="text-ink font-medium">$26.93M Q3 2026 GAAP net loss</span> ($129.68M 9M; $126.96M operating loss) alongside a 13% BetterHelp revenue decline and $418.9M in 9M advertising spend. This workflow links eligibility checks, state licensure filters, CPT pre-bill audits, and ad-bid controls into one stateful loop.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#simulator"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-ink hover:bg-slate-800 text-white transition"
              >
                Open intake simulator <ArrowDownRight className="w-4 h-4" />
              </a>
              <a
                href="#cac-optimizer"
                className="inline-flex items-center px-4 py-2.5 rounded-lg text-sm font-medium bg-white hover:bg-stone-100 text-ink border border-hairline transition"
              >
                Inspect CAC reallocation
              </a>
            </div>
          </div>

          {/* Grounded Q3 2026 Ledger Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-hairline border border-hairline rounded-xl overflow-hidden mt-12">
            <div className="bg-white/95 p-4 sm:p-5">
              <div className="text-[11px] font-mono text-mutedInk uppercase">Q3 2026 GAAP loss</div>
              <div className="text-xl sm:text-2xl font-mono font-semibold text-rose-700 mt-1 tabular-nums">
                -$26.93M
              </div>
              <div className="text-xs text-mutedInk mt-0.5">9M 2026: -$129.68M</div>
            </div>
            <div className="bg-white/95 p-4 sm:p-5">
              <div className="text-[11px] font-mono text-mutedInk uppercase">9M 2026 ad spend</div>
              <div className="text-xl sm:text-2xl font-mono font-semibold text-ink mt-1 tabular-nums">
                $418.9M
              </div>
              <div className="text-xs text-mutedInk mt-0.5">BetterHelp Q3: -13% YoY</div>
            </div>
            <div className="bg-white/95 p-4 sm:p-5">
              <div className="text-[11px] font-mono text-mutedInk uppercase">Clean claim rate</div>
              <div className="text-xl sm:text-2xl font-mono font-semibold text-emerald-700 mt-1 tabular-nums">
                {dashboard ? `${dashboard.kpis.clean_claim_rate_pct}%` : "80.0%"}
              </div>
              <div className="text-xs text-mutedInk mt-0.5">CPT 90791 / 90834 / 90837</div>
            </div>
            <div className="bg-white/95 p-4 sm:p-5">
              <div className="text-[11px] font-mono text-mutedInk uppercase">Daily spend shifted</div>
              <div className="text-xl sm:text-2xl font-mono font-semibold text-pine mt-1 tabular-nums">
                {dashboard ? `$${dashboard.kpis.reallocated_daily_ad_spend.toLocaleString()}` : "$17,475"}
              </div>
              <div className="text-xs text-mutedInk mt-0.5">
                {dashboard ? `+${dashboard.kpis.projected_margin_lift_pct}% contribution lift` : "Closed-loop bids"}
              </div>
            </div>
          </div>

          {/* 4-Stage Pipeline Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
            {PIPELINE_STEPS.map((st) => (
              <button
                key={st.idx}
                type="button"
                onMouseEnter={() => setActiveAgent(st.idx)}
                onMouseLeave={() => setActiveAgent(0)}
                onClick={() => setActiveAgent(st.idx)}
                className={`text-left p-4 rounded-xl border transition-colors ${
                  activeAgent === st.idx
                    ? "bg-white border-pine shadow-sm"
                    : "bg-white/85 border-hairline hover:border-stone-400"
                }`}
              >
                <div className="text-[11px] font-mono text-pine mb-1.5">{st.num}</div>
                <div className="text-sm font-semibold text-ink mb-1">{st.title}</div>
                <p className="text-xs text-mutedInk leading-relaxed">{st.desc}</p>
              </button>
            ))}
          </div>
        </section>

        {/* WORKBENCH SECTIONS */}
        <SplitScreenSimulator
          presets={presets}
          states={states}
          onRunWorkflow={handleRunWorkflow}
          result={workflowResult}
          running={running}
          onFocusAgent={setActiveAgent}
        />

        <CPTPrebillConsole />

        <CACOptimizerSection
          dashboard={dashboard}
          onShockCapacity={handleShockCapacity}
          shockLoading={shockLoading}
        />

        {/* GOVERNANCE / PRODUCTION GUARDRAILS */}
        <section id="guardrails" className="relative z-10 py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto border-t border-hairline">
          <div className="studio-card rounded-xl p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-hairline pb-5 mb-6">
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-pine mb-1">
                  04 · Production &amp; Compliance Boundary
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink">
                  Synthetic simulation today, BAA-covered VPC in production
                </h2>
              </div>
              <span className="px-3 py-1.5 rounded-md bg-amber-50 border border-amber-200 text-xs font-mono text-amber-900 shrink-0">
                100% synthetic · Zero real PHI
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-xs">
              <div className="space-y-1.5">
                <h3 className="font-semibold text-ink">Deterministic guardrails</h3>
                <p className="text-mutedInk leading-relaxed">
                  EDI 270/271 benefit logic, state licensure SQL filters, and AMA CPT assignments run in deterministic Python/SQL—never delegated to an LLM.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-semibold text-ink">HIPAA BAA infrastructure</h3>
                <p className="text-mutedInk leading-relaxed">
                  Production traffic runs inside a private VPC under BAA with AES-256 KMS encryption and direct clearinghouse links (Stedi / Change Healthcare).
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-semibold text-ink">Human-in-the-loop sign-off</h3>
                <p className="text-mutedInk leading-relaxed">
                  Adverse coverage decisions, missing clinical documentation holds, and claim appeals require licensed clinician or billing specialist approval.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-semibold text-ink">Closed-loop CAC feedback</h3>
                <p className="text-mutedInk leading-relaxed">
                  Campaign budgets automatically adjust to net reimbursement and clinician capacity so acquisition spend follows profitable supply.
                </p>
              </div>
            </div>
          </div>
        </section>

        <footer className="relative z-10 border-t border-hairline py-8 px-4 text-center text-xs text-mutedInk">
          Teladoc Health / BetterHelp Behavioral RCM Prototype · FastAPI, SQLite, Next.js &amp; Three.js · Synthetic Demonstration Data
        </footer>
      </main>
    </div>
  );
}
