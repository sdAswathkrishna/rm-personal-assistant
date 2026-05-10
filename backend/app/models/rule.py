from pydantic import BaseModel
from typing import Optional, Literal


class AutoRule(BaseModel):
    id: str
    user_id: str
    name: str
    description: Optional[str] = None
    conditions_json: dict = {}
    action: Literal["auto_reply", "escalate", "archive", "draft_only"]
    template_key: Optional[str] = None
    enabled: bool = True
    created_at: Optional[str] = None


class CreateRuleRequest(BaseModel):
    name: str
    description: Optional[str] = None
    conditions_json: dict = {}
    action: Literal["auto_reply", "escalate", "archive", "draft_only"]
    template_key: Optional[str] = None
    enabled: bool = True


class UpdateRuleRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    conditions_json: Optional[dict] = None
    action: Optional[Literal["auto_reply", "escalate", "archive", "draft_only"]] = None
    enabled: Optional[bool] = None


class ActionDecision(BaseModel):
    action: Literal["auto_reply", "escalate", "archive", "draft_only"]
    rule_id: Optional[str] = None
    reason: str


class ActionLogEntry(BaseModel):
    id: str
    user_id: str
    rule_id: Optional[str] = None
    email_id: Optional[str] = None
    email_sender: Optional[str] = None
    email_subject: Optional[str] = None
    action_taken: str
    status: Literal["executed", "pending_approval", "rule_conflict", "failed"]
    notes: Optional[str] = None
    executed_at: str
