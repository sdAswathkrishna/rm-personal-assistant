"""Email orchestration service.

Coordinates between the email provider, LLM service, and rule engine to:
1. Fetch new emails
2. Classify them
3. Evaluate rules
4. Generate drafts or trigger auto-actions
"""

from __future__ import annotations
from typing import Any

from app.config import settings
from app.models.email import ClassificationResult, EmailMessage
from app.models.rule import ActionDecision, AutoRule
from app.services.llm_service import llm_service
from app.services.rule_engine import RuleEngine
from app.integrations.email.factory import email_provider_factory

rule_engine = RuleEngine()


class EmailService:
    def __init__(self):
        self._provider = None

    def _get_provider(self):
        if self._provider is None:
            self._provider = email_provider_factory()
        return self._provider

    async def fetch_and_classify(self, user_id: str, limit: int = 50) -> list[dict[str, Any]]:
        """Fetch emails from the provider and classify each one.

        Returns a list of dicts combining email data + classification result.
        In mock mode this uses the mock provider and mock classification.
        """
        provider = self._get_provider()
        messages: list[EmailMessage] = await provider.list_messages(user_id, limit)
        results = []
        for msg in messages:
            classification: ClassificationResult = await llm_service.classify_email(
                msg.subject, msg.body
            )
            results.append(
                {
                    "email": msg.model_dump(),
                    "classification": classification.model_dump(),
                }
            )
        return results

    async def process_email(
        self,
        email: EmailMessage,
        rules: list[AutoRule],
        rm_name: str = "Priya Sharma",
    ) -> dict[str, Any]:
        """Classify an email, evaluate rules, and produce an action + optional draft.

        Returns a dict with keys: classification, decision, draft (optional).
        """
        classification = await llm_service.classify_email(email.subject, email.body)
        decision: ActionDecision = rule_engine.evaluate(classification, rules)

        draft_body: str | None = None
        if decision.action in ("draft_only", "auto_reply"):
            draft_body = await llm_service.generate_draft(
                sender=email.sender,
                subject=email.subject,
                body=email.body,
                classification=classification,
                rm_name=rm_name,
            )

        return {
            "classification": classification.model_dump(),
            "decision": decision.model_dump(),
            "draft": draft_body,
        }


email_service = EmailService()
