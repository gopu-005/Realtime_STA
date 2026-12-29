from typing import Any, Dict, Optional
from sqlalchemy.orm import Session
from app.models.models import (
    AcousticFeature,
    AudioFile,
    CaseStatusHistory,
    ComplaintText,
    DistressIndicator,
    LanguageAnalysis,
    ModelVersion,
    RiskCategory,
    ScreeningSession,
    SpeechTranscript,
    SupportRecommendation,
    SVIAssessment,
    SystemSetting,
)
from app.security.crypto import encrypt_text
from app.ai.nlp.analyzer import analyze_text
from app.ai.speech.analyzer import analyze_audio
from app.ai.svi.engine import compute_svi
from app.ai.emotion.triage import generate_recommendations


def get_svi_thresholds(db: Session) -> Dict[str, int]:
    defaults = {"low_max": 24, "moderate_max": 49, "high_max": 74}
    mapping = {
        "svi_low_max": "low_max",
        "svi_moderate_max": "moderate_max",
        "svi_high_max": "high_max",
    }
    rows = db.query(SystemSetting).filter(SystemSetting.key.in_(list(mapping.keys()))).all()
    for row in rows:
        try:
            defaults[mapping[row.key]] = int(row.value)
        except ValueError:
            pass
    return defaults


def run_text_screening_pipeline(
    db: Session,
    session: ScreeningSession,
    text: str,
    declared_language: Optional[str] = None,
    processing_start_ms: int = 0,
    elapsed_ms: int = 0,
) -> Dict[str, Any]:
    lang_hint = declared_language or session.preferred_language
    nlp_res = analyze_text(text, declared_language=lang_hint)

    # Persist encrypted narrative
    ct = ComplaintText(
        session_id=session.id,
        encrypted_content=encrypt_text(text) or "",
        word_count=nlp_res["word_count"],
        source_type="written",
    )
    db.add(ct)

    # Persist language analysis
    lang = nlp_res["language"]
    la = LanguageAnalysis(
        session_id=session.id,
        detected_language=lang["detected_language"],
        language_name=lang["language_name"],
        script_detected=lang["script_detected"],
        confidence=lang["confidence"],
        is_supported=lang["is_supported"],
        is_uncertain=lang["is_uncertain"],
        translation_applied=lang["translation_applied"],
        limitations_note=lang["limitations_note"],
    )
    db.add(la)

    # Persist distress indicators
    for ind in nlp_res["detected_indicators"]:
        db.add(DistressIndicator(
            session_id=session.id,
            indicator_type=ind["indicator_type"],
            source_modality=ind["source_modality"],
            severity_weight=ind["severity_weight"],
            confidence=ind["confidence"],
            supporting_evidence=ind["supporting_evidence"],
            context_notes=ind["context_notes"],
            is_negated=ind["is_negated"],
        ))

    thresholds = get_svi_thresholds(db)
    svi_res = compute_svi(text_analysis=nlp_res, audio_analysis=None, thresholds=thresholds)

    return _persist_svi_and_recommendations(db, session, svi_res, elapsed_ms)


