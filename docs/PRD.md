# Product Requirements Document (PRD)

## Product
**Teladoc Health / BetterHelp — MarginGuard AI**
Insurance-Eligibility, Provider-Capacity Routing & CAC Optimization Agentic Workflow

## Problem
Teladoc Health reported a Q3 2026 GAAP net loss of **$26.93M** (9M 2026: **$129.68M**; operating loss **$126.96M**), driven by:
1. **BetterHelp D2C churn** (-13% Q3 revenue) caused by mid-funnel drop-off when patients discover unexpected copays or out-of-network friction.
2. **Complex insurance-covered onboarding friction** and therapist mismatches (routing patients to therapists not licensed in the patient's state or not credentialed with their payer).
3. **$418.9M in 9M 2026 advertising spend** flowing into blind acquisition campaigns without closed-loop margin, denial-rate, or therapist-capacity feedback.

## Target Users
- **Patients (Left Split-Screen)**: Individuals seeking covered or affordable behavioral telehealth sessions on BetterHelp / Teladoc.
- **Teladoc / BetterHelp Revenue, Clinical Ops & Growth Executives (Right Split-Screen + 3D Scrolled Dashboard)**: VPs of Revenue Cycle, Network Operations, and Performance Marketing evaluating unit economics and agent guardrails.

## Goal
Close the revenue-leakage loop using a stateful, hybrid 4-agent workflow combining deterministic SQL/API guardrails with Gemini LLM reasoning—converting blind ad spend into profitable, pre-audited, in-network behavioral health visits.

## Core Features (MVP)
1. **Agent 1 — Intake & EDI 270/271 Eligibility Agent**: Multimodal card OCR extraction + deterministic `/api/edi-270-271` clearinghouse check returning exact copay, remaining deductible, behavioral coverage, or immediate Cash-Pay / Sliding-Scale fallback.
2. **Agent 2 — Licensed Provider-Capacity Routing Agent**: Hard SQL constraint filtering (`licensed_states`, `credentialed_payers`, `open_slots_72h`) followed by clinical-specialty & patient-preference ranking and auto-booking.
3. **Agent 3 — Behavioral CPT Coding & Pre-Bill Audit Agent**: Deterministic CPT assignment (`90791`, `90834`, `90837`) with telehealth modifier `95`, documentation pre-bill audit, and net expected reimbursement calculation.
4. **Agent 4 — Margin-Aware CAC & Ad-Bid Feedback Agent**: Closed-loop aggregation by `(state, payer, ad_campaign)` that triggers automated bid-throttling when payer denial rate spikes or state therapist capacity reaches `>= 90%`, reallocating budget to high-margin cohorts.
5. **3D Animated Scrolled Dashboard**: Scroll-choreographed WebGL 3D neural flywheel + split-screen live simulator (patient intake vs. executive trace) + live CAC-vs-Margin optimizer.

## Out of Scope (v1 Demo)
- Live PHI transmission or un-BAA'd clearinghouse connections (synthetic data only).
- Live Google/Meta Ads API write mutations (outputs executable bid-rule payloads instead).
- Automated adverse coverage denials without human-in-the-loop sign-off.

## Success Criteria
- End-to-end 4-agent workflow executes in under 5 seconds locally with deterministic guardrails.
- Covers 3 distinct eligibility edge cases: In-Network Covered, High-Deductible Plan, and Out-of-Network Cash-Pay Fallback.
- Hard SQL filter strictly prevents unlicensed or uncredentialed therapist matching (verified via automated pytest suite).
- Frontend renders a smooth 3D animated scroll-driven dashboard with zero build/runtime errors.
