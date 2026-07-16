import base64
import json
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas

router = APIRouter(prefix="/auth", tags=["Authentication"])

def decode_clerk_jwt_payload(token: str) -> dict:
    """Decodes a JWT payload insecurely using standard base64 libraries."""
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return {}
        payload_part = parts[1]
        # Add base64 padding
        payload_part += "=" * ((4 - len(payload_part) % 4) % 4)
        decoded_bytes = base64.urlsafe_b64decode(payload_part)
        return json.loads(decoded_bytes.decode("utf-8"))
    except Exception:
        return {}

def get_current_user(request: Request, db: Session = Depends(get_db)) -> models.User:
    """
    FastAPI Dependency to retrieve the logged-in user.
    Supports Clerk Bearer tokens, falling back to a demo_user if unauthenticated
    for seamless out-of-the-box local testing.
    """
    auth_header = request.headers.get("Authorization")
    user_id = None
    email = None
    name = None
    
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        payload = decode_clerk_jwt_payload(token)
        if payload:
            # Clerk token sub is the user ID
            user_id = payload.get("sub")
            email = payload.get("email") or payload.get("primary_email_address")
            
            # Extract names
            first_name = payload.get("first_name") or ""
            last_name = payload.get("last_name") or ""
            name = f"{first_name} {last_name}".strip() or email.split("@")[0]
            
    # Fallback to local demo user if no token is provided
    if not user_id:
        user_id = "demo_user"
        email = "demo@cinematch.ai"
        name = "Demo CineMatch Explorer"

    # Ensure user exists in database (auto-sync/upsert)
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        user = models.User(id=user_id, email=email, name=name)
        db.add(user)
        try:
            db.commit()
            db.refresh(user)
        except Exception:
            db.rollback()
            # If user creation conflicts, fetch existing
            user = db.query(models.User).filter(models.User.id == user_id).first()

    return user

@router.post("/sync", response_model=schemas.UserResponse)
def sync_user(user_data: schemas.UserCreate, db: Session = Depends(get_db)):
    """
    Explicit endpoint triggered by frontend to sync/register Clerk users
    to the backend database.
    """
    user = db.query(models.User).filter(models.User.id == user_data.id).first()
    if not user:
        user = models.User(
            id=user_data.id,
            email=user_data.email,
            name=user_data.name
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        # Update name if changed
        if user_data.name and user.name != user_data.name:
            user.name = user_data.name
            db.commit()
            db.refresh(user)
            
    return user
