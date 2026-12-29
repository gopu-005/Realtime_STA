import re
from typing import Any, Dict, List, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from app.ai.multilingual.processor import detect_language, normalize_text

# Curated multilingual lexicons (prototype screening rules, not clinical diagnostics)
INDICATOR_LEXICONS: Dict[str, Dict[str, Any]] = {
    "fear": {
        "weight": 14.0,
        "terms": [
            "afraid", "scared", "terrified", "frightened", "fear", "panic", "panicking", "hide", "hiding",
            "डर", "भय", "घबरा", "பயம்", "భయం", "ഭയം", "ಭಯ",
        ],
    },
    "anxiety": {
        "weight": 11.0,
        "terms": [
            "anxious", "anxiety", "worried", "nervous", "sleepless", "nightmare", "shaking", "trembling",
            "restless", "चिंता", "बेचैन", "கவலை", "ఆందోళన", "ഉത്കണ്ഠ", "ಆತಂಕ",
        ],
    },
    "emotional_distress": {
        "weight": 12.0,
        "terms": [
            "crying", "broken", "overwhelmed", "suffering", "pain", "trauma", "distress", "helpless",
            "devastated", "रो", "तकलीफ", "दुख", "கஷ்டம்", "బాధ", "വേദന", "ನೋವು",
        ],
    },
    "threats_intimidation": {
        "weight": 18.0,
        "terms": [
            "threat", "threatened", "threatening", "blackmail", "stalking", "stalk", "harass", "harassing",
            "beat", "beaten", "hit", "violence", "attack", "force", "locked", "weapon", "kill",
            "धमकी", "मार", "हिंसा", "மிரட்டல்", "అత్యాచారం", "బెదిరింపు", "ഭീഷണി", "ಬೆದರಿಕೆ",
        ],
    },
    "social_isolation": {
        "weight": 10.0,
        "terms": [
            "alone", "nobody", "no one", "isolated", "abandoned", "trapped", "nowhere to go", "cut off",
            "अकेला", "कोई नहीं", "தனிமை", "ఒంటరి", "ഒറ്റയ്ക്ക്", "ಒಂಟಿ",
        ],
    },
    "hopelessness": {
        "weight": 14.0,
        "terms": [
            "hopeless", "no hope", "pointless", "give up", "can't go on", "cannot go on", "nothing left",
            "उम्मीद नहीं", "நம்பிக்கை இல்லை", "ఆశ లేదు", "പ്രതീക്ഷയില്ല", "ನಿರೀಕ್ಷೆ ಇಲ್ಲ",
        ],
    },
    "severe_trauma": {
        "weight": 16.0,
        "terms": [
            "assault", "abused", "abuse", "molested", "raped", "rape", "kidnapped", "torture", "bleeding",
            "injured", "hospital", "emergency", "शोषण", "हमला", "வன்முறை", "దాడి", "പീഡനം", "ದೌರ್ಜನ್ಯ",
        ],
    },
    "self_harm_risk": {
        "weight": 22.0,
        "terms": [
            "end my life", "kill myself", "hurt myself", "self harm", "self-harm", "suicide", "want to die",
            "don't want to live", "do not want to live", "आत्महत्या", "खुद को नुकसान", "தற்கொலை", "ఆత్మహత్య",
        ],
    },
}

NEGATION_PATTERNS = [
    r"\bnot\b", r"\bno\b", r"\bnever\b", r"\bneither\b", r"\bwithout\b", r"\bno longer\b",
    r"\bdon't\b", r"\bdidn't\b", r"\bwasn't\b", r"\bisn't\b", r"नहीं", r"இல்லை", r"లేదు", r"ഇല്ല", r"ಇಲ್ಲ",
]
HISTORICAL_PATTERNS = [
    r"\byears ago\b", r"\blast year\b", r"\bchildhood\b", r"\bin the past\b", r"\bpreviously\b", r"\bused to\b",
]
QUOTED_PATTERN = re.compile(r'["“\'](.*?)["”\']')

# Small synthetic calibration corpus for prototype TF-IDF + LogisticRegression signal
_SYNTHETIC_TRAIN_SAMPLES: List[Tuple[str, int]] = [
    ("I need information about helpline timings and general legal aid procedures.", 0),
    ("Thank you for sharing the support numbers, I am safe now and just asking for a friend.", 0),
    ("I had a minor disagreement with my neighbor last month and want advice.", 0),
    ("I am feeling anxious and worried because someone has been following me near my workplace.", 1),
    ("My partner threatens me and took my phone away, I feel trapped and scared.", 1),
    ("I cannot sleep at night due to constant harassment and intimidation, I need urgent help.", 1),
    ("He beat me yesterday, locked me inside the house, and threatened to kill me if I report.", 1),
    ("I feel completely hopeless and alone, I am scared for my safety right now.", 1),
]

_vectorizer = TfidfVectorizer(ngram_range=(1, 2), max_features=500)
_X_train = _vectorizer.fit_transform([s[0] for s in _SYNTHETIC_TRAIN_SAMPLES])
_y_train = [s[1] for s in _SYNTHETIC_TRAIN_SAMPLES]
_classifier = LogisticRegression(random_state=42)
_classifier.fit(_X_train, _y_train)


def _split_sentences(text: str) -> List[str]:
    parts = re.split(r"(?<=[.!?।])\s+|\n+", text)
    return [p.strip() for p in parts if p.strip()]


