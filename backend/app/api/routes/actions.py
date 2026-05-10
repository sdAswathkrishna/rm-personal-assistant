import copy
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from app.api.deps import get_current_user
from app.models.user import User
from app.models.rule import CreateRuleRequest, UpdateRuleRequest
from app.config import settings
from app.data.mock_data import MOCK_RULES, MOCK_ACTION_LOG

router = APIRouter()

_mock_rules = None
_mock_log = None


def get_mock_rules():
    global _mock_rules
    if _mock_rules is None:
        _mock_rules = copy.deepcopy(MOCK_RULES)
    return _mock_rules


def get_mock_log():
    global _mock_log
    if _mock_log is None:
        _mock_log = copy.deepcopy(MOCK_ACTION_LOG)
    return _mock_log


@router.get("/rules")
async def list_rules(user: User = Depends(get_current_user)):
    if settings.use_mock_data:
        return {"rules": get_mock_rules()}
    raise NotImplementedError


@router.post("/rules")
async def create_rule(body: CreateRuleRequest, user: User = Depends(get_current_user)):
    if settings.use_mock_data:
        new_rule = {
            "id": f"rule-{uuid.uuid4().hex[:8]}",
            "user_id": user.id,
            "name": body.name,
            "description": body.description,
            "conditions_json": body.conditions_json,
            "action": body.action,
            "template_key": body.template_key,
            "enabled": body.enabled,
            "created_at": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        }
        get_mock_rules().append(new_rule)
        return {"rule": new_rule}
    raise NotImplementedError


@router.patch("/rules/{rule_id}")
async def update_rule(
    rule_id: str, body: UpdateRuleRequest, user: User = Depends(get_current_user)
):
    if settings.use_mock_data:
        rules = get_mock_rules()
        rule = next((r for r in rules if r["id"] == rule_id), None)
        if not rule:
            raise HTTPException(status_code=404, detail="Rule not found")
        update = body.model_dump(exclude_none=True)
        rule.update(update)
        return {"rule": rule}
    raise NotImplementedError


@router.delete("/rules/{rule_id}")
async def delete_rule(rule_id: str, user: User = Depends(get_current_user)):
    if settings.use_mock_data:
        rules = get_mock_rules()
        before = len(rules)
        rules[:] = [r for r in rules if r["id"] != rule_id]
        if len(rules) == before:
            raise HTTPException(status_code=404, detail="Rule not found")
        return {"success": True}
    raise NotImplementedError


@router.get("/log")
async def get_action_log(
    page: int = 1, limit: int = 20, user: User = Depends(get_current_user)
):
    if settings.use_mock_data:
        log = get_mock_log()
        total = len(log)
        start = (page - 1) * limit
        return {"logs": log[start : start + limit], "total": total}
    raise NotImplementedError
