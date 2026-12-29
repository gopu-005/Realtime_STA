import re
import unicodedata
from typing import Dict, Any

SUPPORTED_LANGUAGES: Dict[str, Dict[str, Any]] = {
    "en": {"name": "English", "script": "Latin"},
    "hi": {"name": "Hindi", "script": "Devanagari"},
    "ta": {"name": "Tamil", "script": "Tamil"},
    "te": {"name": "Telugu", "script": "Telugu"},
    "ml": {"name": "Malayalam", "script": "Malayalam"},
    "kn": {"name": "Kannada", "script": "Kannada"},
}

SCRIPT_RANGES = [
    ("hi", "Devanagari", 0x0900, 0x097F),
    ("ta", "Tamil", 0x0B80, 0x0BFF),
    ("te", "Telugu", 0x0C00, 0x0C7F),
    ("kn", "Kannada", 0x0C80, 0x0CFF),
    ("ml", "Malayalam", 0x0D00, 0x0D7F),
]

OTHER_SCRIPTS = [
    ("bn", "Bengali", 0x0980, 0x09FF),
    ("gu", "Gujarati", 0x0A80, 0x0AFF),
    ("pa", "Gurmukhi", 0x0A00, 0x0A7F),
    ("or", "Oriya", 0x0B00, 0x0B7F),
    ("ar", "Arabic/Urdu", 0x0600, 0x06FF),
]

ROMANIZED_HINTS = {
    "hi": {"mujhe", "darr", "dar", "madad", "bachao", "nahi", "bahut", "ghar", "parivaar", "dhamki", "pareshan"},
    "ta": {"bayam", "udavi", "veedu", "illai", "romba", "kashtam", "mirattal"},
    "te": {"bhayam", "sahayam", "illu", "ledu", "chala", "bedirimpu"},
    "ml": {"bhayam", "sahayam", "veedu", "illa", "valare", "bheeshani"},
    "kn": {"bhaya", "sahaya", "mane", "illa", "tumba", "bedarike"},
}


def normalize_text(text: str, lang_code: str = "en") -> str:
    """Normalize Unicode and whitespace while preserving Indic scripts."""
    if not text:
        return ""
    normalized = unicodedata.normalize("NFC", text)
    normalized = re.sub(r"\s+", " ", normalized).strip()
    if lang_code == "en":
        return normalized
    return normalized


def detect_language(text: str, declared_language: str | None = None) -> Dict[str, Any]:
    """Identify language and script support without silently defaulting unsupported scripts to English."""
    cleaned = normalize_text(text)
    if not cleaned or len(cleaned) < 3:
        return {
            "detected_language": declared_language or "unknown",
            "language_name": SUPPORTED_LANGUAGES.get(declared_language or "", {}).get("name", "Unknown"),
            "script_detected": "Unknown",
            "confidence": 0.0,
            "is_supported": False,
            "is_uncertain": True,
            "translation_applied": False,
            "limitations_note": "Input text is too short for reliable language identification.",
        }

    alpha_chars = [ch for ch in cleaned if ch.isalpha()]
    total_alpha = len(alpha_chars)
    if total_alpha == 0:
        return {
            "detected_language": "unknown",
            "language_name": "Unknown",
            "script_detected": "Non-alphabetic",
            "confidence": 0.0,
            "is_supported": False,
            "is_uncertain": True,
            "translation_applied": False,
            "limitations_note": "No alphabetic characters detected; cannot identify language.",
        }

    # Check supported Indic scripts
    for code, script_name, start, end in SCRIPT_RANGES:
        count = sum(1 for ch in alpha_chars if start <= ord(ch) <= end)
        ratio = count / total_alpha
        if ratio >= 0.25:
            return {
                "detected_language": code,
                "language_name": SUPPORTED_LANGUAGES[code]["name"],
                "script_detected": script_name,
                "confidence": round(min(0.98, 0.55 + ratio * 0.43), 3),
                "is_supported": True,
                "is_uncertain": ratio < 0.5,
                "translation_applied": False,
                "limitations_note": (
                    f"{SUPPORTED_LANGUAGES[code]['name']} detected via {script_name} script. "
                    "Prototype Indic NLP uses curated lexicons and contextual rules; human review is recommended."
                ),
            }

    # Check unsupported Indic/other scripts explicitly
    for code, script_name, start, end in OTHER_SCRIPTS:
        count = sum(1 for ch in alpha_chars if start <= ord(ch) <= end)
        ratio = count / total_alpha
        if ratio >= 0.25:
            return {
                "detected_language": code,
                "language_name": script_name,
                "script_detected": script_name,
                "confidence": round(min(0.95, 0.5 + ratio * 0.45), 3),
                "is_supported": False,
                "is_uncertain": True,
                "translation_applied": False,
                "limitations_note": (
                    f"Detected {script_name} script which is not yet in the supported language set "
                    "(English, Hindi, Tamil, Telugu, Malayalam, Kannada). Do not interpret as English; escalate to human translator."
                ),
            }

    # Latin script check (English vs Romanized Indic)
    latin_count = sum(1 for ch in alpha_chars if ("A" <= ch <= "Z") or ("a" <= ch <= "z"))
    latin_ratio = latin_count / total_alpha
    if latin_ratio >= 0.6:
        tokens = set(re.findall(r"[a-zA-Z]+", cleaned.lower()))
        best_roman_lang = None
        best_hits = 0
        for code, hints in ROMANIZED_HINTS.items():
            hits = len(tokens.intersection(hints))
            if hits > best_hits:
                best_hits = hits
                best_roman_lang = code

        if best_roman_lang and best_hits >= 2:
            return {
                "detected_language": best_roman_lang,
                "language_name": f"{SUPPORTED_LANGUAGES[best_roman_lang]['name']} (Romanized)",
                "script_detected": "Latin (Romanized)",
                "confidence": round(min(0.85, 0.45 + best_hits * 0.1), 3),
                "is_supported": True,
                "is_uncertain": True,
                "translation_applied": False,
                "limitations_note": "Romanized Indic text detected. Nuance and idioms may be missed; human review recommended.",
            }

        is_uncertain = bool(declared_language and declared_language != "en")
        return {
            "detected_language": "en",
            "language_name": "English",
            "script_detected": "Latin",
            "confidence": round(min(0.96, 0.6 + latin_ratio * 0.35), 3),
            "is_supported": True,
            "is_uncertain": is_uncertain,
            "translation_applied": False,
            "limitations_note": (
                "Declared language differs from detected Latin script." if is_uncertain
                else "English text processed with contextual NLP and calibrated prototype classifier."
            ),
        }

    return {
        "detected_language": "unknown",
        "language_name": "Unsupported / Mixed Script",
        "script_detected": "Other",
        "confidence": 0.2,
        "is_supported": False,
        "is_uncertain": True,
        "translation_applied": False,
        "limitations_note": "Unsupported script or mixed characters; requires human language verification.",
    }
