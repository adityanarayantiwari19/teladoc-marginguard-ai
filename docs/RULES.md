# Project AI Development Rules (`RULES.md`)

## General
- Keep functions small, single-purpose, and strictly typed (TypeScript on frontend, Pydantic + type hints on backend).
- Do not duplicate business logic across frontend and backend; frontend consumes typed JSON from FastAPI.
- Never modify unrelated files or skip testing after edits.

## Agentic Guardrail Rules
- Eligibility (`EDI 270/271`), licensure/credentialing SQL filtering, and CPT code mapping (`90791`, `90834`, `90837`, modifier `95`) MUST remain deterministic in Python/SQL.
- LLM calls (Gemini) are strictly scoped to unstructured card extraction (optional vision) and clinical preference ranking *after* hard SQL constraints pass, with deterministic fallbacks when no API key is configured.

## Security & Compliance
- Never commit `.env` or real API keys. Only `.env.example` belongs in Git.
- Validate all incoming payloads via Pydantic models and restrict upload sizes/extensions.
- Display clear synthetic-data & HIPAA/BAA architecture disclaimers across the UI.

## Testing
- Every backend service and agent node must have automated `pytest` coverage.
- Run `pytest` and `npm run build` (which includes TypeScript typechecking) before marking tasks done.
