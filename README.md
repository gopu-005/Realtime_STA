# AI-Enabled Real-Time Stress and Trauma Assessment Module — NHAA 14566 (Prototype)

> **Important Disclaimer**: This software is an AI-assisted screening and triage support prototype. It is **not** a medical diagnosis system, does **not** make autonomous legal/police/medical decisions, and is **not** an officially integrated NHAA 14566 service without formal authorization.

## Features Implemented
- **Multilingual Intake & Screening**: Supports English, Hindi, Tamil, Telugu, Malayalam, and Kannada with explicit script detection and unsupported-language safeguards.
- **Contextual NLP Analysis**: Detects fear, anxiety, emotional distress, threats/intimidation, social isolation, hopelessness, severe trauma, and self-harm context with negation, quoted-speech, and historical-reference handling.
- **Voice & Acoustic Analytics**: Audio validation, high-pass noise reduction, Librosa acoustic feature extraction (speech rate, pause stats, pitch/energy), and optional local Whisper ASR (`ENABLE_TRANSFORMER_MODELS=true`).
- **Explainable Stress Vulnerability Index (SVI 0–100)**: Transparent weighted scoring (`Low 0–24`, `Moderate 25–49`, `High 50–74`, `Critical 75–100`) with modality attribution, confidence, limitations, and `insufficient_evidence` handling.
- **Mandatory Human-in-the-Loop Review**: Separate AI vs. human decision storage, required override justification, case assignment, support action tracking, and immutable audit logs.
- **Security & Privacy**: Explicit informed consent enforcement, Argon2 password hashing, JWT RBAC (`admin`, `officer`, `counsellor`), Fernet field encryption at rest, rate limiting, and de-identified CSV/PDF reporting.

## Quick Start (Local Development)

### 1. Backend (FastAPI + SQLite/MySQL)
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
- API Docs (Swagger): `http://localhost:8000/docs`
- Demo Staff Accounts (Synthetic):
  - Admin: `admin` / `Admin@14566!`
  - Officer: `officer1` / `Officer@14566!`
  - Counsellor: `counsellor1` / `Counsellor@14566!`

### 2. Frontend (React + Vite + Tailwind)
```powershell
cd frontend
npm run dev
```
- Web App: `http://localhost:5173`

### 3. Run Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
