import hashlib
import os
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from sqlalchemy.orm import Session
from app.core.config import get_settings
from app.database.session import get_db
from app.models.models import (
    AudioFile,
    CaseStatusHistory,
    Complainant,
    ConsentRecord,
    ScreeningSession,
    User,
)
from app.schemas.schemas import ScreeningCreate, TextAnalysisRequest
from app.security.crypto import decrypt_text, encrypt_text
from app.security.deps import get_client_ip, get_optional_user, require_roles
from app.services.audit_service import log_audit_event
from app.services.firebase_service import sync_document, upload_audio_to_storage
from app.services.screening_service import run_text_screening_pipeline, run_voice_screening_pipeline

router = APIRouter(prefix="/api/screening", tags=["Screening"])

ALLOWED_AUDIO_EXTENSIONS = {".wav", ".mp3", ".ogg", ".webm", ".m4a", ".flac"}


@router.post("/create", status_code=status.HTTP_201_CREATED)
def create_screening_session(
    payload: ScreeningCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    settings = get_settings()
    if payload.complainant_id:
        comp = db.query(Complainant).filter(Complainant.id == payload.complainant_id).first()
        if not comp:
            raise HTTPException(status_code=404, detail="Complainant not found.")
    else:
        comp = Complainant(
            reference_code=f"CMP-{uuid.uuid4().hex[:8].upper()}",
            encrypted_name=encrypt_text(payload.complainant_name) if payload.complainant_name and not payload.is_anonymous else None,
            encrypted_contact=encrypt_text(payload.complainant_contact) if payload.complainant_contact and not payload.is_anonymous else None,
            preferred_language=payload.preferred_language,
            is_anonymous=payload.is_anonymous,
            created_by_user_id=current_user.id if current_user else None,
        )
        db.add(comp)
        db.flush()

    session_code = f"SCR-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    session = ScreeningSession(
        session_code=session_code,
        complainant_id=comp.id,
        created_by_user_id=current_user.id if current_user else None,
        intake_channel=payload.intake_channel,
        preferred_language=payload.preferred_language,
        status="pending_consent",
        retention_expires_at=datetime.now(timezone.utc) + timedelta(days=settings.AUDIO_RETENTION_DAYS),
    )
    db.add(session)
    db.flush()

    db.add(CaseStatusHistory(
        session_id=session.id,
        previous_status=None,
        new_status="pending_consent",
        changed_by_user_id=current_user.id if current_user else None,
        reason="Screening session initialized.",
    ))
    db.commit()
    db.refresh(session)

    log_audit_event(
        db,
        action="screening_created",
        resource_type="screening_session",
        resource_id=str(session.id),
        user_id=current_user.id if current_user else None,
        details={"session_code": session.session_code},
        ip_address=get_client_ip(request),
    )

    sync_document(
        "screening_sessions",
        session.session_code,
        {
            "session_id": session.id,
            "session_code": session.session_code,
            "complainant_reference": comp.reference_code,
            "intake_channel": session.intake_channel,
            "preferred_language": session.preferred_language,
            "status": session.status,
            "is_anonymous": comp.is_anonymous,
        },
    )

    return {
        "session_id": session.id,
        "session_code": session.session_code,
        "complainant_reference": comp.reference_code,
        "status": session.status,
        "preferred_language": session.preferred_language,
    }


