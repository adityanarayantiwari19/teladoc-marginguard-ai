# Test Plan (`TEST_PLAN.md`)

## Backend Unit & Integration Tests (`pytest`)
1. **EDI 270/271 Clearinghouse**:
   - Covered in-network member returns `in_network=True`, copay, and behavioral coverage.
   - High-deductible member returns remaining deductible and accurate patient responsibility.
   - Out-of-network / uncovered member returns `in_network=False` and triggers cash-pay sliding-scale fallback (`$65/session`).
2. **Hard SQL Licensure & Credentialing Guardrail**:
   - Patient in `NY` with `Aetna PPO` never matches a therapist licensed only in `CA` or credentialed only with `UnitedHealthcare`.
   - Therapists with `0` open slots in next 72 hours are excluded even if licensed and credentialed.
3. **Behavioral CPT Coding & Pre-Bill Audit**:
   - Intake session (`is_intake=True`) assigns `90791` + modifier `95`.
   - 45-min therapy assigns `90834` + `95`; 60-min therapy assigns `90837` + `95`.
   - Missing required clinical documentation (e.g., risk assessment or telehealth consent) sets `audit_status="HOLD_FOR_DOCS"` instead of clean submit.
4. **Margin-Aware CAC Optimizer**:
   - State with `>= 90%` therapist capacity or payer with elevated denial rate triggers `THROTTLE` bid rule and shifts budget to highest net-margin open cohort.

## Frontend Verification
- `npm run build` passes with zero TypeScript or bundler errors.
- Live runtime check against FastAPI backend confirming 3D scroll canvas, split-screen simulator, CPT audit toggle, and CAC chart updates.
