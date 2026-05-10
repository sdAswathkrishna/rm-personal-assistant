from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from app.config import settings
from app.models.user import User, MOCK_USER

security = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> User:
    if settings.debug_bypass_auth:
        return MOCK_USER
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        from app.db.supabase import get_client
        client = get_client()
        user_response = client.auth.get_user(credentials.credentials)
        if not user_response.user:
            raise HTTPException(status_code=401, detail="Invalid token")
        return User(
            id=user_response.user.id,
            name=user_response.user.user_metadata.get("full_name", ""),
            email=user_response.user.email,
        )
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")
