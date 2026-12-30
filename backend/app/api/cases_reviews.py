from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import (
    CaseAssignment,
    CaseStatusHistory,
    ProfessionalReview,
    ScreeningSession,
    SupportAction,
    User,
)
from app.schemas.schemas import CaseAssignRequest, CaseStatusUpdate, ReviewCreate, ReviewUpdate
from app.security.crypto import decrypt_text
from app.security.deps import get_client_ip, require_roles
from app.services.audit_service import log_audit_event
from app.services.firebase_service import sync_document

router = APIRouter(prefix="/api", tags=["Cases & Professional Reviews"])


def _serialize_case_summary(s: ScreeningSession) -> dict:
    svi = s.svi_assessments[-1] if s.svi_assessments else None
    latest_review = s.reviews[-1] if s.reviews else None
    active_assign = next((a for a in reversed(s.assignments) if a.is_active), None)
    return {
        "id": s.id,
        "session_code": s.session_code,
        "complainant_reference": s.complainant.reference_code if s.complainant else None,
        "preferred_language": s.preferred_language,
        "intake_channel": s.intake_channel,
        "status": s.status,
        "priority_level": s.priority_level,
        "svi_score": svi.svi_score if svi else None,
        "ai_risk_category": svi.risk_category if svi else "Pending",
        "immediate_safety_flag": svi.immediate_safety_flag if svi else False,
        "human_decision": latest_review.human_decision if latest_review else None,
        "final_risk_category": latest_review.final_risk_category if latest_review else None,
        "assigned_to": active_assign.assigned_to.full_name if active_assign and active_assign.assigned_to else None,
        "assigned_to_user_id": active_assign.assigned_to_user_id if active_assign else None,
        "created_at": s.created_at,
        "updated_at": s.updated_at,
    }


@router.get("/cases")
def list_cases(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    risk_category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    query = db.query(ScreeningSession).order_by(desc(ScreeningSession.created_at))
    if status_filter:
        query = query.filter(ScreeningSession.status == status_filter)
    if search:
        query = query.filter(ScreeningSession.session_code.ilike(f"%{search}%"))

    all_sessions = query.all()
    items = [_serialize_case_summary(s) for s in all_sessions]
    if risk_category:
        items = [i for i in items if i["ai_risk_category"].lower() == risk_category.lower()]

    total = len(items)
    start = (page - 1) * page_size
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": items[start:start + page_size],
    }


