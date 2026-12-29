import csv
import io
from collections import Counter, defaultdict
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from sqlalchemy import desc
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import (
    AuditLog,
    LanguageAnalysis,
    ProfessionalReview,
    Role,
    ScreeningSession,
    SVIAssessment,
    SystemSetting,
    User,
)
from app.schemas.schemas import SettingUpdate, UserUpdate
from app.security.deps import get_client_ip, require_roles
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/api", tags=["Analytics, Reports & Admin"])


@router.get("/dashboard/statistics")
def dashboard_statistics(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    sessions = db.query(ScreeningSession).order_by(desc(ScreeningSession.created_at)).all()
    total_sessions = len(sessions)
    pending_reviews = sum(1 for s in sessions if s.status in ("awaiting_review", "insufficient_evidence"))
    completed_reviews = sum(1 for s in sessions if s.status in ("reviewed", "closed"))

    risk_counts = Counter({"Low": 0, "Moderate": 0, "High": 0, "Critical": 0, "Insufficient Evidence": 0})
    processing_times = []
    for s in sessions:
        if s.svi_assessments:
            latest = s.svi_assessments[-1]
            risk_counts[latest.risk_category] += 1
            if latest.processing_time_ms is not None:
                processing_times.append(latest.processing_time_ms)

    avg_ms = round(sum(processing_times) / len(processing_times), 1) if processing_times else 0.0

    recent_cases = []
    for s in sessions[:10]:
        svi = s.svi_assessments[-1] if s.svi_assessments else None
        recent_cases.append({
            "id": s.id,
            "session_code": s.session_code,
            "status": s.status,
            "priority_level": s.priority_level,
            "preferred_language": s.preferred_language,
            "svi_score": svi.svi_score if svi else None,
            "risk_category": svi.risk_category if svi else "Pending",
            "immediate_safety_flag": svi.immediate_safety_flag if svi else False,
            "created_at": s.created_at,
        })

    return {
        "total_sessions": total_sessions,
        "pending_reviews": pending_reviews,
        "completed_reviews": completed_reviews,
        "low_risk": risk_counts["Low"],
        "moderate_risk": risk_counts["Moderate"],
        "high_risk": risk_counts["High"],
        "critical_risk": risk_counts["Critical"],
        "insufficient_evidence": risk_counts["Insufficient Evidence"],
        "avg_processing_time_ms": avg_ms,
        "recent_cases": recent_cases,
    }


@router.get("/dashboard/risk-distribution")
def risk_distribution_and_trends(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    sessions = db.query(ScreeningSession).order_by(ScreeningSession.created_at).all()
    risk_counts = Counter({"Low": 0, "Moderate": 0, "High": 0, "Critical": 0})
    lang_counts = Counter()
    daily_counts = defaultdict(int)
    review_decisions = Counter()

    for s in sessions:
        day_key = s.created_at.strftime("%Y-%m-%d") if s.created_at else "unknown"
        daily_counts[day_key] += 1
        if s.svi_assessments:
            cat = s.svi_assessments[-1].risk_category
            if cat in risk_counts:
                risk_counts[cat] += 1
        if s.language_analyses:
            lang_counts[s.language_analyses[-1].language_name] += 1
        else:
            lang_counts[s.preferred_language] += 1
        if s.reviews:
            review_decisions[s.reviews[-1].human_decision] += 1

    return {
        "risk_distribution": [{"name": k, "count": v} for k, v in risk_counts.items()],
        "language_distribution": [{"language": k, "count": v} for k, v in lang_counts.items()],
        "screening_trends": [{"date": k, "count": v} for k, v in sorted(daily_counts.items())],
        "human_review_outcomes": [{"decision": k, "count": v} for k, v in review_decisions.items()],
    }


@router.get("/reports")
def export_reports(
    format: str = Query(default="json", pattern="^(json|csv|pdf)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    """Export de-identified screening summary reports in JSON, CSV, or PDF."""
    sessions = db.query(ScreeningSession).order_by(desc(ScreeningSession.created_at)).all()
    rows = []
    for s in sessions:
        svi = s.svi_assessments[-1] if s.svi_assessments else None
        rv = s.reviews[-1] if s.reviews else None
        rows.append({
            "session_code": s.session_code,
            "date": s.created_at.strftime("%Y-%m-%d %H:%M") if s.created_at else "",
            "language": s.preferred_language,
            "status": s.status,
            "svi_score": svi.svi_score if svi and svi.svi_score is not None else "N/A",
            "ai_risk_category": svi.risk_category if svi else "Pending",
            "safety_flag": "Yes" if (svi and svi.immediate_safety_flag) else "No",
            "human_decision": rv.human_decision if rv else "Pending",
            "final_risk_category": rv.final_risk_category if rv else "Pending",
        })

    if format == "json":
        return {"count": len(rows), "anonymized": True, "records": rows}

    if format == "csv":
        output = io.StringIO()
        fieldnames = [
            "session_code", "date", "language", "status", "svi_score",
            "ai_risk_category", "safety_flag", "human_decision", "final_risk_category",
        ]
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
        output.seek(0)
        return StreamingResponse(
            iter([output.getvalue()]),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=nhaa_14566_anonymized_report.csv"},
        )

    # PDF via ReportLab
    buf = io.BytesIO()
    p = canvas.Canvas(buf, pagesize=letter)
    p.setFont("Helvetica-Bold", 14)
    p.drawString(40, 750, "NHAA 14566 - Real-Time Stress & Trauma Screening Report (De-Identified)")
    p.setFont("Helvetica", 9)
    p.drawString(40, 734, "Note: Screening & triage aid only. Not a clinical diagnosis. Prototype thresholds apply.")
    y = 705
    p.setFont("Helvetica-Bold", 8)
    p.drawString(40, y, "Session Code       Date              Lang   Status            SVI    AI Risk     Human Decision")
    y -= 14
    p.setFont("Helvetica", 8)
    for r in rows[:40]:
        line = f"{r['session_code']:<18} {r['date']:<16} {r['language']:<6} {r['status']:<17} {str(r['svi_score']):<6} {r['ai_risk_category']:<11} {r['human_decision']}"
        p.drawString(40, y, line[:105])
        y -= 13
        if y < 50:
            p.showPage()
            y = 750
    p.save()
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=nhaa_14566_anonymized_report.pdf"},
    )


@router.get("/audit-logs")
def get_audit_logs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=30, ge=1, le=100),
    action: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    query = db.query(AuditLog).order_by(desc(AuditLog.created_at))
    if action:
        query = query.filter(AuditLog.action.ilike(f"%{action}%"))
    total = query.count()
    logs = query.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": [
            {
                "id": l.id,
                "user": l.user.username if l.user else "system/public",
                "action": l.action,
                "resource_type": l.resource_type,
                "resource_id": l.resource_id,
                "details": l.details,
                "ip_address": l.ip_address,
                "created_at": l.created_at,
            }
            for l in logs
        ],
    }


@router.get("/users")
def list_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    users = db.query(User).order_by(User.id).all()
    return [
        {
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role.name if u.role else "unknown",
            "is_active": u.is_active,
            "last_login_at": u.last_login_at,
            "created_at": u.created_at,
        }
        for u in users
    ]


@router.put("/users/{user_id}")
def update_user(
    user_id: int,
    payload: UserUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if payload.full_name is not None:
        user.full_name = payload.full_name
    if payload.is_active is not None:
        user.is_active = payload.is_active
    if payload.role_name is not None:
        role = db.query(Role).filter(Role.name == payload.role_name).first()
        if not role:
            raise HTTPException(status_code=400, detail="Invalid role.")
        user.role_id = role.id
    db.commit()

    log_audit_event(
        db,
        action="user_updated",
        resource_type="user",
        resource_id=str(user.id),
        user_id=current_user.id,
        ip_address=get_client_ip(request),
    )
    return {"id": user.id, "message": "User updated."}


@router.get("/settings")
def get_settings_list(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin", "officer", "counsellor")),
):
    rows = db.query(SystemSetting).order_by(SystemSetting.key).all()
    return [{"key": r.key, "value": r.value, "description": r.description, "updated_at": r.updated_at} for r in rows]


@router.put("/settings/{key}")
def update_setting(
    key: str,
    payload: SettingUpdate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    row = db.query(SystemSetting).filter(SystemSetting.key == key).first()
    if not row:
        raise HTTPException(status_code=404, detail="Setting key not found.")
    old_val = row.value
    row.value = payload.value
    db.commit()
    log_audit_event(
        db,
        action="setting_updated",
        resource_type="system_setting",
        resource_id=key,
        user_id=current_user.id,
        details={"old_value": old_val, "new_value": payload.value},
        ip_address=get_client_ip(request),
    )
    return {"key": row.key, "value": row.value}
