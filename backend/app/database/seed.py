from sqlalchemy.orm import Session
from app.models.models import (
    ModelVersion,
    Permission,
    RiskCategory,
    Role,
    SystemSetting,
    User,
)
from app.security.auth import hash_password


DEFAULT_PERMISSIONS = [
    ("users:manage", "Create, update, and deactivate staff accounts"),
    ("audit:read", "View immutable system audit logs"),
    ("settings:manage", "Configure SVI thresholds and retention policies"),
    ("screening:create", "Create complainants and screening sessions"),
    ("screening:read", "View screening results and narratives"),
    ("cases:manage", "Assign cases and update case statuses"),
    ("reviews:submit", "Submit professional reviews and override AI suggestions"),
    ("analytics:read", "View dashboard analytics and export reports"),
]

ROLE_PERMISSION_MAP = {
    "admin": [p[0] for p in DEFAULT_PERMISSIONS],
    "officer": ["screening:create", "screening:read", "cases:manage", "analytics:read"],
    "counsellor": ["screening:read", "cases:manage", "reviews:submit", "analytics:read"],
    "complainant": ["screening:create"],
}

DEFAULT_RISK_CATEGORIES = [
    ("Low", 0, 24, "Low distress indicators detected; routine follow-up and resource sharing.", "routine"),
    ("Moderate", 25, 49, "Moderate distress indicators; human review and counselling/legal info recommended.", "standard"),
    ("High", 50, 74, "High distress indicators; prioritized professional review required.", "high"),
    ("Critical", 75, 100, "Critical distress or safety indicators; urgent human intervention required.", "urgent"),
]

DEFAULT_SETTINGS = [
    ("svi_low_max", "24", "Upper bound (inclusive) for Low risk band (prototype threshold)"),
    ("svi_moderate_max", "49", "Upper bound (inclusive) for Moderate risk band (prototype threshold)"),
    ("svi_high_max", "74", "Upper bound (inclusive) for High risk band (prototype threshold)"),
    ("audio_retention_days", "30", "Days before uploaded audio files are scheduled for deletion"),
    ("require_explicit_consent", "true", "Enforce explicit informed consent before any AI analysis"),
]


def seed_database(db: Session) -> None:
    perm_objs = {}
    for key, desc in DEFAULT_PERMISSIONS:
        perm = db.query(Permission).filter(Permission.key == key).first()
        if not perm:
            perm = Permission(key=key, description=desc)
            db.add(perm)
            db.flush()
        perm_objs[key] = perm

    role_objs = {}
    for role_name, perm_keys in ROLE_PERMISSION_MAP.items():
        role = db.query(Role).filter(Role.name == role_name).first()
        if not role:
            role = Role(name=role_name, description=f"{role_name.title()} role")
            db.add(role)
            db.flush()
        role.permissions = [perm_objs[k] for k in perm_keys]
        role_objs[role_name] = role

    for name, min_s, max_s, desc, prio in DEFAULT_RISK_CATEGORIES:
        rc = db.query(RiskCategory).filter(RiskCategory.name == name).first()
        if not rc:
            db.add(RiskCategory(name=name, min_score=min_s, max_score=max_s, description=desc, review_priority=prio))

    for key, val, desc in DEFAULT_SETTINGS:
        setting = db.query(SystemSetting).filter(SystemSetting.key == key).first()
        if not setting:
            db.add(SystemSetting(key=key, value=val, description=desc))

    mv = db.query(ModelVersion).filter(ModelVersion.model_name == "svi_weighted_prototype", ModelVersion.version == "1.0.0").first()
    if not mv:
        db.add(ModelVersion(
            model_name="svi_weighted_prototype",
            version="1.0.0",
            module_type="svi_fusion",
            status="prototype",
            description="Explainable weighted SVI prototype combining multilingual text NLP, acoustic cues, and safety flags. Not clinically validated.",
            metrics_json={"note": "Prototype requires expert validation on consented clinical/helpline data."},
        ))

    demo_users = [
        ("admin", "admin@nhaa-prototype.local", "System Administrator", "Admin@14566!", "admin"),
        ("officer1", "officer@nhaa-prototype.local", "Helpline Officer Demo", "Officer@14566!", "officer"),
        ("counsellor1", "counsellor@nhaa-prototype.local", "Senior Counsellor Demo", "Counsellor@14566!", "counsellor"),
    ]
    for username, email, full_name, pwd, role_name in demo_users:
        existing = db.query(User).filter(User.username == username).first()
        if not existing:
            db.add(User(
                username=username,
                email=email,
                full_name=full_name,
                hashed_password=hash_password(pwd),
                role_id=role_objs[role_name].id,
                is_active=True,
            ))

    db.commit()
