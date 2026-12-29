import os
from typing import Any, Dict, Optional
import numpy as np
import librosa
from scipy.signal import butter, filtfilt
from app.core.config import get_settings


ACOUSTIC_CAVEAT = (
    "IMPORTANT: Pitch, pauses, and speech patterns must not be treated as direct proof of trauma "
    "or emotional state. These signals vary due to language, disability, environment, individual "
    "speaking style, and recording quality."
)


def _highpass_filter(y: np.ndarray, sr: int, cutoff: float = 80.0) -> np.ndarray:
    if len(y) < 30:
        return y
    nyq = 0.5 * sr
    normal_cutoff = min(0.95, cutoff / nyq)
    b, a = butter(4, normal_cutoff, btype="high", analog=False)
    return filtfilt(b, a, y)


def _transcribe_with_whisper(file_path: str, language_hint: Optional[str]) -> Dict[str, Any]:
    settings = get_settings()
    if not settings.ENABLE_TRANSFORMER_MODELS:
        return {
            "transcript": "",
            "detected_language": language_hint or "unknown",
            "asr_engine": "whisper-disabled-in-config",
            "confidence": 0.0,
            "notes": "Local Whisper ASR is disabled (ENABLE_TRANSFORMER_MODELS=false). Acoustic features extracted; provide transcript or enable Whisper for automatic ASR.",
        }
    try:
        import whisper  # type: ignore

        model = whisper.load_model(settings.WHISPER_MODEL_SIZE)
        kwargs: Dict[str, Any] = {}
        if language_hint and language_hint in {"en", "hi", "ta", "te", "ml", "kn"}:
            kwargs["language"] = language_hint
        result = model.transcribe(file_path, **kwargs)
        return {
            "transcript": (result.get("text") or "").strip(),
            "detected_language": result.get("language") or language_hint or "unknown",
            "asr_engine": f"openai-whisper-{settings.WHISPER_MODEL_SIZE}",
            "confidence": 0.82,
            "notes": "Transcribed locally using OpenAI Whisper.",
        }
    except ImportError:
        return {
            "transcript": "",
            "detected_language": language_hint or "unknown",
            "asr_engine": "whisper-not-installed",
            "confidence": 0.0,
            "notes": "openai-whisper package not installed. Acoustic analysis completed; install requirements-ml.txt for local ASR.",
        }
    except Exception as exc:
        return {
            "transcript": "",
            "detected_language": language_hint or "unknown",
            "asr_engine": "whisper-error",
            "confidence": 0.0,
            "notes": f"ASR failed safely: {str(exc)[:120]}",
        }


