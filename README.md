# Teladoc Health / BetterHelp — MarginGuard AI Agentic Workflow

**Synthetic Enterprise Demo** addressing Teladoc Health Q3 2026 financial pressures (**$26.93M Q3 GAAP net loss**, **$129.68M 9M loss**, **-13% BetterHelp Q3 revenue**, **$418.9M 9M ad spend**) via a closed-loop 4-agent architecture + 3D animated scroll-driven dashboard.

> **Disclaimer**: All insurance cards, EDI 270/271 responses, clinicians, claims, and campaign metrics are **100% synthetic**. Production deployment requires a HIPAA BAA-covered VPC, encrypted PHI, and human-in-the-loop sign-off for adverse coverage or claim-denial decisions.

## Architecture
1. **Agent 1 — Intake & EDI 270/271 Eligibility**: Multimodal insurance card extraction + deterministic clearinghouse check (`/api/edi-270-271`) with instant Cash-Pay / Sliding-Scale fallback for Out-of-Network patients.
2. **Agent 2 — Licensed Provider-Capacity Router**: Hard SQL filter (active state license, payer credentialing, open slots in 72h) + clinical specialty ranking & auto-booking.
3. **Agent 3 — Behavioral CPT Coding & Pre-Bill Audit**: Deterministic CPT assignment (`90791`, `90834`, `90837`) with telehealth modifier `95` + documentation pre-bill check & net margin calculation.
4. **Agent 4 — Margin-Aware CAC & Ad-Bid Optimizer**: Closed-loop aggregation by `(state, payer, ad_campaign)` that throttles bids at `>= 90%` state capacity or elevated payer denial rates and shifts budget toward high-net-reimbursement cohorts.

## Quick Start

### 1. Backend (FastAPI + SQLite + Pytest)
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
pytest -v
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (Next.js + Three.js 3D Scrolled Dashboard)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:3000`.

## Project Documentation
See [docs/PRD.md](docs/PRD.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DESIGN.md](docs/DESIGN.md), [docs/RULES.md](docs/RULES.md), [docs/SECURITY.md](docs/SECURITY.md), and [docs/TEST_PLAN.md](docs/TEST_PLAN.md).
