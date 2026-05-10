from app.services.rule_engine import RuleEngine
from app.models.email import ClassificationResult
from app.models.rule import AutoRule


def make_rule(action, intent_list, enabled=True):
    return AutoRule(
        id="r1",
        user_id="u1",
        name="test",
        conditions_json={"intent": intent_list},
        action=action,
        enabled=enabled,
        created_at="2026-01-01T00:00:00Z",
    )


def test_low_confidence_escalates():
    engine = RuleEngine()
    cls = ClassificationResult(
        intent="statement_request",
        urgency_score=0.2,
        complexity="simple",
        confidence=0.5,
    )
    result = engine.evaluate(cls, [])
    assert result.action == "escalate"
    assert "low_confidence" in result.reason


def test_rate_query_always_escalates():
    engine = RuleEngine()
    cls = ClassificationResult(
        intent="rate_query",
        urgency_score=0.8,
        complexity="moderate",
        confidence=0.95,
    )
    result = engine.evaluate(cls, [make_rule("auto_reply", ["rate_query"])])
    assert result.action == "escalate"


def test_statement_request_auto_replies():
    engine = RuleEngine()
    cls = ClassificationResult(
        intent="statement_request",
        urgency_score=0.2,
        complexity="simple",
        confidence=0.95,
    )
    rule = make_rule("auto_reply", ["statement_request"])
    result = engine.evaluate(cls, [rule])
    assert result.action == "auto_reply"


def test_disabled_rule_skipped():
    engine = RuleEngine()
    cls = ClassificationResult(
        intent="statement_request",
        urgency_score=0.2,
        complexity="simple",
        confidence=0.95,
    )
    rule = make_rule("auto_reply", ["statement_request"], enabled=False)
    result = engine.evaluate(cls, [rule])
    assert result.action == "escalate"