def analyze_audio(
    file_path: str,
    language_hint: Optional[str] = None,
    provided_transcript: Optional[str] = None,
) -> Dict[str, Any]:
    """Validate audio, apply noise reduction, extract Librosa acoustic features, and run ASR if enabled."""
    if not os.path.exists(file_path):
        return {"status": "error", "error": "Audio file not found."}

    try:
        y, sr = librosa.load(file_path, sr=16000, mono=True)
    except Exception as exc:
        return {
            "status": "insufficient_evidence",
            "error": f"Unable to decode audio file: {str(exc)[:120]}",
            "caveat_note": ACOUSTIC_CAVEAT,
        }

    duration = float(librosa.get_duration(y=y, sr=sr))
    if duration < 0.5 or np.max(np.abs(y)) < 1e-4:
        return {
            "status": "insufficient_evidence",
            "duration_seconds": round(duration, 2),
            "signal_quality": "insufficient",
            "error": "Audio is too short (< 0.5s) or silent for reliable acoustic analysis.",
            "caveat_note": ACOUSTIC_CAVEAT,
        }

    # Noise reduction via gentle high-pass filter
    y_clean = _highpass_filter(y, sr, cutoff=80.0)

    # Energy / RMS
    rms = librosa.feature.rms(y=y_clean)[0]
    energy_mean = float(np.mean(rms))
    energy_std = float(np.std(rms))

    # Zero crossing rate & spectral centroid
    zcr = float(np.mean(librosa.feature.zero_crossing_rate(y=y_clean)[0]))
    centroid = float(np.mean(librosa.feature.spectral_centroid(y=y_clean, sr=sr)[0]))

    # Pause & silence ratio via non-silent intervals
    intervals = librosa.effects.split(y_clean, top_db=25)
    speech_samples = sum(int(end - start) for start, end in intervals)
    total_samples = len(y_clean)
    silence_ratio = round(max(0.0, 1.0 - (speech_samples / max(1, total_samples))), 3)

    pause_durations = []
    for i in range(1, len(intervals)):
        gap_sec = (intervals[i][0] - intervals[i - 1][1]) / sr
        if gap_sec >= 0.25:
            pause_durations.append(gap_sec)

    pause_count = len(pause_durations)
    mean_pause_duration = round(float(np.mean(pause_durations)) if pause_durations else 0.0, 3)

    # Pitch estimation via YIN
    try:
        f0 = librosa.yin(y_clean, fmin=60, fmax=400, sr=sr)
        voiced_f0 = f0[(f0 > 65) & (f0 < 395)]
        pitch_mean = round(float(np.mean(voiced_f0)), 2) if len(voiced_f0) > 5 else None
        pitch_std = round(float(np.std(voiced_f0)), 2) if len(voiced_f0) > 5 else None
    except Exception:
        pitch_mean = None
        pitch_std = None

    # Transcription
    if provided_transcript and provided_transcript.strip():
        asr_result = {
            "transcript": provided_transcript.strip(),
            "detected_language": language_hint or "unknown",
            "asr_engine": "provided-or-live-transcript",
            "confidence": 0.75,
            "notes": "Transcript provided alongside audio upload.",
        }
    else:
        asr_result = _transcribe_with_whisper(file_path, language_hint)

    # Speech rate estimation (WPM)
    transcript_words = len(asr_result["transcript"].split()) if asr_result["transcript"] else 0
    if transcript_words > 0:
        speech_rate_wpm = round((transcript_words / duration) * 60.0, 1)
    else:
        # Approximate syllable/onset rate from acoustic onsets
        onsets = librosa.onset.onset_detect(y=y_clean, sr=sr)
        est_words = max(1, len(onsets) / 2.2)
        speech_rate_wpm = round((est_words / duration) * 60.0, 1)

    signal_quality = "acceptable"
    if energy_mean < 0.008:
        signal_quality = "low_volume"
    elif zcr > 0.18:
        signal_quality = "noisy"

    # Bounded acoustic distress cue score (0-25 contribution max, never standalone proof)
    acoustic_cue_score = 0.0
    acoustic_cues = []
    if pitch_std is not None and pitch_std > 45.0:
        acoustic_cue_score += 7.0
        acoustic_cues.append("Elevated pitch variability observed")
    if silence_ratio > 0.45 and pause_count >= 2:
        acoustic_cue_score += 6.0
        acoustic_cues.append("Frequent/extended pauses observed")
    if speech_rate_wpm > 175.0 or (speech_rate_wpm < 80.0 and duration > 3.0):
        acoustic_cue_score += 5.0
        acoustic_cues.append(f"Atypical speech tempo ({speech_rate_wpm} WPM est.)")
    if energy_std > 0.04:
        acoustic_cue_score += 4.0
        acoustic_cues.append("High vocal intensity fluctuation")

    return {
        "status": "completed",
        "duration_seconds": round(duration, 2),
        "speech_rate_wpm": speech_rate_wpm,
        "pause_count": pause_count,
        "mean_pause_duration_sec": mean_pause_duration,
        "silence_ratio": silence_ratio,
        "pitch_mean_hz": pitch_mean,
        "pitch_std_hz": pitch_std,
        "energy_mean": round(energy_mean, 5),
        "energy_std": round(energy_std, 5),
        "zero_crossing_rate": round(zcr, 4),
        "spectral_centroid_mean": round(centroid, 1),
        "signal_quality": signal_quality,
        "acoustic_cue_score": round(min(25.0, acoustic_cue_score), 2),
        "acoustic_cues": acoustic_cues,
        "asr": asr_result,
        "caveat_note": ACOUSTIC_CAVEAT,
    }
