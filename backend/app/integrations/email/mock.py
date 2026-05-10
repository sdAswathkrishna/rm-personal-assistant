from app.integrations.email.base import EmailProvider
from app.models.email import EmailMessage, SendEmailRequest
from app.data.mock_data import MOCK_EMAILS


class MockEmailProvider(EmailProvider):
    """Returns MOCK_EMAILS as EmailMessage objects. No external calls."""

    async def list_messages(self, user_id: str, limit: int = 50) -> list[EmailMessage]:
        messages = []
        for raw in MOCK_EMAILS[:limit]:
            messages.append(
                EmailMessage(
                    id=raw["id"],
                    user_id=raw["user_id"],
                    external_id=raw.get("external_id"),
                    sender=raw["sender"],
                    sender_email=raw.get("sender_email"),
                    subject=raw["subject"],
                    body=raw["body"],
                    received_at=raw["received_at"],
                    classification=raw.get("classification"),
                    urgency_score=raw.get("urgency_score"),
                    complexity=raw.get("complexity"),
                    status=raw.get("status", "inbox"),
                    draft_id=raw.get("draft_id"),
                )
            )
        return messages

    async def get_message(self, user_id: str, message_id: str) -> EmailMessage:
        raw = next((e for e in MOCK_EMAILS if e["id"] == message_id), None)
        if raw is None:
            raise ValueError(f"Email {message_id} not found in mock data")
        return EmailMessage(
            id=raw["id"],
            user_id=raw["user_id"],
            external_id=raw.get("external_id"),
            sender=raw["sender"],
            sender_email=raw.get("sender_email"),
            subject=raw["subject"],
            body=raw["body"],
            received_at=raw["received_at"],
            classification=raw.get("classification"),
            urgency_score=raw.get("urgency_score"),
            complexity=raw.get("complexity"),
            status=raw.get("status", "inbox"),
            draft_id=raw.get("draft_id"),
        )

    async def send_message(self, user_id: str, request: SendEmailRequest) -> bool:
        # No-op in mock mode; pretend the email was sent
        return True

    async def subscribe_webhooks(self, user_id: str, callback_url: str) -> str:
        return "mock-subscription-id"

    async def refresh_token(self, user_id: str, refresh_token: str) -> dict:
        return {"access_token": "mock-access-token", "expires_in": 3600}
