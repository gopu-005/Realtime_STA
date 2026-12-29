import os
import tempfile
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from app.ai.multilingual.processor import detect_language
from app.ai.nlp.analyzer import analyze_text
from app.ai.speech.analyzer import analyze_audio
from app.ai.svi.engine import compute_svi
from app.models.models import User
from app.schemas.schemas import StandaloneSVIRequest, TextAnalysisRequest
from app.security.deps import require_roles

router = APIRouter(prefix="/api/ai", tags=["AI Modules"])


@router.post("/text-analysis")
def ai_text_analysis(
    payload: TextAnalysisRequest,
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    return analyze_text(payload.text, declared_language=payload.declared_language)


@router.post("/language-detection")
def ai_language_detection(
    payload: TextAnalysisRequest,
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    return detect_language(payload.text, declared_language=payload.declared_language)


@router.post("/speech-analysis")
async def ai_speech_analysis(
    file: UploadFile = File(...),
    language_hint: str | None = Form(default=None),
    transcript_hint: str | None = Form(default=None),
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    ext = os.path.splitext(file.filename or ".wav")[1].lower()
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty audio file.")
    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
        tmp.write(content)
        tmp_path = tmp.name
    try:
        return analyze_audio(tmp_path, language_hint=language_hint, provided_transcript=transcript_hint)
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


@router.post("/svi-score")
def ai_svi_score(
    payload: StandaloneSVIRequest,
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    text_res = analyze_text(payload.text, declared_language=payload.declared_language) if payload.text else None
    audio_res = (
        {"status": "completed", "acoustic_cue_score": payload.acoustic_cue_score, "acoustic_cues": ["Provided cue score"]}
        if payload.acoustic_cue_score is not None
        else None
    )
    return compute_svi(text_analysis=text_res, audio_analysis=audio_res)
