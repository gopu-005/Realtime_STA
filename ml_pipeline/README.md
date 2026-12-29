# ML Pipeline — Model Training & Evaluation

This directory contains the independent model development pipeline:
- `datasets/` — Place consented, de-identified datasets here (never commit PII).
- `preprocessing/` — Text normalization and audio validation utilities.
- `feature_extraction/` — TF-IDF and acoustic feature extraction scripts.
- `training/train_and_evaluate.py` — Trains and evaluates the prototype classifier, logging Precision, Recall, F1, Confusion Matrix, ROC-AUC, and False-Negative analysis.
- `model_registry/` — Stores versioned evaluation reports and model metadata.

> **Important**: Prototype models evaluated on synthetic data must **never** be claimed as clinically accurate.
