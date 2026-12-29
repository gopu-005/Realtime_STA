import uuid
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import Complainant, ConsentRecord, ScreeningSession, User
from app.schemas.schemas import ComplainantCreate, ComplainantOut, ConsentCreate, ConsentOut
from app.security.crypto import decrypt_text, encrypt_text, sha256_hash
from app.security.deps import get_client_ip, get_optional_user, require_roles
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/api", tags=["Complainants & Consent"])


@router.post("/complainants", response_model=ComplainantOut, status_code=status.HTTP_201_CREATED)
def create_complainant(
    payload: ComplainantCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    ref_code = f"CMP-{uuid.uuid4().hex[:8].upper()}"
    comp = Complainant(
        reference_code=ref_code,
        encrypted_name=encrypt_text(payload.name) if payload.name and not payload.is_anonymous else None,
        encrypted_contact=encrypt_text(payload.contact) if payload.contact and not payload.is_anonymous else None,
        preferred_language=payload.preferred_language,
        is_anonymous=payload.is_anonymous,
        created_by_user_id=current_user.id if current_user else None,
    )
    db.add(comp)
    db.commit()
    db.refresh(comp)

    log_audit_event(
        db,
        action="complainant_created",
        resource_type="complainant",
        resource_id=str(comp.id),
        user_id=current_user.id if current_user else None,
        details={"reference_code": ref_code, "is_anonymous": payload.is_anonymous},
        ip_address=get_client_ip(request),
    )

    return ComplainantOut(
        id=comp.id,
        reference_code=comp.reference_code,
        name=payload.name if not payload.is_anonymous else None,
        contact=payload.contact if not payload.is_anonymous else None,
        preferred_language=comp.preferred_language,
        is_anonymous=comp.is_anonymous,
        created_at=comp.created_at,
    )


@router.get("/complainants/{complainant_id}", response_model=ComplainantOut)
def get_complainant(
    complainant_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    comp = db.query(Complainant).filter(Complainant.id == complainant_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Complainant not found.")
    return ComplainantOut(
        id=comp.id,
        reference_code=comp.reference_code,
        name=decrypt_text(comp.encrypted_name) if comp.encrypted_name else None,
        contact=decrypt_text(comp.encrypted_contact) if comp.encrypted_contact else None,
        preferred_language=comp.preferred_language,
        is_anonymous=comp.is_anonymous,
        created_at=comp.created_at,
    )


@router.post("/consent", response_model=ConsentOut, status_code=status.HTTP_201_CREATED)
def record_consent(
    payload: ConsentCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    session = db.query(ScreeningSession).filter(ScreeningSession.id == payload.session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Screening session not found.")

    if not payload.consent_given:
        raise HTTPException(
            status_code=400,
            detail="Explicit informed consent is required to proceed with AI-assisted screening.",
        )

    existing = db.query(ConsentRecord).filter(ConsentRecord.session_id == session.id).first()
    if existing:
        existing.consent_given = payload.consent_given
        existing.consent_text_analysis = payload.consent_text_analysis
        existing.consent_voice_analysis = payload.consent_voice_analysis
        existing.consent_human_review = payload.consent_human_review
        existing.consented_by_label = payload.consented_by_label
        db.commit()
        db.refresh(existing)
        consent = existing
    else:
        consent = ConsentRecord(
            session_id=session.id,
            consent_given=payload.consent_given,
            consent_text_analysis=payload.consent_text_analysis,
            consent_voice_analysis=payload.consent_voice_analysis,
            consent_human_review=payload.consent_human_review,
            consented_by_label=payload.consented_by_label,
            ip_hash=sha256_hash(get_client_ip(request)),
        )
        db.add(consent)
        if session.status == "pending_consent":
            session.status = "consent_recorded"
        db.commit()
        db.refresh(consent)

    log_audit_event(
        db,
        action="consent_recorded",
        resource_type="screening_session",
        resource_id=str(session.id),
        user_id=current_user.id if current_user else None,
        details={
            "text_consent": consent.consent_text_analysis,
            "voice_consent": consent.consent_voice_analysis,
        },
        ip_address=get_client_ip(request),
    )

    return ConsentOut(
        id=consent.id,
        session_id=consent.session_id,
        consent_given=consent.consent_given,
        consent_text_analysis=consent.consent_text_analysis,
        consent_voice_analysis=consent.consent_voice_analysis,
        consent_human_review=consent.consent_human_review,
        privacy_notice_version=consent.privacy_notice_version,
        consented_at=consent.consented_at,
    )


@router.get("/consent/{session_id}", response_model=ConsentOut)
def get_consent(session_id: int, db: Session = Depends(get_db)):
    consent = db.query(ConsentRecord).filter(ConsentRecord.session_id == session_id).first()
    if not consent:
        raise HTTPException(status_code=404, detail="Consent record not found for this session.")
    return ConsentOut(
        id=consent.id,
        session_id=consent.session_id,
        consent_given=consent.consent_given,
        consent_text_analysis=consent.consent_text_analysis,
        consent_voice_analysis=consent.consent_voice_analysis,
        consent_human_review=consent.consent_human_review,
        privacy_notice_version=consent.privacy_notice_version,
        consented_at=consent.consented_at,
    )
