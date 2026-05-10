from fastapi import APIRouter, Depends
from app.api.deps import get_current_user
from app.models.user import User

router = APIRouter()


@router.get("/me")
async def get_me(user: User = Depends(get_current_user)):
    return user
