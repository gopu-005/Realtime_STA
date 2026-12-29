# Database Schema Overview (21 Normalized Tables)

1. `roles` — Role definitions (`admin`, `officer`, `counsellor`, `complainant`)
2. `permissions` — Granular permission keys and descriptions
3. `role_permissions` — Association table linking roles and permissions
4. `users` — Staff and authorized user accounts (Argon2/bcrypt hashed passwords)
5. `complainants` — Complainant profiles (encrypted contact/identifier fields, preferred language)
6. `consent_records` — Explicit informed consent per session (timestamp, scope, IP/user-agent hash)
7. `screening_sessions` — Top-level screening session (`pending`, `processing`, `completed`, `insufficient_evidence`, `reviewed`)
8. `complaint_texts` — Encrypted written narratives and metadata
9. `audio_files` — Secure file references, SHA-256 checksums, duration, MIME type, retention expiry
10. `speech_transcripts` — ASR transcript text, confidence, and ASR engine metadata
11. `language_analysis` — Detected language, script, confidence, support status, uncertainty flags
12. `acoustic_features` — Librosa-extracted speech rate, pause stats, pitch/energy stats (with non-diagnostic caveats)
13. `distress_indicators` — Individual detected indicators (fear, anxiety, threats, isolation, hopelessness, trauma, self-harm) + supporting text evidence
14. `risk_categories` — Configurable risk band definitions (`Low`, `Moderate`, `High`, `Critical`)
15. `model_versions` — Registered AI/scoring model versions and calibration notes
16. `svi_assessments` — Computed SVI (0–100), risk category, modalities used, explanation JSON, confidence, limitations
17. `support_recommendations` — Suggested human support pathways mapped from risk & safety flags
18. `case_assignments` — Assignment of screening cases to officers/counsellors
19. `professional_reviews` — Human-in-the-loop review: decision (`confirm`, `modify`, `reject`), override reason, clinical/support notes
20. `support_actions` — Recorded human support actions (counselling referral, legal aid info, emergency escalation)
21. `case_status_history` — Immutable log of case status transitions
22. `audit_logs` — Immutable security and action audit trail
