from app.config import settings
from app.integrations.email.base import EmailProvider


def email_provider_factory() -> EmailProvider:
    if settings.email_provider == "mock":
        from app.integrations.email.mock import MockEmailProvider
        return MockEmailProvider()
    elif settings.email_provider == "outlook":
        from app.integrations.email.outlook import OutlookProvider
        return OutlookProvider(
            settings.ms_client_id,
            settings.ms_client_secret,
            settings.ms_tenant_id,
        )
    elif settings.email_provider == "gmail":
        from app.integrations.email.gmail import GmailProvider
        return GmailProvider(settings.google_client_id, settings.google_client_secret)
    raise ValueError(f"Unknown EMAIL_PROVIDER: {settings.email_provider}")
