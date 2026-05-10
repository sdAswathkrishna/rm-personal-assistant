from app.models.rule import AutoRule, ActionDecision
from app.models.email import ClassificationResult

CONFIDENCE_THRESHOLD = 0.75
ALWAYS_ESCALATE_INTENTS = {"rate_query", "approval_required", "legal_flag"}


class RuleEngine:
    def evaluate(
        self, classification: ClassificationResult, rules: list[AutoRule]
    ) -> ActionDecision:
        """Evaluate a classification against the rule set and return an action decision."""

        if classification.confidence < CONFIDENCE_THRESHOLD:
            return ActionDecision(
                action="escalate",
                reason=f"low_confidence:{classification.confidence:.2f}",
            )

        if classification.intent in ALWAYS_ESCALATE_INTENTS:
            return ActionDecision(
                action="escalate",
                reason=f"intent_always_escalates:{classification.intent}",
            )

        for rule in rules:
            if not rule.enabled:
                continue
            if self._matches(classification, rule):
                return ActionDecision(
                    action=rule.action,
                    rule_id=rule.id,
                    reason=f"rule:{rule.name}",
                )

        return ActionDecision(action="escalate", reason="no_matching_rule")

    def _matches(self, classification: ClassificationResult, rule: AutoRule) -> bool:
        conditions = rule.conditions_json

        if "intent" in conditions:
            if classification.intent not in conditions["intent"]:
                return False

        if "complexity" in conditions:
            if classification.complexity not in conditions["complexity"]:
                return False

        return True
