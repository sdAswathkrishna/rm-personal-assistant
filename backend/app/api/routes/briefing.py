from fastapi import APIRouter, Depends
from app.api.deps import get_current_user
from app.models.user import User
from app.config import settings
from app.data.mock_data import MOCK_BRIEFING_STATS, MOCK_TASKS

router = APIRouter()


@router.get("/stats")
async def get_briefing_stats(user: User = Depends(get_current_user)):
    if settings.use_mock_data:
        return MOCK_BRIEFING_STATS
    # Real implementation: query DB
    raise NotImplementedError


@router.get("/top-priorities")
async def get_top_priorities(user: User = Depends(get_current_user)):
    if settings.use_mock_data:
        return MOCK_TASKS[:4]
    raise NotImplementedError
