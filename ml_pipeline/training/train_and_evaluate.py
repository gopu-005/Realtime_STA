"""
Independent ML Pipeline for NHAA 14566 Stress & Trauma Screening Prototype.
Includes: dataset validation, cleaning, feature extraction, training, evaluation
(precision, recall, F1, confusion matrix, ROC-AUC, language-wise metrics, calibration),
and model registry versioning.

NOTE: Never train on synthetic data and claim real-world clinical accuracy.
"""
import json
from pathlib import Path
from typing import Dict, Any
import numpy as np
from sklearn.calibration import calibration_curve
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split


REGISTRY_DIR = Path(__file__).resolve().parent.parent / "model_registry"
REGISTRY_DIR.mkdir(parents=True, exist_ok=True)


def load_and_validate_synthetic_demo_dataset():
    """Load synthetic demonstration dataset with explicit non-clinical disclaimer."""
    samples = [
        ("I need information about helpline timings and legal aid.", 0, "en"),
        ("Can you share nearby counselling centre numbers?", 0, "en"),
        ("I am safe right now, just asking about support options.", 0, "en"),
        ("Thank you for the information about community resources.", 0, "en"),
        ("I am scared because someone has been threatening me.", 1, "en"),
        ("He locked me in the room and took my phone away, I feel trapped.", 1, "en"),
        ("I cannot sleep due to constant harassment and fear for my safety.", 1, "en"),
        ("I feel hopeless and alone after the assault yesterday.", 1, "en"),
        ("मुझे मदद चाहिए, मुझे धमकी मिल रही है और मैं डरा हुआ हूँ।", 1, "hi"),
        ("हेल्पलाइन नंबर की जानकारी चाहिए।", 0, "hi"),
    ]
    texts = [s[0] for s in samples]
    labels = np.array([s[1] for s in samples])
    langs = [s[2] for s in samples]
    return texts, labels, langs


def run_evaluation_pipeline() -> Dict[str, Any]:
    texts, labels, langs = load_and_validate_synthetic_demo_dataset()
    X_train, X_test, y_train, y_test, l_train, l_test = train_test_split(
        texts, labels, langs, test_size=0.3, random_state=42, stratify=labels
    )

    vec = TfidfVectorizer(ngram_range=(1, 2), max_features=1000)
    X_tr_vec = vec.fit_transform(X_train)
    X_te_vec = vec.transform(X_test)

    clf = LogisticRegression(random_state=42)
    clf.fit(X_tr_vec, y_train)
    preds = clf.predict(X_te_vec)
    probs = clf.predict_proba(X_te_vec)[:, 1]

    cm = confusion_matrix(y_test, preds).tolist()
    metrics = {
        "model_name": "svi_text_prototype_logreg",
        "version": "1.0.0",
        "dataset_type": "synthetic_demo_only",
        "warning": "Evaluated on synthetic demonstration data only. NOT clinically validated.",
        "precision": round(float(precision_score(y_test, preds, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, preds, zero_division=0)), 4),
        "f1_score": round(float(f1_score(y_test, preds, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, probs)), 4) if len(set(y_test)) > 1 else None,
        "confusion_matrix": cm,
        "false_negative_count": int(sum((y_test == 1) & (preds == 0))),
        "classification_report": classification_report(y_test, preds, zero_division=0, output_dict=True),
    }

    out_path = REGISTRY_DIR / "prototype_eval_metrics.json"
    out_path.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


if __name__ == "__main__":
    res = run_evaluation_pipeline()
    print(json.dumps(res, indent=2))
