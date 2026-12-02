"use client";

import { ShieldCheck } from "lucide-react";

const CHAPTERS = [
  { id: "overview", label: "01 / Q3 Leak & 3D Flywheel" },
  { id: "simulator", label: "02 / Split-Screen Intake & Trace" },
  { id: "cpt-audit", label: "03 / Behavioral CPT Pre-Bill" },
  { id: "cac-optimizer", label: "04 / Margin-Aware CAC Bids" },
  { id: "guardrails", label: "05 / HIPAA & HITL Architecture" },
];

interface ScrollProgressHUDProps {
  scrollProgress: number;
  activeChapter: number;
  onReset: () => void;
  resetting: boolean;
}

export default function ScrollProgressHUD({
  scrollProgress,
  activeChapter,
  onReset,
  resetting,
}: ScrollProgressHUDProps) {
  return (
    <>
      {/* Top Sticky Executive Compliance & Telemetry Bar */}
      <header className="fixed top-0 inset-x-0 z-40 border-b border-slate-800/70 bg-obsidian/75 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-teal-400 shadow-[0_0_12px_#2dd4bf] animate-pulse" />
            <span className="font-display font-semibold tracking-tight text-sm sm:text-base text-white">
              Teladoc Health <span className="text-teal-400">/ BetterHelp</span>{" "}
              <span className="hidden md:inline text-slate-400 font-normal">· MarginGuard AI</span>
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-400/25 text-amber-300 text-xs font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>SYNTHETIC DATA DEMO · NO REAL PHI · HITL ON ADVERSE DECISIONS</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-400 hidden sm:inline">
              SCROLL {Math.round(scrollProgress * 100)}%
            </span>
            <button
              onClick={onReset}
              disabled={resetting}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 transition disabled:opacity-50"
            >
              {resetting ? "Resetting..." : "Reset Sim DB"}
            </button>
          </div>
        </div>
        {/* 3D Scroll Progress Hairline */}
        <div className="h-[2px] w-full bg-slate-900">
          <div
            className="h-full bg-gradient-to-r from-teal-400 via-sky-400 to-emerald-400 transition-all duration-150"
            style={{ width: `${Math.round(scrollProgress * 100)}%` }}
          />
        </div>
      </header>

      {/* Floating Right-Rail 3D Chapter Navigator */}
      <nav
        aria-label="3D Dashboard Sections"
        className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col gap-2.5"
      >
        {CHAPTERS.map((ch, idx) => {
          const isActive = idx === activeChapter;
          return (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              className={`group flex items-center justify-end gap-2.5 text-xs font-mono transition-all ${
                isActive ? "text-teal-300" : "text-slate-500 hover:text-slate-300"
              }`}
            >
              <span
                className={`px-2 py-0.5 rounded bg-slate-950/75 border backdrop-blur-md transition-all ${
                  isActive
                    ? "border-teal-400/40 opacity-100 translate-x-0"
                    : "border-slate-800/80 opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0"
                }`}
              >
                {ch.label}
              </span>
              <span
                className={`w-2.5 h-2.5 rounded-full border transition-all ${
                  isActive
                    ? "bg-teal-400 border-teal-300 scale-125 shadow-[0_0_10px_#2dd4bf]"
                    : "bg-slate-900 border-slate-600 group-hover:border-slate-400"
                }`}
              />
            </a>
          );
        })}
      </nav>
    </>
  );
}
