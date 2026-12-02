# Security & Enterprise Guardrails (`SECURITY.md`)

## Synthetic Data Boundary
- **Zero Real PHI**: All insurance cards, patient aliases, member IDs, claims, and therapist records in this repository are 100% synthetic.
- UI prominently badges every screen with `SYNTHETIC SIMULATION — NO REAL PHI`.

## Production Deployment Architecture (HIPAA / BAA)
When deployed for Teladoc Health / BetterHelp production workloads:
1. **Infrastructure**: Runs inside a HIPAA-eligible, BAA-covered VPC (AWS / GCP) with private endpoints to clearinghouses (Stedi / Change Healthcare).
2. **Encryption**: TLS 1.3 in transit; AES-256 KMS-managed encryption at rest for PHI and EDI 270/271 payloads.
3. **Secrets**: API keys (`GEMINI_API_KEY`, clearinghouse credentials) stored in KMS/Secrets Manager, never in source code or client bundles.
4. **Input & Upload Validation**: Strict MIME type (`image/png`, `image/jpeg`, `application/pdf`), max file size (`5 MB`), and Pydantic schema validation.
5. **Human-in-the-Loop (HITL)**: Mandatory licensed clinician or billing specialist sign-off before any adverse coverage determination, claim denial appeal, or out-of-network escalation is finalized.
