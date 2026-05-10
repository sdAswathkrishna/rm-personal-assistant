from pydantic import BaseModel
from typing import Optional


class User(BaseModel):
    id: str
    name: str
    email: str
    email_provider: Optional[str] = None


MOCK_USER = User(
    id="mock-user-001",
    name="Priya Sharma",
    email="priya.sharma@idfcfirst.com",
    email_provider="mock",
)
