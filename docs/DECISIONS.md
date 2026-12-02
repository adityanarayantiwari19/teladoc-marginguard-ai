# Architecture Decision Records (`DECISIONS.md`)

## ADR-001: Hybrid Deterministic + LLM Architecture
- **Decision**: Keep EDI 270/271 benefit checks, state licensure/credentialing SQL filtering, and CPT coding validation deterministic in Python/SQL; use Gemini only for unstructured OCR/ranking with deterministic fallbacks.
- **Reason**: Prevents LLM hallucination of healthcare coverage, provider licensing, or billing codes, while ensuring the demo works offline or without a live API key.

## ADR-002: SQLite for Local Enterprise Simulator
- **Decision**: Use local SQLite (`backend/teladoc_sim.db`) initialized automatically on startup.
- **Reason**: Zero external database setup for reviewers while supporting relational SQL queries for therapist licensure, payer rules, claims, and ad campaigns.

## ADR-003: Direct Three.js WebGL Engine inside React
- **Decision**: Use `three` directly inside a dedicated client component (`Scene3D.tsx`) rather than wrapping with React Three Fiber.
- **Reason**: Avoids React 19 peer-dependency conflicts in Next.js 15/16 while giving deterministic 60fps scroll-linked camera interpolation and lightweight bundle size.
