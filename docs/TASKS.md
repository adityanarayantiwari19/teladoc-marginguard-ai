# Project Tasks (`TASKS.md`)

## Phase 1: Planning & Documentation
- [x] Create `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/RULES.md`, `docs/TASKS.md`, `docs/DECISIONS.md`, `docs/MEMORY.md`, `docs/TEST_PLAN.md`, `docs/SECURITY.md`
- [x] Create `.env.example`, `.gitignore`, `README.md`

## Phase 2: Backend Foundation & SQLite Data Layer
- [x] TASK-001: Configure FastAPI app, settings, and SQLite database schema (`payers_rules`, `therapists`, `claims`, `ad_campaigns`, `workflow_runs`)
- [x] TASK-002: Seed realistic synthetic payer rules, multi-state licensed therapists, baseline claims, and ad campaigns
- [x] TASK-003: Implement `/api/edi-270-271` deterministic clearinghouse endpoint (In-Network, High-Deductible, Out-of-Network)

## Phase 3: 4-Agent Orchestrator & Business Logic
- [x] TASK-004: Implement Agent 1 (Intake & Card OCR + EDI 270/271 + Cash-Pay Fallback)
- [x] TASK-005: Implement Agent 2 (Hard SQL Licensure/Credentialing/72h-Slot Filter + Clinical Preference Ranker + Auto-Book)
- [x] TASK-006: Implement Agent 3 (Behavioral CPT Coding `90791`/`90834`/`90837` + Mod `95` + Pre-Bill Documentation Audit)
- [x] TASK-007: Implement Agent 4 (Margin-Aware CAC & Ad-Bid Optimizer with `>=90%` capacity & denial-rate throttling)
- [x] TASK-008: Write and run `pytest` unit & integration tests covering all 4 agents and edge cases

## Phase 4: 3D Animated Scrolled Next.js Dashboard
- [x] TASK-009: Scaffold Next.js TypeScript + Tailwind + Three.js application
- [x] TASK-010: Build 3D WebGL scroll-choreographed background canvas & HUD navigation
- [x] TASK-011: Build Split-Screen Live Simulator (Patient Card Upload/Intake vs. Live Executive Trace)
- [x] TASK-012: Build CPT Pre-Bill Audit Console & Live CAC-vs-Margin Ad-Bid Reallocation Dashboard
- [x] TASK-013: Add Enterprise HIPAA/BAA Guardrails section & synthetic data badges

## Phase 5: Verification & Polish
- [x] TASK-014: Run full backend `pytest`, frontend `npm run build`, and live browser verification
