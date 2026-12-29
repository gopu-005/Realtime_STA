from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.models.models import Role, User
from app.schemas.schemas import LoginRequest, TokenResponse, UserCreate, UserOut
from app.security.auth import create_access_token, hash_password, verify_password
from app.security.deps import get_client_ip, get_current_user, require_roles
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _user_to_out(user: User) -> UserOut:
    role_name = user.role.name if user.role else "unknown"
    perms = [p.key for p in user.role.permissions] if user.role else []
    return UserOut(
        id=user.id,
        username=user.username,
        email=user.email,
        full_name=user.full_name,
        role=role_name,
        permissions=perms,
        is_active=user.is_active,
        created_at=user.created_at,
    )


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register_staff(
    payload: UserCreate,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("admin")),
):
    if db.query(User).filter((User.username == payload.username) | (User.email == payload.email)).first():
        raise HTTPException(status_code=400, detail="Username or email already exists.")

    role = db.query(Role).filter(Role.name == payload.role_name).first()
    if not role:
        raise HTTPException(status_code=400, detail=f"Invalid role '{payload.role_name}'.")

    user = User(
        username=payload.username,
        email=payload.email,
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
        role_id=role.id,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    log_audit_event(
        db,
        action="user_registered",
        resource_type="user",
        resource_id=str(user.id),
        user_id=current_user.id,
        details={"username": user.username, "role": role.name},
        ip_address=get_client_ip(request),
    )
    return _user_to_out(user)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        log_audit_event(
            db,
            action="login_failed",
            resource_type="auth",
            details={"username": payload.username},
            ip_address=get_client_ip(request),
        )
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password.")

    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is deactivated.")

    user.last_login_at = datetime.now(timezone.utc)
    db.commit()

    token = create_access_token({"sub": user.username, "role": user.role.name if user.role else ""})
    log_audit_event(
        db,
        action="login_success",
        resource_type="auth",
        resource_id=str(user.id),
        user_id=user.id,
        ip_address=get_client_ip(request),
    )
    return TokenResponse(access_token=token, user=_user_to_out(user))


@router.post("/logout")
def logout(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    log_audit_event(
        db,
        action="logout",
        resource_type="auth",
        resource_id=str(current_user.id),
        user_id=current_user.id,
        ip_address=get_client_ip(request),
    )
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return _user_to_out(current_user)
