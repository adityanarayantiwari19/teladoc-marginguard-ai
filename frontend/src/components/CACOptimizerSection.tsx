"use client";

import { ArrowUpRight, Flame, RefreshCw, TrendingUp, Zap } from "lucide-react";
import type { DashboardResponse } from "@/types/workflow";

interface CACOptimizerSectionProps {
  dashboard: DashboardResponse | null;
  onShockCapacity: (state: string, capacityPct: number, payerId?: string, denialRate?: number) => Promise<void>;
  shockLoading: boolean;
}

export default function CACOptimizerSection({
  dashboard,
  onShockCapacity,
  shockLoading,
}: CACOptimizerSectionProps) {
  const cacOpt = dashboard?.cac_optimization;
  const actions = cacOpt?.actions || [];

  const maxBudget = Math.max(
    ...actions.map((a) => Math.max(a.previous_daily_budget, a.new_daily_budget)),
    1000
  );

  return (
    <section id="cac-optimizer" className="relative z-10 py-20 px-4 sm:px-6 max-w-7xl mx-auto">
      <div className="mb-10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono bg-sky-500/10 text-sky-300 border border-sky-500/25 mb-3">
            <TrendingUp className="w-3.5 h-3.5" /> CHAPTER 04 · AGENT 4 CLOSED-LOOP CAC OPTIMIZER
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Margin-Aware Ad-Bid Reallocation ($418.9M Spend Guardrail)
          </h2>
          <p className="text-slate-400 mt-2 max-w-2xl text-sm sm:text-base">
            When a state&apos;s therapist capacity hits <span className="text-amber-300 font-mono">&gt;=90%</span> or a payer&apos;s denial rate spikes, Agent 4 throttles ad bids automatically and shifts budget into high-net-margin, in-network cohorts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={shockLoading}
            onClick={() => onShockCapacity("TX", 93.0)}
            className="px-3.5 py-2 rounded-xl text-xs font-mono bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-400/35 flex items-center gap-1.5 transition disabled:opacity-50"
          >
            <Flame className="w-3.5 h-3.5" /> Simulate TX 93% Capacity Spike
          </button>
          <button
            type="button"
            disabled={shockLoading}
            onClick={() => onShockCapacity("CA", 71.0, "AETNA_PPO", 0.04)}
            className="px-3.5 py-2 rounded-xl text-xs font-mono bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-400/35 flex items-center gap-1.5 transition disabled:opacity-50"
          >
            <Zap className="w-3.5 h-3.5" /> Open CA Supply
          </button>
        </div>
      </div>

      {/* Executive Summary Banner */}
      {cacOpt && (
        <div className="glass-panel rounded-2xl p-5 mb-6 border-teal-500/25 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono text-teal-400 uppercase">Live Closed-Loop Policy Output</div>
            <p className="text-sm sm:text-base text-white font-medium">{cacOpt.executive_summary}</p>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            <div>
              <div className="text-[11px] font-mono text-slate-400">DAILY REALLOCATED</div>
              <div className="text-xl font-mono font-bold text-teal-300">
                ${cacOpt.reallocated_dollars.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-mono text-slate-400">MARGIN LIFT</div>
              <div className="text-xl font-mono font-bold text-emerald-400 flex items-center gap-1">
                <ArrowUpRight className="w-4 h-4" /> +{cacOpt.projected_net_margin_lift_pct.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Visual Budget Shift Bars + Cohort Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live CAC vs Margin Shift Chart */}
        <div className="lg:col-span-5 glass-panel glass-card-3d rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-display font-semibold text-white">Daily Budget Shift by Cohort</h3>
            <span className="text-[11px] font-mono text-slate-400">BEFORE vs. AFTER</span>
          </div>

          <div className="space-y-4">
            {actions.map((act) => {
              const prevW = Math.round((act.previous_daily_budget / maxBudget) * 100);
              const newW = Math.round((act.new_daily_budget / maxBudget) * 100);
              const isScale = act.action === "SCALE_UP";
              const isCut = act.action.includes("THROTTLE") || act.action === "PAUSE_REALLOCATE";

              return (
                <div key={act.campaign_id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-white font-medium">
                      {act.state} · {act.payer_id}
                    </span>
                    <span
                      className={`font-mono text-[11px] ${
                        isScale ? "text-emerald-400" : isCut ? "text-rose-400" : "text-slate-300"
                      }`}
                    >
                      ${act.previous_daily_budget.toLocaleString()} → ${act.new_daily_budget.toLocaleString()} (
                      {act.budget_delta_pct > 0 ? `+${act.budget_delta_pct}` : act.budget_delta_pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-900 overflow-hidden relative">
                    <div
                      className="h-full bg-slate-600/50 rounded-full absolute inset-y-0 left-0"
                      style={{ width: `${prevW}%` }}
                    />
                    <div
                      className={`h-full rounded-full relative transition-all duration-500 ${
                        isScale
                          ? "bg-gradient-to-r from-teal-400 to-emerald-400"
                          : isCut
                          ? "bg-gradient-to-r from-rose-500 to-amber-500"
                          : "bg-sky-400"
                      }`}
                      style={{ width: `${newW}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Matrix Table */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 overflow-x-auto">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-display font-semibold text-white">Automated Bid-Throttling Rules</h3>
            {shockLoading && <RefreshCw className="w-4 h-4 text-teal-400 animate-spin" />}
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono">
                <th className="py-2 pr-3">Cohort</th>
                <th className="py-2 px-2">CAC</th>
                <th className="py-2 px-2">Net Margin</th>
                <th className="py-2 px-2">State Cap</th>
                <th className="py-2 px-2">Denial %</th>
                <th className="py-2 pl-2">Agent 4 Rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {actions.map((act) => {
                const pill =
                  act.action === "SCALE_UP"
                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                    : act.action === "PAUSE_REALLOCATE"
                    ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                    : act.action.includes("THROTTLE")
                    ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                    : "bg-sky-500/15 text-sky-300 border-sky-500/30";
                return (
                  <tr key={act.campaign_id} className="hover:bg-slate-900/40">
                    <td className="py-3 pr-3">
                      <div className="font-mono font-semibold text-white">{act.campaign_id}</div>
                      <div className="text-[11px] text-slate-400">{act.channel}</div>
                    </td>
                    <td className="py-3 px-2 font-mono text-slate-300">${act.current_cac}</td>
                    <td
                      className={`py-3 px-2 font-mono font-semibold ${
                        act.net_margin_per_patient >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      ${act.net_margin_per_patient.toFixed(2)}
                    </td>
                    <td className="py-3 px-2 font-mono">
                      <span className={act.state_capacity_pct >= 90 ? "text-amber-300 font-bold" : "text-slate-300"}>
                        {act.state_capacity_pct.toFixed(0)}%
                      </span>
                    </td>
                    <td className="py-3 px-2 font-mono text-slate-300">{(act.denial_rate * 100).toFixed(0)}%</td>
                    <td className="py-3 pl-2">
                      <span className={`px-2 py-0.5 rounded border font-mono text-[10px] ${pill}`}>{act.action}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
