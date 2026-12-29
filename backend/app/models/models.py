from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Table,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship
from app.database.session import Base


def utcnow():
    return datetime.now(timezone.utc)


role_permissions = Table(
    "role_permissions",
    Base.metadata,
    Column("role_id", Integer, ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True),
    Column("permission_id", Integer, ForeignKey("permissions.id", ondelete="CASCADE"), primary_key=True),
)


class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), unique=True, nullable=False, index=True)
    description = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    permissions = relationship("Permission", secondary=role_permissions, back_populates="roles")
    users = relationship("User", back_populates="role")


class Permission(Base):
    __tablename__ = "permissions"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    roles = relationship("Role", secondary=role_permissions, back_populates="permissions")


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(80), unique=True, nullable=False, index=True)
    email = Column(String(150), unique=True, nullable=False, index=True)
    full_name = Column(String(150), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False, index=True)
    is_active = Column(Boolean, default=True, nullable=False)
    last_login_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    role = relationship("Role", back_populates="users")
    reviews = relationship("ProfessionalReview", back_populates="reviewer")
    audit_logs = relationship("AuditLog", back_populates="user")


class Complainant(Base):
    __tablename__ = "complainants"

    id = Column(Integer, primary_key=True, index=True)
    reference_code = Column(String(40), unique=True, nullable=False, index=True)
    encrypted_name = Column(Text, nullable=True)
    encrypted_contact = Column(Text, nullable=True)
    preferred_language = Column(String(30), default="en", nullable=False)
    is_anonymous = Column(Boolean, default=False, nullable=False)
    created_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    sessions = relationship("ScreeningSession", back_populates="complainant", cascade="all, delete-orphan")


class ScreeningSession(Base):
    __tablename__ = "screening_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_code = Column(String(50), unique=True, nullable=False, index=True)
    complainant_id = Column(Integer, ForeignKey("complainants.id", ondelete="CASCADE"), nullable=False, index=True)
    created_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    intake_channel = Column(String(30), default="web_portal", nullable=False)
    preferred_language = Column(String(30), default="en", nullable=False)
    status = Column(String(40), default="pending_consent", nullable=False, index=True)
    priority_level = Column(String(30), default="normal", nullable=False, index=True)
    retention_expires_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    complainant = relationship("Complainant", back_populates="sessions")
    consent_record = relationship("ConsentRecord", back_populates="session", uselist=False, cascade="all, delete-orphan")
    complaint_texts = relationship("ComplaintText", back_populates="session", cascade="all, delete-orphan")
    audio_files = relationship("AudioFile", back_populates="session", cascade="all, delete-orphan")
    language_analyses = relationship("LanguageAnalysis", back_populates="session", cascade="all, delete-orphan")
    distress_indicators = relationship("DistressIndicator", back_populates="session", cascade="all, delete-orphan")
    svi_assessments = relationship("SVIAssessment", back_populates="session", cascade="all, delete-orphan")
    recommendations = relationship("SupportRecommendation", back_populates="session", cascade="all, delete-orphan")
    assignments = relationship("CaseAssignment", back_populates="session", cascade="all, delete-orphan")
    reviews = relationship("ProfessionalReview", back_populates="session", cascade="all, delete-orphan")
    support_actions = relationship("SupportAction", back_populates="session", cascade="all, delete-orphan")
    status_history = relationship("CaseStatusHistory", back_populates="session", cascade="all, delete-orphan")


class ConsentRecord(Base):
    __tablename__ = "consent_records"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("screening_sessions.id", ondelete="CASCADE"), unique=True, nullable=False)
    consent_given = Column(Boolean, nullable=False)
    consent_text_analysis = Column(Boolean, default=True, nullable=False)
    consent_voice_analysis = Column(Boolean, default=False, nullable=False)
    consent_human_review = Column(Boolean, default=True, nullable=False)
    privacy_notice_version = Column(String(30), default="v1.0", nullable=False)
    consented_by_label = Column(String(100), nullable=True)
    ip_hash = Column(String(64), nullable=True)
    consented_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("ScreeningSession", back_populates="consent_record")


