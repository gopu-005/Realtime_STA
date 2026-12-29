from typing import Any, Dict, List, Optional


def compute_svi(
    text_analysis: Optional[Dict[str, Any]] = None,
    audio_analysis: Optional[Dict[str, Any]] = None,
    thresholds: Optional[Dict[str, int]] = None,
) -> Dict[str, Any]:
    """
    Compute explainable Stress Vulnerability Index (SVI: 0-100).
    Returns 'insufficient_evidence' if neither text nor valid audio is available.
    """
    limits = thresholds or {"low_max": 24, "moderate_max": 49, "high_max": 74}

    has_valid_text = bool(text_analysis and text_analysis.get("status") == "completed")
    has_valid_audio = bool(audio_analysis and audio_analysis.get("status") == "completed")

    if not has_valid_text and not has_valid_audio:
        return {
            "status": "insufficient_evidence",
            "svi_score": None,
            "risk_category": "Insufficient Evidence",
            "modalities_used": [],
            "score_breakdown": {},
            "explanation": "Neither sufficient text nor valid audio was available to compute an SVI score.",
            "confidence": 0.0,
            "limitations": "Insufficient input evidence. Please collect more narrative details or have a human officer conduct direct intake.",
            "immediate_safety_flag": False,
            "human_review_priority": "standard",
        }

    modalities: List[str] = []
    breakdown: Dict[str, Any] = {}
    limitations_list: List[str] = [
        "SVI thresholds (0-24 Low, 25-49 Moderate, 50-74 High, 75-100 Critical) are prototype values requiring expert clinical validation.",
        "This score is a screening aid only, not a medical diagnosis or legal determination.",
    ]

    text_score = 0.0
    text_conf = 0.0
    immediate_safety_flag = False

    if has_valid_text and text_analysis:
        modalities.append("text")
        text_score = float(text_analysis.get("nlp_distress_score", 0.0))
        text_conf = float(text_analysis.get("model_confidence", 0.5))
        immediate_safety_flag = bool(text_analysis.get("immediate_safety_flag", False))
        breakdown["text_nlp_contribution"] = round(text_score, 2)
        limitations_list.extend(text_analysis.get("limitations", []))

    acoustic_score = 0.0
    if has_valid_audio and audio_analysis:
        modalities.append("voice_acoustics")
        acoustic_score = float(audio_analysis.get("acoustic_cue_score", 0.0))
        breakdown["acoustic_cue_contribution"] = round(acoustic_score, 2)
        limitations_list.append(audio_analysis.get("caveat_note", ""))
        if audio_analysis.get("signal_quality") in ("noisy", "low_volume"):
            limitations_list.append(
                f"Audio signal quality is '{audio_analysis.get('signal_quality')}'; acoustic cues down-weighted."
            )
            acoustic_score *= 0.6

    # Fusion
    if has_valid_text and has_valid_audio:
        raw_svi = min(100.0, text_score * 0.85 + acoustic_score)
        modality_label = "multimodal_text_and_voice"
        confidence = round(min(0.92, (text_conf * 0.75) + 0.18), 3)
    elif has_valid_text:
        raw_svi = min(100.0, text_score)
        modality_label = "text_only"
        confidence = round(text_conf, 3)
        limitations_list.append("Voice data unavailable; calculated as text-only assessment.")
    else:
        # Voice-only without transcript: strictly capped & flagged for human review
        raw_svi = min(55.0, acoustic_score * 1.6)
        modality_label = "voice_only_acoustic"
        confidence = 0.35
        limitations_list.append(
            "No text or speech transcript available; acoustic-only screening has low confidence and requires human intake."
        )

    svi_score = round(max(0.0, min(100.0, raw_svi)), 1)

    if svi_score <= limits["low_max"]:
        risk_category = "Low"
        priority = "routine"
    elif svi_score <= limits["moderate_max"]:
        risk_category = "Moderate"
        priority = "standard"
    elif svi_score <= limits["high_max"]:
        risk_category = "High"
        priority = "high"
    else:
        risk_category = "Critical"
        priority = "urgent"

    if immediate_safety_flag and priority != "urgent":
        priority = "urgent"

    explanation_parts = [f"Assessment modality: {modality_label}. Computed SVI = {svi_score}/100 ({risk_category})."]
    if has_valid_text and text_analysis:
        inds = [i["indicator_type"] for i in text_analysis.get("detected_indicators", []) if not i.get("is_negated")]
        if inds:
            explanation_parts.append(f"Active text indicators: {', '.join(inds)}.")
        else:
            explanation_parts.append("No active high-distress text indicators were triggered.")
    if has_valid_audio and audio_analysis:
        cues = audio_analysis.get("acoustic_cues", [])
        if cues:
            explanation_parts.append(f"Acoustic observations (non-diagnostic): {'; '.join(cues)}.")
    if immediate_safety_flag:
        explanation_parts.append("SAFETY ALERT: Potential immediate danger or self-harm context detected; separate urgent human safety review required.")

    return {
        "status": "completed",
        "svi_score": svi_score,
        "risk_category": risk_category,
        "modalities_used": modalities,
        "score_breakdown": breakdown,
        "explanation": " ".join(explanation_parts),
        "confidence": confidence,
        "limitations": " | ".join(dict.fromkeys([l for l in limitations_list if l])),
        "immediate_safety_flag": immediate_safety_flag,
        "human_review_priority": priority,
    }
