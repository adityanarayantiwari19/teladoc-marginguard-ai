"use client";

import { RefreshCw } from "lucide-react";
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
    <section id="cac-optimizer" className="relative z-10 py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto border-t border-hairline">
      <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-pine mb-2">
            03 · Margin-Aware CAC &amp; Supply Allocation
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
            Ad-spend throttling tied to state capacity &amp; denial rates
          </h2>
          <p className="text-mutedInk mt-1.5 max-w-2xl text-sm">
            When clinician utilization in a state reaches 90% or payer denials compress contribution margin, daily bids throttle down automatically and shift into profitable in-network cohorts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={shockLoading}
            onClick={() => onShockCapacity("TX", 93.0)}
            className="px-3 py-1.5 rounded-md text-xs font-medium bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition disabled:opacity-50"
          >
            Simulate TX 93% capacity
          </button>
          <button
            type="button"
            disabled={shockLoading}
            onClick={() => onShockCapacity("CA", 71.0, "AETNA_PPO", 0.04)}
            className="px-3 py-1.5 rounded-md text-xs font-medium bg-white hover:bg-stone-100 text-ink border border-hairline transition disabled:opacity-50"
          >
            Reopen CA supply
          </button>
        </div>
      </div>

      {cacOpt && (
        <div className="studio-card rounded-xl p-5 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <div className="text-[11px] font-mono uppercase text-mutedInk">Reallocation policy output</div>
            <p className="text-sm font-medium text-ink">{cacOpt.executive_summary}</p>
          </div>
          <div className="flex items-center gap-6 shrink-0 border-t md:border-t-0 md:border-l border-hairline pt-3 md:pt-0 md:pl-6">
            <div>
              <div className="text-[11px] font-mono text-mutedInk">Daily shifted</div>
              <div className="text-lg font-mono font-semibold text-ink tabular-nums">
                ${cacOpt.reallocated_dollars.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-mono text-mutedInk">Contribution lift</div>
              <div className="text-lg font-mono font-semibold text-emerald-700 tabular-nums">
                +{cacOpt.projected_net_margin_lift_pct.toFixed(1)}%
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Before / After Budget Bars */}
        <div className="lg:col-span-5 studio-card rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <h3 className="text-sm font-semibold text-ink">Daily budget reallocation</h3>
            <span className="text-[11px] font-mono text-mutedInk">Prior vs. Adjusted</span>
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
                    <span className="font-mono font-medium text-ink">
                      {act.state} · {act.payer_id}
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        isScale ? "text-emerald-700" : isCut ? "text-rose-700" : "text-mutedInk"
                      }`}
                    >
                      ${act.previous_daily_budget.toLocaleString()} → ${act.new_daily_budget.toLocaleString()} (
                      {act.budget_delta_pct > 0 ? `+${act.budget_delta_pct}` : act.budget_delta_pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-stone-200 overflow-hidden relative">
                    <div
                      className="h-full bg-stone-400/50 rounded-full absolute inset-y-0 left-0"
                      style={{ width: `${prevW}%` }}
                    />
                    <div
                      className={`h-full rounded-full relative transition-all duration-500 ${
                        isScale ? "bg-pine" : isCut ? "bg-terracotta" : "bg-slate-600"
                      }`}
                      style={{ width: `${newW}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Ledger Table */}
        <div className="lg:col-span-7 studio-card rounded-xl p-5 sm:p-6 overflow-x-auto">
          <div className="flex items-center justify-between border-b border-hairline pb-3 mb-3">
            <h3 className="text-sm font-semibold text-ink">Campaign bid rules</h3>
            {shockLoading && <RefreshCw className="w-3.5 h-3.5 text-pine animate-spin" />}
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-hairline text-mutedInk font-mono text-[11px]">
                <th className="py-2 pr-3 font-medium">Campaign</th>
                <th className="py-2 px-2 font-medium">CAC</th>
                <th className="py-2 px-2 font-medium">Net margin</th>
                <th className="py-2 px-2 font-medium">State cap</th>
                <th className="py-2 px-2 font-medium">Denial</th>
                <th className="py-2 pl-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {actions.map((act) => {
                const pill =
                  act.action === "SCALE_UP"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : act.action === "PAUSE_REALLOCATE"
                    ? "bg-rose-50 text-rose-800 border-rose-200"
                    : act.action.includes("THROTTLE")
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-stone-100 text-ink border-hairline";
                return (
                  <tr key={act.campaign_id} className="hover:bg-[#FAF9F6]">
                    <td className="py-3 pr-3">
                      <div className="font-mono font-medium text-ink">{act.campaign_id}</div>
                      <div className="text-[11px] text-mutedInk">{act.channel}</div>
                    </td>
                    <td className="py-3 px-2 font-mono text-ink tabular-nums">${act.current_cac}</td>
                    <td
                      className={`py-3 px-2 font-mono font-medium tabular-nums ${
                        act.net_margin_per_patient >= 0 ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      ${act.net_margin_per_patient.toFixed(2)}
                    </td>
                    <td className="py-3 px-2 font-mono tabular-nums">
                      <span className={act.state_capacity_pct >= 90 ? "text-amber-800 font-semibold" : "text-ink"}>
                        {act.state_capacity_pct.toFixed(0)}%
                      </span>
                    </td>
                    <td className="py-3 px-2 font-mono text-mutedInk tabular-nums">
                      {(act.denial_rate * 100).toFixed(0)}%
                    </td>
                    <td className="py-3 pl-2">
                      <span className={`px-2 py-0.5 rounded border font-mono text-[10px] ${pill}`}>
                        {act.action}
                      </span>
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
