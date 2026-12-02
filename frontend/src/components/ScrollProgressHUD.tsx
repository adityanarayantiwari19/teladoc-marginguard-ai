"use client";

import { RotateCcw } from "lucide-react";

const NAV_LINKS = [
  { id: "overview", label: "Overview" },
  { id: "simulator", label: "Intake & Trace" },
  { id: "cpt-audit", label: "CPT Pre-Bill" },
  { id: "cac-optimizer", label: "CAC & Supply" },
  { id: "guardrails", label: "Governance" },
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
    <header className="fixed top-0 inset-x-0 z-40 bg-paper/85 backdrop-blur-md border-b border-hairline">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <a href="#overview" className="font-display font-semibold tracking-tight text-sm sm:text-base text-ink">
            Teladoc Health <span className="text-mutedInk font-normal">/ BetterHelp Ops</span>
          </a>
          <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono bg-amber-100/80 text-amber-900 border border-amber-300/70">
            Synthetic Data
          </span>
        </div>

        <nav aria-label="Dashboard sections" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item, idx) => {
            const active = idx === activeChapter;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  active
                    ? "bg-ink text-white"
                    : "text-mutedInk hover:text-ink hover:bg-black/[0.04]"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <span className="hidden sm:inline text-[11px] font-mono text-mutedInk tabular-nums">
            {Math.round(scrollProgress * 100)}%
          </span>
          <button
            type="button"
            onClick={onReset}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-ink bg-white hover:bg-stone-100 border border-hairline transition disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5 text-mutedInk" />
            <span>{resetting ? "Resetting..." : "Reset data"}</span>
          </button>
        </div>
      </div>

      {/* Hairline scroll indicator */}
      <div className="h-[2px] w-full bg-hairline/60">
        <div
          className="h-full bg-pine transition-all duration-150"
          style={{ width: `${Math.round(scrollProgress * 100)}%` }}
        />
      </div>
    </header>
  );
}