@router.post("/{session_id}/text-analysis")
def submit_text_analysis(
    session_id: int,
    payload: TextAnalysisRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    session = db.query(ScreeningSession).filter(ScreeningSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Screening session not found.")

    consent = db.query(ConsentRecord).filter(ConsentRecord.session_id == session.id).first()
    if not consent or not consent.consent_given or not consent.consent_text_analysis:
        raise HTTPException(
            status_code=403,
            detail="Informed consent for text analysis has not been recorded for this session.",
        )

    t0 = time.perf_counter()
    result = run_text_screening_pipeline(
        db=db,
        session=session,
        text=payload.text,
        declared_language=payload.declared_language,
    )
    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    # Update processing time on latest SVI record
    if session.svi_assessments:
        session.svi_assessments[-1].processing_time_ms = elapsed_ms
        db.commit()
    result["svi_assessment"]["processing_time_ms"] = elapsed_ms

    log_audit_event(
        db,
        action="text_screening_completed",
        resource_type="screening_session",
        resource_id=str(session.id),
        user_id=current_user.id if current_user else None,
        details={"risk_category": result["svi_assessment"]["risk_category"]},
        ip_address=get_client_ip(request),
    )
    sync_document(
        "screening_sessions",
        session.session_code,
        {
            "status": session.status,
            "latest_svi_score": result["svi_assessment"].get("svi_score"),
            "latest_risk_category": result["svi_assessment"].get("risk_category"),
            "latest_modality": "text",
        },
    )
    return result


@router.post("/{session_id}/voice-analysis")
async def submit_voice_analysis(
    session_id: int,
    request: Request,
    file: UploadFile = File(...),
    transcript_hint: Optional[str] = Form(default=None),
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    settings = get_settings()
    session = db.query(ScreeningSession).filter(ScreeningSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Screening session not found.")

    consent = db.query(ConsentRecord).filter(ConsentRecord.session_id == session.id).first()
    if not consent or not consent.consent_given or not consent.consent_voice_analysis:
        raise HTTPException(
            status_code=403,
            detail="Explicit consent for voice analysis has not been recorded for this session.",
        )

    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported audio format '{ext}'. Allowed: {', '.join(sorted(ALLOWED_AUDIO_EXTENSIONS))}",
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    if len(content) > settings.max_audio_size_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Audio file exceeds maximum size of {settings.MAX_AUDIO_SIZE_MB} MB.",
        )

    safe_name = f"{session.session_code}_{uuid.uuid4().hex[:8]}{ext}"
    storage_path = os.path.join(settings.UPLOAD_DIR, safe_name)
    with open(storage_path, "wb") as f:
        f.write(content)

    checksum = hashlib.sha256(content).hexdigest()
    audio_rec = AudioFile(
        session_id=session.id,
        stored_filename=safe_name,
        storage_path=storage_path,
        mime_type=file.content_type or "audio/wav",
        file_size_bytes=len(content),
        sha256_checksum=checksum,
        retention_expires_at=datetime.now(timezone.utc) + timedelta(days=settings.AUDIO_RETENTION_DAYS),
    )
    db.add(audio_rec)
    db.commit()
    db.refresh(audio_rec)

    firebase_uri = upload_audio_to_storage(
        local_path=storage_path,
        destination_blob=f"audio/{session.session_code}/{safe_name}",
        content_type=file.content_type or "audio/wav",
    )

    t0 = time.perf_counter()
    result = run_voice_screening_pipeline(
        db=db,
        session=session,
        audio_record=audio_rec,
        provided_transcript=transcript_hint,
    )
    elapsed_ms = int((time.perf_counter() - t0) * 1000)
    if session.svi_assessments:
        session.svi_assessments[-1].processing_time_ms = elapsed_ms
        db.commit()
    result["svi_assessment"]["processing_time_ms"] = elapsed_ms
    if firebase_uri:
        result["firebase_storage_uri"] = firebase_uri

    log_audit_event(
        db,
        action="voice_screening_completed",
        resource_type="screening_session",
        resource_id=str(session.id),
        user_id=current_user.id if current_user else None,
        details={"risk_category": result["svi_assessment"]["risk_category"], "file_bytes": len(content)},
        ip_address=get_client_ip(request),
    )
    sync_document(
        "screening_sessions",
        session.session_code,
        {
            "status": session.status,
            "latest_svi_score": result["svi_assessment"].get("svi_score"),
            "latest_risk_category": result["svi_assessment"].get("risk_category"),
            "latest_modality": "voice",
            "audio_file": safe_name,
            "firebase_storage_uri": firebase_uri,
        },
    )
    return result


@router.get("/{session_id}/result")
def get_screening_result(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    session = db.query(ScreeningSession).filter(ScreeningSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Screening session not found.")

    latest_svi = session.svi_assessments[-1] if session.svi_assessments else None
    latest_lang = session.language_analyses[-1] if session.language_analyses else None

    is_staff = bool(current_user and current_user.role and current_user.role.name in ("admin", "officer", "counsellor"))

    indicators = [
        {
            "indicator_type": d.indicator_type,
            "source_modality": d.source_modality,
            "severity_weight": d.severity_weight,
            "confidence": d.confidence,
            "supporting_evidence": d.supporting_evidence if is_staff else "[Protected until staff review]",
            "context_notes": d.context_notes,
            "is_negated": d.is_negated,
        }
        for d in session.distress_indicators
    ]

    recs = [
        {
            "pathway_type": r.pathway_type,
            "title": r.title,
            "description": r.description,
            "urgency": r.urgency,
            "requires_human_approval": r.requires_human_approval,
        }
        for r in session.recommendations
    ]

    acoustics = None
    transcript = None
    if session.audio_files:
        af = session.audio_files[-1]
        if af.acoustic_features:
            feat = af.acoustic_features
            acoustics = {
                "duration_seconds": feat.duration_seconds,
                "speech_rate_wpm": feat.speech_rate_wpm,
                "pause_count": feat.pause_count,
                "mean_pause_duration_sec": feat.mean_pause_duration_sec,
                "silence_ratio": feat.silence_ratio,
                "pitch_mean_hz": feat.pitch_mean_hz,
                "pitch_std_hz": feat.pitch_std_hz,
                "energy_mean": feat.energy_mean,
                "signal_quality": feat.signal_quality,
                "caveat_note": feat.caveat_note,
            }
        if af.transcript and is_staff:
            transcript = {
                "text": decrypt_text(af.transcript.encrypted_transcript),
                "asr_engine": af.transcript.asr_engine,
                "detected_language": af.transcript.detected_language,
                "notes": af.transcript.notes,
            }

    return {
        "session_id": session.id,
        "session_code": session.session_code,
        "status": session.status,
        "preferred_language": session.preferred_language,
        "created_at": session.created_at,
        "svi_assessment": {
            "svi_score": latest_svi.svi_score,
            "risk_category": latest_svi.risk_category,
            "status": latest_svi.status,
            "modalities_used": latest_svi.modalities_used,
            "score_breakdown": latest_svi.score_breakdown,
            "explanation": latest_svi.explanation,
            "confidence": latest_svi.confidence,
            "limitations": latest_svi.limitations,
            "immediate_safety_flag": latest_svi.immediate_safety_flag,
            "human_review_priority": latest_svi.human_review_priority,
            "processing_time_ms": latest_svi.processing_time_ms,
        } if latest_svi else None,
        "language_analysis": {
            "detected_language": latest_lang.detected_language,
            "language_name": latest_lang.language_name,
            "script_detected": latest_lang.script_detected,
            "confidence": latest_lang.confidence,
            "is_supported": latest_lang.is_supported,
            "is_uncertain": latest_lang.is_uncertain,
            "limitations_note": latest_lang.limitations_note,
        } if latest_lang else None,
        "distress_indicators": indicators,
        "recommendations": recs,
        "acoustic_features": acoustics,
        "transcript": transcript,
    }
