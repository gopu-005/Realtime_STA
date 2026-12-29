import io
import os
import wave
import struct
import math
import pytest
from fastapi.testclient import TestClient

os.environ["DATABASE_URL"] = "sqlite:///./test_nhaa_sta.db"

from app.main import app  # noqa: E402
from app.database.session import Base, engine, SessionLocal  # noqa: E402
from app.database.seed import seed_database  # noqa: E402


@pytest.fixture(scope="module")
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database(db)
    db.close()
    with TestClient(app) as c:
        yield c
    if os.path.exists("./test_nhaa_sta.db"):
        try:
            os.remove("./test_nhaa_sta.db")
        except OSError:
            pass


def _auth_header(client: TestClient, username: str, password: str) -> dict:
    res = client.post("/api/auth/login", json={"username": username, "password": password})
    assert res.status_code == 200
    token = res.data if hasattr(res, "data") else res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def _make_test_wav_bytes(duration_sec: float = 1.5, freq_hz: float = 220.0, sr: int = 16000) -> bytes:
    buf = io.BytesIO()
    n_samples = int(duration_sec * sr)
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        frames = bytearray()
        for i in range(n_samples):
            val = int(12000 * math.sin(2 * math.pi * freq_hz * (i / sr)))
            frames.extend(struct.pack("<h", val))
        wf.writeframes(bytes(frames))
    return buf.getvalue()


def test_health_and_auth_rbac(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"

    # Unauthenticated access to cases must fail
    res_unauth = client.get("/api/cases")
    assert res_unauth.status_code == 401

    # Officer cannot access admin audit logs
    officer_hdr = _auth_header(client, "officer1", "Officer@14566!")
    res_forbid = client.get("/api/audit-logs", headers=officer_hdr)
    assert res_forbid.status_code == 403

    # Admin can access audit logs
    admin_hdr = _auth_header(client, "admin", "Admin@14566!")
    res_admin = client.get("/api/audit-logs", headers=admin_hdr)
    assert res_admin.status_code == 200


def test_consent_required_before_screening(client):
    s_res = client.post("/api/screening/create", json={"is_anonymous": True, "preferred_language": "en"})
    assert s_res.status_code == 201
    sid = s_res.json()["session_id"]

    # Attempt text analysis without consent -> 403
    t_res = client.post(f"/api/screening/{sid}/text-analysis", json={"text": "I am afraid and threatened."})
    assert t_res.status_code == 403

    # Record consent
    c_res = client.post("/api/consent", json={
        "session_id": sid,
        "consent_given": True,
        "consent_text_analysis": True,
        "consent_voice_analysis": True,
    })
    assert c_res.status_code == 201


def test_multilingual_and_negation_nlp(client):
    officer_hdr = _auth_header(client, "officer1", "Officer@14566!")

    # Unsupported script (Bengali) should not be silently treated as English
    lang_res = client.post("/api/ai/language-detection", json={"text": "আমি সাহায্য চাই এবং খুব ভয়ে আছি"}, headers=officer_hdr)
    assert lang_res.status_code == 200
    assert lang_res.json()["is_supported"] is False
    assert lang_res.json()["detected_language"] == "bn"

    # Negation handling
    neg_res = client.post("/api/ai/text-analysis", json={"text": "I am not afraid and I was never threatened by anyone."}, headers=officer_hdr)
    assert neg_res.status_code == 200
    assert neg_res.json()["nlp_distress_score"] < 25.0

    # Insufficient evidence
    short_res = client.post("/api/ai/text-analysis", json={"text": "Help"}, headers=officer_hdr)
    assert short_res.status_code == 200
    assert short_res.json()["status"] == "insufficient_evidence"


def test_full_screening_voice_and_human_review_workflow(client):
    # 1. Create session & consent
    s_res = client.post("/api/screening/create", json={"is_anonymous": True, "preferred_language": "en"})
    sid = s_res.json()["session_id"]
    client.post("/api/consent", json={
        "session_id": sid,
        "consent_given": True,
        "consent_text_analysis": True,
        "consent_voice_analysis": True,
    })

    # 2. Submit high-distress narrative
    t_res = client.post(
        f"/api/screening/{sid}/text-analysis",
        json={"text": "He threatened to kill me and locked me inside the house. I am terrified, alone, and shaking."},
    )
    assert t_res.status_code == 200
    svi = t_res.json()["svi_assessment"]
    assert svi["svi_score"] >= 25.0
    assert svi["risk_category"] in ("Moderate", "High", "Critical")

    # 3. Upload valid WAV audio with transcript hint
    wav_bytes = _make_test_wav_bytes()
    v_res = client.post(
        f"/api/screening/{sid}/voice-analysis",
        files={"file": ("test.wav", wav_bytes, "audio/wav")},
        data={"transcript_hint": "Please help me, I am scared and trapped."},
    )
    assert v_res.status_code == 200
    assert "voice_acoustics" in v_res.json()["svi_assessment"]["modalities_used"]

    # 4. Invalid file extension rejected
    bad_res = client.post(
        f"/api/screening/{sid}/voice-analysis",
        files={"file": ("malware.exe", b"MZ123", "application/octet-stream")},
    )
    assert bad_res.status_code == 400

    # 5. Counsellor human-in-the-loop review
    counsellor_hdr = _auth_header(client, "counsellor1", "Counsellor@14566!")

    # Override without reason -> 400
    bad_rev = client.post("/api/reviews", json={
        "session_id": sid,
        "human_decision": "modify",
        "final_risk_category": "High",
        "clinical_observations": "Verified distress over phone.",
    }, headers=counsellor_hdr)
    assert bad_rev.status_code == 400

    # Valid override with reason
    good_rev = client.post("/api/reviews", json={
        "session_id": sid,
        "human_decision": "modify",
        "final_risk_category": "Critical",
        "override_reason": "Caller confirmed immediate physical threat during callback.",
        "clinical_observations": "Immediate safety plan initiated with complainant consent.",
        "recommended_action": "Connected to emergency shelter.",
    }, headers=counsellor_hdr)
    assert good_rev.status_code == 201

    # 6. Dashboard stats & PDF/CSV reports
    stats_res = client.get("/api/dashboard/statistics", headers=counsellor_hdr)
    assert stats_res.status_code == 200
    assert stats_res.json()["total_sessions"] >= 1

    csv_res = client.get("/api/reports?format=csv", headers=counsellor_hdr)
    assert csv_res.status_code == 200
    assert "session_code" in csv_res.text

    pdf_res = client.get("/api/reports?format=pdf", headers=counsellor_hdr)
    assert pdf_res.status_code == 200
    assert pdf_res.content.startswith(b"%PDF")