@router.get("/cases/{case_id}")
def get_case_detail(
    case_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    s = db.query(ScreeningSession).filter(ScreeningSession.id == case_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Case not found.")

    log_audit_event(
        db,
        action="case_viewed",
        resource_type="screening_session",
        resource_id=str(s.id),
        user_id=current_user.id,
        ip_address=get_client_ip(request),
    )

    comp = s.complainant
    texts = [
        {
            "id": t.id,
            "content": decrypt_text(t.encrypted_content),
            "word_count": t.word_count,
            "source_type": t.source_type,
            "created_at": t.created_at,
        }
        for t in s.complaint_texts
    ]
    svi = s.svi_assessments[-1] if s.svi_assessments else None
    lang = s.language_analyses[-1] if s.language_analyses else None

    acoustics = None
    transcript = None
    if s.audio_files:
        af = s.audio_files[-1]
        if af.acoustic_features:
            f = af.acoustic_features
            acoustics = {
                "duration_seconds": f.duration_seconds,
                "speech_rate_wpm": f.speech_rate_wpm,
                "pause_count": f.pause_count,
                "mean_pause_duration_sec": f.mean_pause_duration_sec,
                "silence_ratio": f.silence_ratio,
                "pitch_mean_hz": f.pitch_mean_hz,
                "pitch_std_hz": f.pitch_std_hz,
                "energy_mean": f.energy_mean,
                "signal_quality": f.signal_quality,
                "acoustic_summary": f.acoustic_summary,
                "caveat_note": f.caveat_note,
            }
        if af.transcript:
            transcript = {
                "text": decrypt_text(af.transcript.encrypted_transcript),
                "asr_engine": af.transcript.asr_engine,
                "detected_language": af.transcript.detected_language,
                "notes": af.transcript.notes,
            }

    return {
        "summary": _serialize_case_summary(s),
        "complainant": {
            "reference_code": comp.reference_code,
            "name": decrypt_text(comp.encrypted_name) if comp.encrypted_name else None,
            "contact": decrypt_text(comp.encrypted_contact) if comp.encrypted_contact else None,
            "is_anonymous": comp.is_anonymous,
            "preferred_language": comp.preferred_language,
        } if comp else None,
        "consent": {
            "consent_given": s.consent_record.consent_given,
            "consent_text_analysis": s.consent_record.consent_text_analysis,
            "consent_voice_analysis": s.consent_record.consent_voice_analysis,
            "consent_human_review": s.consent_record.consent_human_review,
            "consented_at": s.consent_record.consented_at,
        } if s.consent_record else None,
        "complaint_texts": texts,
        "transcript": transcript,
        "acoustic_features": acoustics,
        "language_analysis": {
            "detected_language": lang.detected_language,
            "language_name": lang.language_name,
            "script_detected": lang.script_detected,
            "confidence": lang.confidence,
            "is_supported": lang.is_supported,
            "is_uncertain": lang.is_uncertain,
            "limitations_note": lang.limitations_note,
        } if lang else None,
        "distress_indicators": [
            {
                "id": d.id,
                "indicator_type": d.indicator_type,
                "source_modality": d.source_modality,
                "severity_weight": d.severity_weight,
                "confidence": d.confidence,
                "supporting_evidence": d.supporting_evidence,
                "context_notes": d.context_notes,
                "is_negated": d.is_negated,
            }
            for d in s.distress_indicators
        ],
        "svi_assessment": {
            "id": svi.id,
            "svi_score": svi.svi_score,
            "risk_category": svi.risk_category,
            "status": svi.status,
            "modalities_used": svi.modalities_used,
            "score_breakdown": svi.score_breakdown,
            "explanation": svi.explanation,
            "confidence": svi.confidence,
            "limitations": svi.limitations,
            "immediate_safety_flag": svi.immediate_safety_flag,
            "human_review_priority": svi.human_review_priority,
            "processing_time_ms": svi.processing_time_ms,
        } if svi else None,
        "recommendations": [
            {
                "id": r.id,
                "pathway_type": r.pathway_type,
                "title": r.title,
                "description": r.description,
                "urgency": r.urgency,
                "requires_human_approval": r.requires_human_approval,
            }
            for r in s.recommendations
        ],
        "reviews": [
            {
                "id": rv.id,
                "reviewer_name": rv.reviewer.full_name if rv.reviewer else "Unknown",
                "ai_risk_category": rv.ai_risk_category,
                "ai_svi_score": rv.ai_svi_score,
                "human_decision": rv.human_decision,
                "final_risk_category": rv.final_risk_category,
                "override_reason": rv.override_reason,
                "clinical_observations": rv.clinical_observations,
                "recommended_action": rv.recommended_action,
                "reviewed_at": rv.reviewed_at,
            }
            for rv in s.reviews
        ],
        "support_actions": [
            {
                "id": sa.id,
                "action_type": sa.action_type,
                "details": sa.details,
                "completed_at": sa.completed_at,
            }
            for sa in s.support_actions
        ],
        "status_history": [
            {
                "previous_status": h.previous_status,
                "new_status": h.new_status,
                "reason": h.reason,
                "changed_at": h.changed_at,
            }
            for h in s.status_history
        ],
    }


@router.put("/cases/{case_id}/status")
def update_case_status(
    case_id: int,
    payload: CaseStatusUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    s = db.query(ScreeningSession).filter(ScreeningSession.id == case_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Case not found.")

    prev = s.status
    s.status = payload.new_status
    db.add(CaseStatusHistory(
        session_id=s.id,
        previous_status=prev,
        new_status=payload.new_status,
        changed_by_user_id=current_user.id,
        reason=payload.reason,
    ))
    db.commit()

    log_audit_event(
        db,
        action="case_status_updated",
        resource_type="screening_session",
        resource_id=str(s.id),
        user_id=current_user.id,
        details={"previous_status": prev, "new_status": payload.new_status},
        ip_address=get_client_ip(request),
    )
    sync_document(
        "screening_sessions",
        s.session_code,
        {"status": s.status, "status_reason": payload.reason},
    )
    return {"session_id": s.id, "previous_status": prev, "new_status": s.status}


@router.post("/cases/{case_id}/assign")
def assign_case(
    case_id: int,
    payload: CaseAssignRequest,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    s = db.query(ScreeningSession).filter(ScreeningSession.id == case_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Case not found.")

    assignee = db.query(User).filter(User.id == payload.assigned_to_user_id, User.is_active.is_(True)).first()
    if not assignee:
        raise HTTPException(status_code=404, detail="Target staff user not found or inactive.")

    db.query(CaseAssignment).filter(CaseAssignment.session_id == s.id, CaseAssignment.is_active.is_(True)).update({"is_active": False})
    assign = CaseAssignment(
        session_id=s.id,
        assigned_to_user_id=assignee.id,
        assigned_by_user_id=current_user.id,
        assignment_role=payload.assignment_role,
        notes=payload.notes,
        is_active=True,
    )
    db.add(assign)
    db.commit()

    log_audit_event(
        db,
        action="case_assigned",
        resource_type="screening_session",
        resource_id=str(s.id),
        user_id=current_user.id,
        details={"assigned_to_user_id": assignee.id, "assignee_name": assignee.full_name},
        ip_address=get_client_ip(request),
    )
    sync_document(
        "screening_sessions",
        s.session_code,
        {
            "assigned_to_user_id": assignee.id,
            "assigned_to_name": assignee.full_name,
            "assignment_role": payload.assignment_role,
        },
    )
    return {"message": "Case assigned.", "assigned_to": assignee.full_name}


@router.get("/reviews/pending")
def get_pending_reviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "counsellor", "officer")),
):
    sessions = (
        db.query(ScreeningSession)
        .filter(ScreeningSession.status.in_(["awaiting_review", "insufficient_evidence"]))
        .order_by(desc(ScreeningSession.created_at))
        .all()
    )
    return {"total": len(sessions), "items": [_serialize_case_summary(s) for s in sessions]}


@router.post("/reviews", status_code=status.HTTP_201_CREATED)
def submit_professional_review(
    payload: ReviewCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "counsellor")),
):
    s = db.query(ScreeningSession).filter(ScreeningSession.id == payload.session_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Screening session not found.")

    if payload.human_decision in ("modify", "reject") and not (payload.override_reason and payload.override_reason.strip()):
        raise HTTPException(status_code=400, detail="An override reason is required when modifying or rejecting AI suggestions.")

    svi = s.svi_assessments[-1] if s.svi_assessments else None
    review = ProfessionalReview(
        session_id=s.id,
        reviewer_id=current_user.id,
        ai_risk_category=svi.risk_category if svi else "Unknown",
        ai_svi_score=svi.svi_score if svi else None,
        human_decision=payload.human_decision,
        final_risk_category=payload.final_risk_category,
        override_reason=payload.override_reason,
        clinical_observations=payload.clinical_observations,
        recommended_action=payload.recommended_action,
    )
    db.add(review)

    prev_status = s.status
    s.status = "reviewed"
    db.add(CaseStatusHistory(
        session_id=s.id,
        previous_status=prev_status,
        new_status="reviewed",
        changed_by_user_id=current_user.id,
        reason=f"Professional review ({payload.human_decision}) -> {payload.final_risk_category}",
    ))
    db.commit()
    db.refresh(review)

    log_audit_event(
        db,
        action="professional_review_submitted",
        resource_type="professional_review",
        resource_id=str(review.id),
        user_id=current_user.id,
        details={
            "session_id": s.id,
            "ai_risk": review.ai_risk_category,
            "human_decision": review.human_decision,
            "final_risk": review.final_risk_category,
        },
        ip_address=get_client_ip(request),
    )
    sync_document(
        "reviews",
        str(review.id),
        {
            "review_id": review.id,
            "session_id": s.id,
            "session_code": s.session_code,
            "reviewer_id": current_user.id,
            "ai_risk_category": review.ai_risk_category,
            "ai_svi_score": review.ai_svi_score,
            "human_decision": review.human_decision,
            "final_risk_category": review.final_risk_category,
            "override_reason": review.override_reason,
            "recommended_action": review.recommended_action,
        },
    )
    sync_document(
        "screening_sessions",
        s.session_code,
        {"status": s.status, "final_risk_category": review.final_risk_category},
    )
    return {"id": review.id, "session_id": s.id, "status": s.status, "final_risk_category": review.final_risk_category}


@router.put("/reviews/{review_id}")
def update_review_and_actions(
    review_id: int,
    payload: ReviewUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "counsellor")),
):
    review = db.query(ProfessionalReview).filter(ProfessionalReview.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found.")

    if payload.human_decision:
        review.human_decision = payload.human_decision
    if payload.final_risk_category:
        review.final_risk_category = payload.final_risk_category
    if payload.override_reason is not None:
        review.override_reason = payload.override_reason
    if payload.clinical_observations is not None:
        review.clinical_observations = payload.clinical_observations
    if payload.recommended_action is not None:
        review.recommended_action = payload.recommended_action

    if payload.support_action_type and payload.support_action_details:
        db.add(SupportAction(
            session_id=review.session_id,
            performed_by_user_id=current_user.id,
            action_type=payload.support_action_type,
            details=payload.support_action_details,
            consent_verified=True,
        ))

    db.commit()
    log_audit_event(
        db,
        action="professional_review_updated",
        resource_type="professional_review",
        resource_id=str(review.id),
        user_id=current_user.id,
        ip_address=get_client_ip(request),
    )
    return {"id": review.id, "message": "Review updated."}
