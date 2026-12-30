from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.api import ai_routes, analytics_admin, auth, cases_reviews, complainants_consent, screening
from app.core.config import get_settings
from app.database.seed import seed_database
from app.database.session import Base, SessionLocal, engine
from app.services.firebase_service import get_firebase_status
import app.models  # noqa: F401

settings = get_settings()
limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "AI-Enabled Real-Time Stress and Trauma Assessment Module (NHAA 14566 Prototype). "
        "Screening & triage support system with mandatory human-in-the-loop review. Not a medical diagnosis tool."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(complainants_consent.router)
app.include_router(screening.router)
app.include_router(ai_routes.router)
app.include_router(cases_reviews.router)
app.include_router(analytics_admin.router)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "environment": settings.APP_ENV,
        "firebase": get_firebase_status(),
        "disclaimer": "Prototype screening & triage support system. Not clinically validated.",
    }
