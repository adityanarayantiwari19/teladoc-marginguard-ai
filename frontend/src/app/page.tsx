"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowDown,
  Cpu,
  Database,
  DollarSign,
  Lock,
  Network,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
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

const AGENT_OVERVIEW = [
  {
    idx: 1,
    title: "Agent 1 · EDI 270/271 Eligibility",
    desc: "Multimodal card OCR + real-time clearinghouse check. Routes OON leads straight to $65 cash-pay offer.",
    accent: "text-teal-300 border-teal-500/30",
  },
  {
    idx: 2,
    title: "Agent 2 · Licensure & Capacity Router",
    desc: "Hard SQL filter on active state license, payer credentialing & 72h slots before LLM specialty ranking.",
    accent: "text-sky-300 border-sky-500/30",
  },
  {
    idx: 3,
    title: "Agent 3 · Behavioral CPT & Audit",
    desc: "Assigns 90791 / 90834 / 90837 + Modifier 95, intercepts missing clinical docs before claim submission.",
    accent: "text-emerald-300 border-emerald-500/30",
  },
  {
    idx: 4,
    title: "Agent 4 · Margin-Aware CAC Optimizer",
    desc: "Throttles bids when state capacity >=90% or denial rates spike; shifts ad spend to top-margin cohorts.",
    accent: "text-amber-300 border-amber-500/30",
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
      setApiError(err instanceof Error ? err.message : "Failed to connect to FastAPI backend on port 8000.");
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Track smooth 0..1 scroll progress & active chapter for 3D camera choreography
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
      setApiError(err instanceof Error ? err.message : "Failed to run CAC capacity shock.");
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
    <div className="relative min-h-screen">
      {/* Fixed 3D WebGL Scroll-Animated Flywheel */}
      <Scene3D scrollProgress={scrollProgress} activeAgent={activeAgent} />

      {/* Top Compliance Bar + Right Chapter Rail */}
      <ScrollProgressHUD
        scrollProgress={scrollProgress}
        activeChapter={activeChapter}
        onReset={handleReset}
        resetting={resetting}
      />

      <main className="relative z-10 pt-16">
        {apiError && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-4">
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs font-mono text-rose-200">
              Backend Connection Notice: {apiError} (Ensure FastAPI is running on port 8000.)
            </div>
          </div>
        )}

        {/* CHAPTER 01: HERO & FINANCIAL LEAK OVERVIEW */}
        <section id="overview" className="min-h-[92vh] flex flex-col justify-center py-16 px-4 sm:px-6 max-w-7xl mx-auto">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-panel text-xs font-mono text-teal-300 border-teal-500/30">
              <Network className="w-3.5 h-3.5" />
              TELADOC HEALTH (TDOC) · CLOSED-LOOP REVENUE RECOVERY WORKFLOW
            </div>

            <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.06]">
              Turn Blind BetterHelp Ad Spend Into{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-sky-300 to-emerald-300">
                Pre-Audited In-Network Margin
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
              Teladoc&apos;s Q3 2026 GAAP net loss of <span className="text-rose-300 font-semibold">$26.93M</span>{" "}
              (9M 2026: <span className="text-rose-300 font-semibold">$129.68M</span>; BetterHelp{" "}
              <span className="text-rose-300 font-semibold">-13% YoY</span>;{" "}
              <span className="text-amber-300 font-semibold">$418.9M</span> 9M ad spend) stems from a linked conversion leak. Scroll to steer the 3D closed-loop architecture and test the live simulator.
            </p>

            {/* 4 Key Q3 2026 Telemetry Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="glass-panel glass-card-3d rounded-xl p-3.5">
                <div className="text-[11px] font-mono text-slate-400">Q3 2026 GAAP LOSS</div>
                <div className="text-xl font-mono font-bold text-rose-400 mt-1">-$26.93M</div>
                <div className="text-[11px] text-slate-400 mt-0.5">9M: -$129.68M</div>
              </div>
              <div className="glass-panel glass-card-3d rounded-xl p-3.5">
                <div className="text-[11px] font-mono text-slate-400">9M 2026 AD SPEND</div>
                <div className="text-xl font-mono font-bold text-amber-300 mt-1">$418.9M</div>
                <div className="text-[11px] text-slate-400 mt-0.5">BetterHelp -13% Q3</div>
              </div>
              <div className="glass-panel glass-card-3d rounded-xl p-3.5">
                <div className="text-[11px] font-mono text-slate-400">CLEAN CLAIM RATE</div>
                <div className="text-xl font-mono font-bold text-emerald-400 mt-1">
                  {dashboard ? `${dashboard.kpis.clean_claim_rate_pct}%` : "96.0%"}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">Pre-bill CPT 90791/95</div>
              </div>
              <div className="glass-panel glass-card-3d rounded-xl p-3.5">
                <div className="text-[11px] font-mono text-slate-400">DAILY REALLOCATED</div>
                <div className="text-xl font-mono font-bold text-teal-300 mt-1">
                  {dashboard ? `$${dashboard.kpis.reallocated_daily_ad_spend.toLocaleString()}` : "$17,475"}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {dashboard ? `+${dashboard.kpis.projected_margin_lift_pct}% margin lift` : "Closed-loop bids"}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive 4-Agent Orbital Selector Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
            {AGENT_OVERVIEW.map((ag) => (
              <div
                key={ag.idx}
                onMouseEnter={() => setActiveAgent(ag.idx)}
                onMouseLeave={() => setActiveAgent(0)}
                className={`glass-panel glass-card-3d rounded-2xl p-4 cursor-pointer border ${
                  activeAgent === ag.idx ? ag.accent : "border-slate-800/80"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-slate-400">NODE 0{ag.idx}</span>
                  <Cpu className="w-4 h-4 text-teal-400" />
                </div>
                <h3 className="font-display font-semibold text-sm text-white mb-1">{ag.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{ag.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex items-center gap-4">
            <a
              href="#simulator"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-display font-semibold text-sm bg-teal-500 hover:bg-teal-400 text-slate-950 transition shadow-[0_0_25px_rgba(20,184,166,0.35)]"
            >
              Launch Live Split-Screen Simulator <ArrowDown className="w-4 h-4" />
            </a>
            <span className="text-xs font-mono text-slate-400 hidden sm:inline">
              Scroll down to animate the 3D closed-loop flywheel
            </span>
          </div>
        </section>

        {/* CHAPTER 02: SPLIT-SCREEN SIMULATOR */}
        <SplitScreenSimulator
          presets={presets}
          states={states}
          onRunWorkflow={handleRunWorkflow}
          result={workflowResult}
          running={running}
          onFocusAgent={setActiveAgent}
        />

        {/* CHAPTER 03: CPT PRE-BILL AUDIT CONSOLE */}
        <CPTPrebillConsole />

        {/* CHAPTER 04: MARGIN-AWARE CAC OPTIMIZER */}
        <CACOptimizerSection
          dashboard={dashboard}
          onShockCapacity={handleShockCapacity}
          shockLoading={shockLoading}
        />

        {/* CHAPTER 05: ENTERPRISE GUARDRAILS & BAA DEPLOYMENT */}
        <section id="guardrails" className="relative z-10 py-20 px-4 sm:px-6 max-w-7xl mx-auto">
          <div className="glass-panel rounded-3xl p-8 sm:p-10 border-teal-500/20">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
              <div>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono bg-amber-500/10 text-amber-300 border border-amber-500/25 mb-3">
                  <ShieldCheck className="w-3.5 h-3.5" /> CHAPTER 05 · ENTERPRISE COMPLIANCE & PRODUCTION ROADMAP
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  Synthetic Demo Boundary & HIPAA / BAA Production Architecture
                </h2>
              </div>
              <span className="px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-xs font-mono text-amber-200 shrink-0">
                100% SYNTHETIC DATA · ZERO REAL PHI
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                <Database className="w-5 h-5 text-teal-400" />
                <h3 className="font-display font-semibold text-sm text-white">Deterministic SQL & X12</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Eligibility (EDI 270/271), state licensure, payer credentialing, and AMA CPT coding never rely on probabilistic LLM outputs.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                <Lock className="w-5 h-5 text-sky-400" />
                <h3 className="font-display font-semibold text-sm text-white">BAA VPC & KMS Encryption</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Production runs inside a HIPAA-compliant private VPC with AES-256 KMS encryption and BAA-signed Stedi / Change Healthcare endpoints.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                <UserCheck className="w-5 h-5 text-amber-400" />
                <h3 className="font-display font-semibold text-sm text-white">Mandatory HITL Sign-Off</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Any adverse coverage determination, missing clinical note hold, or claim denial escalation requires licensed human sign-off.
                </p>
              </div>
              <div className="p-5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                <h3 className="font-display font-semibold text-sm text-white">Closed-Loop Unit Economics</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Links ad spend directly to verified in-network net reimbursement so marketing stops buying unprofitable, high-churn cohorts.
                </p>
              </div>
            </div>
          </div>
        </section>

        <footer className="relative z-10 border-t border-slate-800/80 py-8 px-4 text-center text-xs font-mono text-slate-500">
          <Activity className="w-3.5 h-3.5 inline mr-1.5 text-teal-400" />
          Teladoc Health / BetterHelp MarginGuard AI · Built with FastAPI, SQLite, Gemini Tool-Calling Pattern, Next.js & Three.js
        </footer>
      </main>
    </div>
  );
}
