from abc import ABC, abstractmethod
from app.models.email import EmailMessage, SendEmailRequest


class EmailProvider(ABC):
    @abstractmethod
    async def list_messages(self, user_id: str, limit: int = 50) -> list[EmailMessage]:
        ...

    @abstractmethod
    async def get_message(self, user_id: str, message_id: str) -> EmailMessage:
        ...

    @abstractmethod
    async def send_message(self, user_id: str, request: SendEmailRequest) -> bool:
        ...

    @abstractmethod
    async def subscribe_webhooks(self, user_id: str, callback_url: str) -> str:
        ...

    @abstractmethod
    async def refresh_token(self, user_id: str, refresh_token: str) -> dict:
        ...
