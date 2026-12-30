"""Firebase Admin SDK integration for Cloud Firestore sync and Firebase Storage uploads."""

import logging
import os
from datetime import datetime, timezone
from typing import Any, Dict, Optional

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_firebase_app = None
_init_error: Optional[str] = None


def _ensure_initialized():
    """Lazily initialize the Firebase Admin app if enabled and credentials exist."""
    global _firebase_app, _init_error
    if _firebase_app is not None:
        return _firebase_app

    settings = get_settings()
    if not settings.FIREBASE_ENABLED:
        return None

    cred_path = settings.firebase_credentials_abs_path
    if not cred_path or not os.path.exists(cred_path):
        _init_error = "Firebase credentials file not found."
        logger.warning("Firebase enabled but credentials file not found at %s", cred_path)
        return None

    try:
        import firebase_admin
        from firebase_admin import credentials

        if firebase_admin._apps:
            _firebase_app = firebase_admin.get_app()
            return _firebase_app

        cred = credentials.Certificate(cred_path)
        options: Dict[str, Any] = {}
        if settings.FIREBASE_STORAGE_BUCKET:
            options["storageBucket"] = settings.FIREBASE_STORAGE_BUCKET
        _firebase_app = firebase_admin.initialize_app(cred, options=options)
        _init_error = None
        return _firebase_app
    except Exception as exc:
        _init_error = str(exc)
        logger.warning("Failed to initialize Firebase Admin SDK: %s", exc)
        return None


def get_firestore_client():
    """Return a Firestore client if Firebase is initialized, else None."""
    app = _ensure_initialized()
    if app is None:
        return None
    try:
        from firebase_admin import firestore

        return firestore.client(app=app)
    except Exception as exc:
        logger.warning("Failed to get Firestore client: %s", exc)
        return None


def get_storage_bucket():
    """Return the configured Firebase Storage bucket if available, else None."""
    app = _ensure_initialized()
    if app is None:
        return None
    settings = get_settings()
    if not settings.FIREBASE_STORAGE_BUCKET:
        return None
    try:
        from firebase_admin import storage

        return storage.bucket(settings.FIREBASE_STORAGE_BUCKET, app=app)
    except Exception as exc:
        logger.warning("Failed to get Firebase Storage bucket: %s", exc)
        return None


def sync_document(collection: str, doc_id: str, data: Dict[str, Any]) -> bool:
    """Upsert a document into Cloud Firestore (non-fatal on failure)."""
    client = get_firestore_client()
    if client is None:
        return False
    try:
        payload = {
            **data,
            "synced_at": datetime.now(timezone.utc).isoformat(),
        }
        client.collection(collection).document(str(doc_id)).set(payload, merge=True)
        return True
    except Exception as exc:
        logger.warning("Firestore sync failed for %s/%s: %s", collection, doc_id, exc)
        return False


def upload_audio_to_storage(
    local_path: str,
    destination_blob: str,
    content_type: str = "audio/wav",
) -> Optional[str]:
    """Upload a local audio file to Firebase Storage and return its gs:// URI."""
    bucket = get_storage_bucket()
    if bucket is None or not os.path.exists(local_path):
        return None
    try:
        blob = bucket.blob(destination_blob)
        blob.upload_from_filename(local_path, content_type=content_type)
        return f"gs://{bucket.name}/{destination_blob}"
    except Exception as exc:
        logger.warning("Firebase Storage upload failed for %s: %s", destination_blob, exc)
        return None


def get_firebase_status() -> Dict[str, Any]:
    """Return Firebase configuration and initialization status for health checks."""
    settings = get_settings()
    app = _ensure_initialized() if settings.FIREBASE_ENABLED else None
    return {
        "enabled": settings.FIREBASE_ENABLED,
        "initialized": app is not None,
        "project_id": app.project_id if app is not None else None,
        "storage_bucket": settings.FIREBASE_STORAGE_BUCKET or None,
        "error": _init_error,
    }
