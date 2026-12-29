# System Architecture — Real-Time Stress & Trauma Assessment Module (NHAA 14566)

> **Disclaimer**: This is an AI-assisted screening and triage support prototype. It is **not** a medical diagnosis system and is not an officially integrated NHAA 14566 service unless formal authorization and integration are obtained.

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        React + Vite + Tailwind UI                       │
│  Complainant Portal | Officer Console | Counsellor Review | Admin Panel │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTPS / REST + JWT (Axios)
┌───────────────────────────────────▼─────────────────────────────────────┐
│                         FastAPI Backend (REST)                          │
│  Auth & RBAC | Consent | Screening | Cases | Reviews | Analytics | Audit│
├───────────────────────────────────┬─────────────────────────────────────┤
│                       Modular AI/ML Engine                              │
│  Multilingual | Text NLP | Voice/Acoustic (Librosa+ASR) | SVI | Triage  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ SQLAlchemy ORM + Alembic
┌───────────────────────────────────▼─────────────────────────────────────┐
│                 Relational Database (MySQL / SQLite)                    │
│     21 Normalized Tables + Encrypted PII + Immutable Audit Trail        │
└─────────────────────────────────────────────────────────────────────────┘
```

## 2. Core Design Principles

1. **Privacy & Consent First**: No screening or audio processing proceeds without an explicit informed consent record. Sensitive narrative fields are encrypted at rest using Fernet (`cryptography`).
2. **Explainable AI & Safety**: SVI (0–100) uses transparent weighted scoring across text-derived, voice-derived, and contextual safety indicators. Insufficient input returns an `insufficient_evidence` status rather than a misleading score.
3. **Human-in-the-Loop Mandatory**: AI outputs and human professional reviews are stored in separate tables (`svi_assessments` vs. `professional_reviews`). Critical or self-harm indicators trigger urgent human-review alerts without automated police/medical dispatch.
4. **Multilingual Integrity**: Supports English, Hindi, Tamil, Telugu, Malayalam, and Kannada via script/character & lexicon language identification. Unsupported languages are never silently treated as English.