class ComplaintText(Base):
    __tablename__ = "complaint_texts"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("screening_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    encrypted_content = Column(Text, nullable=False)
    word_count = Column(Integer, default=0, nullable=False)
    source_type = Column(String(30), default="written", nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("ScreeningSession", back_populates="complaint_texts")


class AudioFile(Base):
    __tablename__ = "audio_files"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("screening_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    stored_filename = Column(String(255), nullable=False)
    storage_path = Column(String(500), nullable=False)
    mime_type = Column(String(80), nullable=False)
    file_size_bytes = Column(Integer, nullable=False)
    sha256_checksum = Column(String(64), nullable=False)
    duration_seconds = Column(Float, nullable=True)
    retention_expires_at = Column(DateTime(timezone=True), nullable=True)
    is_deleted = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("ScreeningSession", back_populates="audio_files")
    transcript = relationship("SpeechTranscript", back_populates="audio_file", uselist=False, cascade="all, delete-orphan")
    acoustic_features = relationship("AcousticFeature", back_populates="audio_file", uselist=False, cascade="all, delete-orphan")


class SpeechTranscript(Base):
    __tablename__ = "speech_transcripts"

    id = Column(Integer, primary_key=True, index=True)
    audio_file_id = Column(Integer, ForeignKey("audio_files.id", ondelete="CASCADE"), unique=True, nullable=False)
    encrypted_transcript = Column(Text, nullable=False)
    detected_language = Column(String(30), nullable=True)
    asr_engine = Column(String(80), nullable=False)
    confidence = Column(Float, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    audio_file = relationship("AudioFile", back_populates="transcript")


class LanguageAnalysis(Base):
    __tablename__ = "language_analysis"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("screening_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    detected_language = Column(String(30), nullable=False)
    language_name = Column(String(60), nullable=False)
    script_detected = Column(String(40), nullable=False)
    confidence = Column(Float, nullable=False)
    is_supported = Column(Boolean, default=True, nullable=False)
    is_uncertain = Column(Boolean, default=False, nullable=False)
    translation_applied = Column(Boolean, default=False, nullable=False)
    limitations_note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("ScreeningSession", back_populates="language_analyses")


class AcousticFeature(Base):
    __tablename__ = "acoustic_features"

    id = Column(Integer, primary_key=True, index=True)
    audio_file_id = Column(Integer, ForeignKey("audio_files.id", ondelete="CASCADE"), unique=True, nullable=False)
    duration_seconds = Column(Float, nullable=False)
    speech_rate_wpm = Column(Float, nullable=True)
    pause_count = Column(Integer, default=0, nullable=False)
    mean_pause_duration_sec = Column(Float, default=0.0, nullable=False)
    silence_ratio = Column(Float, default=0.0, nullable=False)
    pitch_mean_hz = Column(Float, nullable=True)
    pitch_std_hz = Column(Float, nullable=True)
    energy_mean = Column(Float, nullable=True)
    energy_std = Column(Float, nullable=True)
    zero_crossing_rate = Column(Float, nullable=True)
    spectral_centroid_mean = Column(Float, nullable=True)
    signal_quality = Column(String(30), default="acceptable", nullable=False)
    acoustic_summary = Column(JSON, nullable=True)
    caveat_note = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    audio_file = relationship("AudioFile", back_populates="acoustic_features")


class DistressIndicator(Base):
    __tablename__ = "distress_indicators"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("screening_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    indicator_type = Column(String(60), nullable=False, index=True)
    source_modality = Column(String(30), nullable=False)
    severity_weight = Column(Float, nullable=False)
    confidence = Column(Float, nullable=False)
    supporting_evidence = Column(Text, nullable=True)
    context_notes = Column(Text, nullable=True)
    is_negated = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("ScreeningSession", back_populates="distress_indicators")


class RiskCategory(Base):
    __tablename__ = "risk_categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(30), unique=True, nullable=False)
    min_score = Column(Integer, nullable=False)
    max_score = Column(Integer, nullable=False)
    description = Column(String(255), nullable=False)
    review_priority = Column(String(30), nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class ModelVersion(Base):
    __tablename__ = "model_versions"

    id = Column(Integer, primary_key=True, index=True)
    model_name = Column(String(100), nullable=False)
    version = Column(String(40), nullable=False)
    module_type = Column(String(40), nullable=False)
    status = Column(String(30), default="prototype", nullable=False)
    description = Column(Text, nullable=True)
    metrics_json = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    __table_args__ = (UniqueConstraint("model_name", "version", name="uq_model_name_version"),)


class SVIAssessment(Base):
    __tablename__ = "svi_assessments"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("screening_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    model_version_id = Column(Integer, ForeignKey("model_versions.id"), nullable=True)
    risk_category_id = Column(Integer, ForeignKey("risk_categories.id"), nullable=True)
    svi_score = Column(Float, nullable=True)
    risk_category = Column(String(30), nullable=False, index=True)
    status = Column(String(40), default="completed", nullable=False)
    modalities_used = Column(JSON, nullable=False)
    score_breakdown = Column(JSON, nullable=False)
    explanation = Column(Text, nullable=False)
    confidence = Column(Float, nullable=False)
    limitations = Column(Text, nullable=False)
    immediate_safety_flag = Column(Boolean, default=False, nullable=False, index=True)
    human_review_priority = Column(String(30), nullable=False)
    processing_time_ms = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("ScreeningSession", back_populates="svi_assessments")


class SupportRecommendation(Base):
    __tablename__ = "support_recommendations"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("screening_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    pathway_type = Column(String(60), nullable=False)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    urgency = Column(String(30), nullable=False)
    requires_human_approval = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("ScreeningSession", back_populates="recommendations")


class CaseAssignment(Base):
    __tablename__ = "case_assignments"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("screening_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_to_user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    assigned_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    assignment_role = Column(String(40), default="counsellor", nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    notes = Column(Text, nullable=True)
    assigned_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("ScreeningSession", back_populates="assignments")
    assigned_to = relationship("User", foreign_keys=[assigned_to_user_id])


class ProfessionalReview(Base):
    __tablename__ = "professional_reviews"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("screening_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    reviewer_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    ai_risk_category = Column(String(30), nullable=False)
    ai_svi_score = Column(Float, nullable=True)
    human_decision = Column(String(30), nullable=False)  # confirm, modify, reject
    final_risk_category = Column(String(30), nullable=False)
    override_reason = Column(Text, nullable=True)
    clinical_observations = Column(Text, nullable=False)
    recommended_action = Column(Text, nullable=True)
    reviewed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    session = relationship("ScreeningSession", back_populates="reviews")
    reviewer = relationship("User", back_populates="reviews")


class SupportAction(Base):
    __tablename__ = "support_actions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("screening_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    performed_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    action_type = Column(String(80), nullable=False)
    details = Column(Text, nullable=False)
    consent_verified = Column(Boolean, default=True, nullable=False)
    completed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("ScreeningSession", back_populates="support_actions")


class CaseStatusHistory(Base):
    __tablename__ = "case_status_history"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("screening_sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    previous_status = Column(String(40), nullable=True)
    new_status = Column(String(40), nullable=False)
    changed_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reason = Column(Text, nullable=True)
    changed_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    session = relationship("ScreeningSession", back_populates="status_history")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    action = Column(String(100), nullable=False, index=True)
    resource_type = Column(String(60), nullable=False)
    resource_id = Column(String(60), nullable=True)
    details = Column(JSON, nullable=True)
    ip_address = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)

    user = relationship("User", back_populates="audit_logs")


class SystemSetting(Base):
    __tablename__ = "system_settings"

    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(80), unique=True, nullable=False, index=True)
    value = Column(String(255), nullable=False)
    description = Column(String(255), nullable=True)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


Index("ix_screening_sessions_created_at", ScreeningSession.created_at)
Index("ix_svi_assessments_created_at", SVIAssessment.created_at)
