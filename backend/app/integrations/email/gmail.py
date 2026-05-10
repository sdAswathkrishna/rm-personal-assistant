from app.integrations.email.base import EmailProvider
from app.models.email import EmailMessage, SendEmailRequest


class GmailProvider(EmailProvider):
    """Google Gmail API integration — stub pending OAuth implementation."""

    def __init__(self, client_id: str, client_secret: str):
        self.client_id = client_id
        self.client_secret = client_secret

    async def list_messages(self, user_id: str, limit: int = 50) -> list[EmailMessage]:
        raise NotImplementedError("Gmail provider not yet implemented")

    async def get_message(self, user_id: str, message_id: str) -> EmailMessage:
        raise NotImplementedError("Gmail provider not yet implemented")

    async def send_message(self, user_id: str, request: SendEmailRequest) -> bool:
        raise NotImplementedError("Gmail provider not yet implemented")

    async def subscribe_webhooks(self, user_id: str, callback_url: str) -> str:
        raise NotImplementedError("Gmail provider not yet implemented")

    async def refresh_token(self, user_id: str, refresh_token: str) -> dict:
        raise NotImplementedError("Gmail provider not yet implemented")
