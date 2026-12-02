# System Architecture

## Stack
- **Frontend**: Next.js (App Router) + TypeScript + Tailwind CSS + Three.js (3D WebGL scroll-animated scene) + Lucide Icons
- **Backend**: FastAPI (Python 3.14) + Pydantic v2 + SQLite
- **Agent Orchestrator**: Stateful Python 4-node directed pipeline (`backend/app/agents/orchestrator.py`) with optional Google Gemini (`google-genai`) tool/structured reasoning and deterministic Python/SQL fallback
- **Testing**: `pytest` (unit + integration for SQL guardrails, EDI 270/271, CPT rules, CAC optimizer) and Next.js TypeScript/production build checks

## Data & Control Flow
```
User / Patient Intake (Card Upload or Preset)
  │
  ▼
Next.js 3D Scrolled Dashboard (Split-Screen Simulator)
  │  POST /api/workflow/run
  ▼
FastAPI Orchestrator State Machine
  ├──► Node 1: Intake & Card OCR ──► POST /api/edi-270-271 (Deterministic Clearinghouse Mock)
  │       ├── Out-of-Network ──► Cash-Pay / Sliding-Scale Fallback + CAC Signal
  │       └── In-Network ──► Node 2
  ├──► Node 2: Hard SQL Filter (state license, payer credentialing, <=72h slots)
  │       └──► Gemini / Deterministic Specialty Ranker ──► Book Slot
  ├──► Node 3: Behavioral CPT Rules (90791/90834/90837 + Mod 95) & Pre-Bill Audit
  │       └──► Persist Claim & Net Margin to SQLite `claims`
  └──► Node 4: Margin-Aware CAC & Ad-Bid Optimizer
          └──► Recompute `(state, payer, campaign)` ROAS & update `ad_campaigns`
```

## Directory Structure
```
INTERNATIONAL/
├── docs/                   # Structured engineering docs (PRD, ARCHITECTURE, DESIGN, etc.)
├── backend/
│   ├── app/
│   │   ├── main.py         # FastAPI entry + CORS + routers
│   │   ├── config.py       # Settings & env handling
│   │   ├── database.py     # SQLite connection, schema & seed data
│   │   ├── models.py       # Pydantic request/response schemas
│   │   ├── services/       # Deterministic EDI 270/271, SQL router, CPT engine, CAC engine
│   │   └── agents/         # 4-node orchestrator & optional Gemini client wrapper
│   ├── tests/              # pytest unit & integration tests
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/            # Next.js App Router pages & global styles
│   │   ├── components/     # 3D WebGL Canvas, Split-Screen Simulator, Charts, Audit Console
│   │   ├── lib/            # Typed API client & sample card presets
│   │   └── types/          # Shared TypeScript interfaces mirroring Pydantic models
│   └── package.json
├── .env.example
├── .gitignore
└── README.md
```

## Architectural Rules
1. **Deterministic Guardrails First**: Eligibility rules, state licensure filtering, payer credentialing, and CPT code validity MUST execute in deterministic Python/SQL—never delegated solely to an LLM.
2. **Separation of Concerns**: UI components contain zero SQL or business logic; API routes delegate to `services/` and `agents/`.
3. **Synthetic Data Boundary**: All patient names, member IDs, NPI numbers, and campaign metrics are synthetic and explicitly badged in UI and API responses.
