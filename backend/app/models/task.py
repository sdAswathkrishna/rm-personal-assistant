from pydantic import BaseModel
from typing import Optional, Literal


class Task(BaseModel):
    id: str
    user_id: str
    title: str
    description: Optional[str] = None
    priority_rank: int
    why_tag: Optional[str] = None
    score: Optional[float] = None
    source_type: Optional[Literal["email", "manual"]] = None
    source_id: Optional[str] = None
    scheduled_at: Optional[str] = None
    status: Literal["pending", "in_progress", "done", "deferred"] = "pending"
    sub_items: Optional[list[str]] = None
    created_at: Optional[str] = None
