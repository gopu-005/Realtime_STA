# REST API Contracts

Base URL: `/api` (Interactive OpenAPI docs available at `/docs` and `/redoc`).

## Authentication
- `POST /api/auth/register` — Register staff account (Admin or controlled registration)
- `POST /api/auth/login` — Authenticate and receive JWT access token
- `POST /api/auth/logout` — Revoke/audit logout event
- `GET /api/auth/me` — Current authenticated user profile & permissions

## Complainants & Consent
- `POST /api/complainants` — Create complainant record (optional anonymous/minimal mode)
- `GET /api/complainants/{id}` — Retrieve complainant details (authorized staff only)
- `POST /api/consent` — Record explicit informed consent for a screening session
- `GET /api/consent/{session_id}` — Verify consent status for a session

## Screening & Assessment
- `POST /api/screening/create` — Create a new screening session
- `POST /api/screening/{id}/text-analysis` — Submit narrative text & run NLP + SVI pipeline
- `POST /api/screening/{id}/voice-analysis` — Upload audio, run ASR + acoustic + NLP + SVI pipeline
- `GET /api/screening/{id}/result` — Retrieve full explainable screening result

## Standalone AI Endpoints
- `POST /api/ai/text-analysis` — Run NLP distress analysis on text
- `POST /api/ai/speech-analysis` — Run speech & acoustic analysis on uploaded audio
- `POST /api/ai/language-detection` — Detect language & script support status
- `POST /api/ai/svi-score` — Compute SVI from indicator payloads

## Case Management & Human Review
- `GET /api/cases` — Paginated, filterable list of cases
- `GET /api/cases/{id}` — Full case details (complaint, transcript, acoustics, SVI, reviews, history)
- `PUT /api/cases/{id}/status` — Update case status with audit trail
- `POST /api/cases/{id}/assign` — Assign case to counsellor/officer
- `POST /api/reviews` — Submit professional review (confirm/modify/reject AI)
- `GET /api/reviews/pending` — List cases awaiting human review
- `PUT /api/reviews/{id}` — Update review / record support actions

## Analytics, Reports & Audit
- `GET /api/dashboard/statistics` — Live DB counts (total, pending, by risk category, recent)
- `GET /api/dashboard/risk-distribution` — Risk distribution, language breakdown, trends
- `GET /api/reports` — Export anonymized reports (`format=json|csv|pdf`)
- `GET /api/audit-logs` — Paginated audit log viewer (Admin)
- `GET /api/users` / `PUT /api/users/{id}` — Staff & role management (Admin)
- `GET /api/settings` / `PUT /api/settings` — Configurable SVI thresholds & retention settings (Admin)
