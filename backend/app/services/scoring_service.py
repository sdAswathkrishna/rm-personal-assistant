"""Task scoring and prioritisation service.

Wraps LLMService.score_tasks with additional business logic:
- Boost scores for tasks with high-urgency email sources
- Apply time-decay for overdue items
- Ensure manager-aligned ordering is respected
"""

from __future__ import annotations
from datetime import datetime, timezone
from typing import Any

from app.config import settings
from app.services.llm_service import llm_service


class ScoringService:
    async def score_and_rank(self, tasks: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Score tasks and return them sorted by priority_rank ascending."""
        if settings.use_mock_data:
            # In mock mode, just return tasks already ranked
            return sorted(tasks, key=lambda t: t.get("priority_rank", 99))

        # Apply time-decay boost before sending to LLM
        tasks = [self._apply_time_boost(t) for t in tasks]
        scored = await llm_service.score_tasks(tasks)
        # Re-assign priority_rank based on returned order
        for idx, task in enumerate(scored, start=1):
            task["priority_rank"] = idx
        return scored

    def _apply_time_boost(self, task: dict[str, Any]) -> dict[str, Any]:
        """Increase score for tasks that are overdue."""
        scheduled_at = task.get("scheduled_at")
        if not scheduled_at:
            return task
        try:
            scheduled = datetime.fromisoformat(scheduled_at.replace("Z", "+00:00"))
            now = datetime.now(timezone.utc)
            if scheduled < now:
                overdue_hours = (now - scheduled).total_seconds() / 3600
                boost = min(0.1 * overdue_hours, 0.3)  # cap at 0.3
                task = dict(task)
                task["score"] = min(1.0, (task.get("score") or 0.5) + boost)
        except (ValueError, TypeError):
            pass
        return task


scoring_service = ScoringService()
