from pydantic import BaseModel
from typing import Optional, Literal


class EmailMessage(BaseModel):
    id: str
    user_id: str
    external_id: Optional[str] = None
    sender: str
    sender_email: Optional[str] = None
    subject: str
    body: str
    received_at: str
    classification: Optional[str] = None
    urgency_score: Optional[float] = None
    complexity: Optional[Literal["simple", "moderate", "complex"]] = None
    status: Literal["inbox", "auto_replied", "draft_ready", "escalated", "archived"] = "inbox"
    draft_id: Optional[str] = None
    created_at: Optional[str] = None


class EmailDraft(BaseModel):
    id: str
    email_id: str
    draft_body: str
    model_used: Optional[str] = None
    status: Literal["pending", "sent", "discarded", "edited_sent"] = "pending"
    created_at: Optional[str] = None


class ClassificationResult(BaseModel):
    intent: str
    urgency_score: float
    complexity: Literal["simple", "moderate", "complex"]
    confidence: float


class SendEmailRequest(BaseModel):
    to: str
    subject: str
    body: str
    reply_to_id: Optional[str] = None
