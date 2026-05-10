from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import briefing, emails, priority, actions, auth

app = FastAPI(title="RM AI Workspace API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(briefing.router, prefix="/briefing", tags=["briefing"])
app.include_router(emails.router, prefix="/emails", tags=["emails"])
app.include_router(priority.router, prefix="/priority", tags=["priority"])
app.include_router(actions.router, prefix="/actions", tags=["actions"])


@app.get("/health")
def health():
    return {"status": "ok"}