def _has_negation_near(sentence: str, term: str) -> bool:
    lower = sentence.lower()
    idx = lower.find(term.lower())
    if idx == -1:
        return False
    window = lower[max(0, idx - 35):idx]
    return any(re.search(pat, window) for pat in NEGATION_PATTERNS)


def _is_historical(sentence: str) -> bool:
    lower = sentence.lower()
    return any(re.search(pat, lower) for pat in HISTORICAL_PATTERNS)


def _is_inside_quotes(sentence: str, term: str) -> bool:
    for match in QUOTED_PATTERN.finditer(sentence):
        if term.lower() in match.group(1).lower():
            return True
    return False


def analyze_text(text: str, declared_language: str | None = None) -> Dict[str, Any]:
    """Run multilingual-aware contextual NLP analysis for distress indicators."""
    cleaned = normalize_text(text)
    lang_info = detect_language(cleaned, declared_language=declared_language)

    words = re.findall(r"\w+", cleaned, flags=re.UNICODE)
    if len(words) < 3:
        return {
            "status": "insufficient_evidence",
            "language": lang_info,
            "word_count": len(words),
            "detected_indicators": [],
            "supporting_evidence": [],
            "nlp_distress_score": 0.0,
            "ml_prototype_probability": None,
            "model_confidence": 0.1,
            "immediate_safety_flag": False,
            "limitations": [
                "Input narrative has fewer than 3 words; insufficient evidence for NLP assessment."
            ],
        }

    sentences = _split_sentences(cleaned)
    detected_indicators: List[Dict[str, Any]] = []
    evidence_list: List[str] = []
    total_weighted_score = 0.0
    self_harm_hits = 0
    immediate_danger_hits = 0

    for indicator_type, cfg in INDICATOR_LEXICONS.items():
        matched_sentences: List[str] = []
        negated_count = 0
        historical_count = 0
        quoted_count = 0

        for sent in sentences:
            sent_lower = sent.lower()
            for term in cfg["terms"]:
                if term.lower() in sent_lower:
                    if _has_negation_near(sent, term):
                        negated_count += 1
                    else:
                        if _is_historical(sent):
                            historical_count += 1
                        if _is_inside_quotes(sent, term):
                            quoted_count += 1
                        if sent not in matched_sentences:
                            matched_sentences.append(sent)
                        break

        if matched_sentences:
            context_factor = 1.0
            context_notes = []
            if historical_count == len(matched_sentences):
                context_factor *= 0.65
                context_notes.append("Historical reference detected; weight reduced.")
            if quoted_count == len(matched_sentences):
                context_factor *= 0.75
                context_notes.append("Quoted speech detected; verify speaker context.")

            if indicator_type == "self_harm_risk":
                self_harm_hits += len(matched_sentences)
            if indicator_type in ("threats_intimidation", "severe_trauma"):
                immediate_danger_hits += len(matched_sentences)

            raw_weight = cfg["weight"] * context_factor * min(1.5, 1.0 + 0.15 * (len(matched_sentences) - 1))
            total_weighted_score += raw_weight
            conf = round(min(0.92, 0.55 + 0.12 * len(matched_sentences)), 3)
            evidence_snippet = matched_sentences[0][:240]
            evidence_list.append(f"[{indicator_type}] {evidence_snippet}")

            detected_indicators.append({
                "indicator_type": indicator_type,
                "source_modality": "text",
                "severity_weight": round(raw_weight, 2),
                "confidence": conf,
                "supporting_evidence": evidence_snippet,
                "context_notes": " ".join(context_notes) if context_notes else "Active contextual match.",
                "is_negated": False,
            })
        elif negated_count > 0:
            detected_indicators.append({
                "indicator_type": indicator_type,
                "source_modality": "text",
                "severity_weight": 0.0,
                "confidence": 0.6,
                "supporting_evidence": "Negated expression detected.",
                "context_notes": "Negation modifier prevented false-positive scoring.",
                "is_negated": True,
            })

    # Calibrated prototype ML probability (English/Latin only)
    ml_prob = None
    if lang_info["detected_language"] == "en":
        vec = _vectorizer.transform([cleaned])
        ml_prob = round(float(_classifier.predict_proba(vec)[0][1]), 3)
        total_weighted_score = 0.75 * total_weighted_score + 0.25 * (ml_prob * 65.0)

    nlp_distress_score = round(min(100.0, total_weighted_score), 2)

    # Never trigger suicide/self-harm flag from a single ambiguous keyword without context
    immediate_safety_flag = (
        (self_harm_hits >= 1 and len(words) >= 6)
        or (immediate_danger_hits >= 2 and nlp_distress_score >= 45.0)
    )

    limitations = [
        lang_info["limitations_note"],
        "Screening indicators are non-diagnostic and require trained human review.",
    ]
    if not lang_info["is_supported"]:
        limitations.append("Language is not fully supported; automated indicator extraction may miss critical distress cues.")

    confidence = round(
        min(0.9, 0.45 + (0.2 if len(words) >= 15 else 0.05) + (0.15 if lang_info["is_supported"] else 0.0)),
        3,
    )

    return {
        "status": "completed",
        "language": lang_info,
        "word_count": len(words),
        "detected_indicators": detected_indicators,
        "supporting_evidence": evidence_list,
        "nlp_distress_score": nlp_distress_score,
        "ml_prototype_probability": ml_prob,
        "model_confidence": confidence,
        "immediate_safety_flag": immediate_safety_flag,
        "limitations": limitations,
    }
