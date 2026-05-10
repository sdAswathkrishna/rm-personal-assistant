import copy
from fastapi import APIRouter, Depends, HTTPException
from app.api.deps import get_current_user
from app.models.user import User
from app.config import settings
from app.data.mock_data import MOCK_EMAILS, MOCK_DRAFTS

router = APIRouter()

# In-memory state for mock mode (mutations during a session)
_mock_emails = None
_mock_drafts = None


def get_mock_emails():
    global _mock_emails
    if _mock_emails is None:
        _mock_emails = copy.deepcopy(MOCK_EMAILS)
    return _mock_emails


def get_mock_drafts():
    global _mock_drafts
    if _mock_drafts is None:
        _mock_drafts = copy.deepcopy(MOCK_DRAFTS)
    return _mock_drafts


@router.get("")
async def list_emails(
    status: str = None,
    page: int = 1,
    limit: int = 20,
    user: User = Depends(get_current_user),
):
    if settings.use_mock_data:
        emails = get_mock_emails()
        if status:
            emails = [e for e in emails if e["status"] == status]
        total = len(emails)
        start = (page - 1) * limit
        return {"emails": emails[start : start + limit], "total": total, "page": page}
    raise NotImplementedError


@router.get("/{email_id}")
async def get_email(email_id: str, user: User = Depends(get_current_user)):
    if settings.use_mock_data:
        emails = get_mock_emails()
        email = next((e for e in emails if e["id"] == email_id), None)
        if not email:
            raise HTTPException(status_code=404, detail="Email not found")
        draft = None
        if email.get("draft_id"):
            draft = get_mock_drafts().get(email["draft_id"])
        return {"email": email, "draft": draft}
    raise NotImplementedError


@router.post("/{email_id}/send-draft")
async def send_draft(email_id: str, user: User = Depends(get_current_user)):
    if settings.use_mock_data:
        emails = get_mock_emails()
        email = next((e for e in emails if e["id"] == email_id), None)
        if not email:
            raise HTTPException(status_code=404, detail="Email not found")
        if email.get("draft_id"):
            draft = get_mock_drafts().get(email["draft_id"])
            if draft:
                draft["status"] = "sent"
        email["status"] = "auto_replied"
        return {"success": True, "message": "Draft sent successfully"}
    raise NotImplementedError


@router.post("/{email_id}/discard-draft")
async def discard_draft(email_id: str, user: User = Depends(get_current_user)):
    if settings.use_mock_data:
        emails = get_mock_emails()
        email = next((e for e in emails if e["id"] == email_id), None)
        if not email:
            raise HTTPException(status_code=404, detail="Email not found")
        if email.get("draft_id"):
            draft = get_mock_drafts().get(email["draft_id"])
            if draft:
                draft["status"] = "discarded"
        email["status"] = "escalated"
        return {"success": True, "message": "Draft discarded"}
    raise NotImplementedError


@router.patch("/{email_id}/status")
async def update_email_status(
    email_id: str, body: dict, user: User = Depends(get_current_user)
):
    if settings.use_mock_data:
        emails = get_mock_emails()
        email = next((e for e in emails if e["id"] == email_id), None)
        if not email:
            raise HTTPException(status_code=404, detail="Email not found")
        email["status"] = body.get("status", email["status"])
        return {"success": True, "email": email}
    raise NotImplementedError