def run_voice_screening_pipeline(
    db: Session,
    session: ScreeningSession,
    audio_record: AudioFile,
    provided_transcript: Optional[str] = None,
    elapsed_ms: int = 0,
) -> Dict[str, Any]:
    audio_res = analyze_audio(
        audio_record.storage_path,
        language_hint=session.preferred_language,
        provided_transcript=provided_transcript,
    )

    if audio_res.get("status") == "completed":
        audio_record.duration_seconds = audio_res.get("duration_seconds")
        af = AcousticFeature(
            audio_file_id=audio_record.id,
            duration_seconds=audio_res["duration_seconds"],
            speech_rate_wpm=audio_res.get("speech_rate_wpm"),
            pause_count=audio_res.get("pause_count", 0),
            mean_pause_duration_sec=audio_res.get("mean_pause_duration_sec", 0.0),
            silence_ratio=audio_res.get("silence_ratio", 0.0),
            pitch_mean_hz=audio_res.get("pitch_mean_hz"),
            pitch_std_hz=audio_res.get("pitch_std_hz"),
            energy_mean=audio_res.get("energy_mean"),
            energy_std=audio_res.get("energy_std"),
            zero_crossing_rate=audio_res.get("zero_crossing_rate"),
            spectral_centroid_mean=audio_res.get("spectral_centroid_mean"),
            signal_quality=audio_res.get("signal_quality", "acceptable"),
            acoustic_summary={"cues": audio_res.get("acoustic_cues", []), "cue_score": audio_res.get("acoustic_cue_score", 0.0)},
            caveat_note=audio_res["caveat_note"],
        )
        db.add(af)

        asr = audio_res.get("asr", {})
        transcript_text = asr.get("transcript", "")
        st = SpeechTranscript(
            audio_file_id=audio_record.id,
            encrypted_transcript=encrypt_text(transcript_text) if transcript_text else "",
            detected_language=asr.get("detected_language"),
            asr_engine=asr.get("asr_engine", "unknown"),
            confidence=asr.get("confidence", 0.0),
            notes=asr.get("notes"),
        )
        db.add(st)

        nlp_res = None
        if transcript_text and len(transcript_text.split()) >= 3:
            nlp_res = analyze_text(transcript_text, declared_language=session.preferred_language)
            lang = nlp_res["language"]
            db.add(LanguageAnalysis(
                session_id=session.id,
                detected_language=lang["detected_language"],
                language_name=lang["language_name"],
                script_detected=lang["script_detected"],
                confidence=lang["confidence"],
                is_supported=lang["is_supported"],
                is_uncertain=lang["is_uncertain"],
                translation_applied=lang["translation_applied"],
                limitations_note=lang["limitations_note"],
            ))
            for ind in nlp_res["detected_indicators"]:
                db.add(DistressIndicator(
                    session_id=session.id,
                    indicator_type=ind["indicator_type"],
                    source_modality="voice_transcript",
                    severity_weight=ind["severity_weight"],
                    confidence=ind["confidence"],
                    supporting_evidence=ind["supporting_evidence"],
                    context_notes=ind["context_notes"],
                    is_negated=ind["is_negated"],
                ))
        else:
            # Also check if there is already a written complaint text in this session
            existing_text = db.query(ComplaintText).filter(ComplaintText.session_id == session.id).first()
            if existing_text:
                from app.security.crypto import decrypt_text
                plain = decrypt_text(existing_text.encrypted_content)
                if plain:
                    nlp_res = analyze_text(plain, declared_language=session.preferred_language)

        thresholds = get_svi_thresholds(db)
        svi_res = compute_svi(text_analysis=nlp_res, audio_analysis=audio_res, thresholds=thresholds)
    else:
        svi_res = compute_svi(text_analysis=None, audio_analysis=audio_res, thresholds=get_svi_thresholds(db))

    return _persist_svi_and_recommendations(db, session, svi_res, elapsed_ms, audio_res=audio_res)


def _persist_svi_and_recommendations(
    db: Session,
    session: ScreeningSession,
    svi_res: Dict[str, Any],
    elapsed_ms: int,
    audio_res: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    mv = db.query(ModelVersion).filter(ModelVersion.model_name == "svi_weighted_prototype").first()
    rc = db.query(RiskCategory).filter(RiskCategory.name == svi_res["risk_category"]).first()

    svi = SVIAssessment(
        session_id=session.id,
        model_version_id=mv.id if mv else None,
        risk_category_id=rc.id if rc else None,
        svi_score=svi_res["svi_score"],
        risk_category=svi_res["risk_category"],
        status=svi_res["status"],
        modalities_used=svi_res["modalities_used"],
        score_breakdown=svi_res["score_breakdown"],
        explanation=svi_res["explanation"],
        confidence=svi_res["confidence"],
        limitations=svi_res["limitations"],
        immediate_safety_flag=svi_res["immediate_safety_flag"],
        human_review_priority=svi_res["human_review_priority"],
        processing_time_ms=elapsed_ms,
    )
    db.add(svi)

    # Clear old recommendations for this session if re-run
    db.query(SupportRecommendation).filter(SupportRecommendation.session_id == session.id).delete()
    recs = generate_recommendations(svi_res["risk_category"], svi_res["immediate_safety_flag"])
    for r in recs:
        db.add(SupportRecommendation(
            session_id=session.id,
            pathway_type=r["pathway_type"],
            title=r["title"],
            description=r["description"],
            urgency=r["urgency"],
            requires_human_approval=r["requires_human_approval"],
        ))

    prev_status = session.status
    new_status = "insufficient_evidence" if svi_res["status"] == "insufficient_evidence" else "awaiting_review"
    session.status = new_status
    session.priority_level = svi_res["human_review_priority"]

    db.add(CaseStatusHistory(
        session_id=session.id,
        previous_status=prev_status,
        new_status=new_status,
        reason=f"AI screening completed ({svi_res['risk_category']}).",
    ))
    db.commit()
    db.refresh(svi)

    return {
        "session_id": session.id,
        "session_code": session.session_code,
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
        },
        "recommendations": recs,
        "audio_analysis": audio_res,
    }
