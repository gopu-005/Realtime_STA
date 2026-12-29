from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, EmailStr, Field


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=60)
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=8, max_length=128)
    role_name: str = Field(default="officer")


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role_name: Optional[str] = None
    is_active: Optional[bool] = None


class UserOut(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: str
    permissions: List[str] = []
    is_active: bool
    created_at: datetime


class LoginRequest(BaseModel):
    username: str
    password: str


class ComplainantCreate(BaseModel):
    name: Optional[str] = None
    contact: Optional[str] = None
    preferred_language: str = "en"
    is_anonymous: bool = False


class ComplainantOut(BaseModel):
    id: int
    reference_code: str
    name: Optional[str] = None
    contact: Optional[str] = None
    preferred_language: str
    is_anonymous: bool
    created_at: datetime


class ConsentCreate(BaseModel):
    session_id: int
    consent_given: bool
    consent_text_analysis: bool = True
    consent_voice_analysis: bool = False
    consent_human_review: bool = True
    consented_by_label: Optional[str] = "complainant"


class ConsentOut(BaseModel):
    id: int
    session_id: int
    consent_given: bool
    consent_text_analysis: bool
    consent_voice_analysis: bool
    consent_human_review: bool
    privacy_notice_version: str
    consented_at: datetime


class ScreeningCreate(BaseModel):
    complainant_id: Optional[int] = None
    complainant_name: Optional[str] = None
    complainant_contact: Optional[str] = None
    is_anonymous: bool = True
    preferred_language: str = "en"
    intake_channel: str = "web_portal"


class TextAnalysisRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=15000)
    declared_language: Optional[str] = None


class StandaloneSVIRequest(BaseModel):
    text: Optional[str] = None
    declared_language: Optional[str] = None
    acoustic_cue_score: Optional[float] = None


class CaseAssignRequest(BaseModel):
    assigned_to_user_id: int
    assignment_role: str = "counsellor"
    notes: Optional[str] = None


class CaseStatusUpdate(BaseModel):
    new_status: str
    reason: Optional[str] = None


class ReviewCreate(BaseModel):
    session_id: int
    human_decision: str = Field(..., pattern="^(confirm|modify|reject)$")
    final_risk_category: str = Field(..., pattern="^(Low|Moderate|High|Critical)$")
    override_reason: Optional[str] = None
    clinical_observations: str = Field(..., min_length=3)
    recommended_action: Optional[str] = None


class ReviewUpdate(BaseModel):
    human_decision: Optional[str] = Field(default=None, pattern="^(confirm|modify|reject)$")
    final_risk_category: Optional[str] = Field(default=None, pattern="^(Low|Moderate|High|Critical)$")
    override_reason: Optional[str] = None
    clinical_observations: Optional[str] = None
    recommended_action: Optional[str] = None
    support_action_type: Optional[str] = None
    support_action_details: Optional[str] = None


class SettingUpdate(BaseModel):
    value: str
