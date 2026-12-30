import os
from functools import lru_cache
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "NHAA 14566 - Real-Time Stress & Trauma Assessment Module"
    APP_ENV: str = "development"
    DEBUG: bool = True

    SECRET_KEY: str = "dev-only-secret-key-change-in-production-32chars-min"
    FIELD_ENCRYPTION_KEY: str = ""

    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'backend' / 'nhaa_sta.db').as_posix()}"

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    UPLOAD_DIR: str = str(BASE_DIR / "storage" / "uploads")
    MAX_AUDIO_SIZE_MB: int = 25
    AUDIO_RETENTION_DAYS: int = 30

    ENABLE_TRANSFORMER_MODELS: bool = False
    WHISPER_MODEL_SIZE: str = "base"

    SVI_LOW_MAX: int = 24
    SVI_MODERATE_MAX: int = 49
    SVI_HIGH_MAX: int = 74

    FIREBASE_ENABLED: bool = False
    FIREBASE_CREDENTIALS_PATH: str = ""
    FIREBASE_STORAGE_BUCKET: str = ""

    @property
    def firebase_credentials_abs_path(self) -> str:
        if not self.FIREBASE_CREDENTIALS_PATH:
            return ""
        p = Path(self.FIREBASE_CREDENTIALS_PATH)
        if not p.is_absolute():
            p = BASE_DIR / p
        return str(p)

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def max_audio_size_bytes(self) -> int:
        return self.MAX_AUDIO_SIZE_MB * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    return settings
