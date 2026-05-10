import copy
from fastapi import APIRouter, Depends, HTTPException
from app.api.deps import get_current_user
from app.models.user import User
from app.config import settings
from app.data.mock_data import MOCK_TASKS

router = APIRouter()

_mock_tasks = None


def get_mock_tasks():
    global _mock_tasks
    if _mock_tasks is None:
        _mock_tasks = copy.deepcopy(MOCK_TASKS)
    return _mock_tasks


@router.get("")
async def get_priority_stack(user: User = Depends(get_current_user)):
    if settings.use_mock_data:
        tasks = [t for t in get_mock_tasks() if t["status"] != "done"]
        return {
            "tasks": tasks,
            "manager_aligned": True,
            "locked": False,
            "aligned_count": len(tasks),
        }
    raise NotImplementedError


@router.post("/refresh")
async def refresh_priority(user: User = Depends(get_current_user)):
    if settings.use_mock_data:
        return {"tasks": get_mock_tasks(), "manager_aligned": True, "locked": False}
    raise NotImplementedError


@router.patch("/{task_id}")
async def update_task(
    task_id: str, body: dict, user: User = Depends(get_current_user)
):
    if settings.use_mock_data:
        tasks = get_mock_tasks()
        task = next((t for t in tasks if t["id"] == task_id), None)
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        if "status" in body:
            task["status"] = body["status"]
        return {"success": True, "task": task}
    raise NotImplementedError
