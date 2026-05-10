# RM AI Workspace — Phase 1 Implementation Plan

**Date:** 2026-05-10  
**Design reference:** `docs/plans/2026-05-10-rm-workspace-phase1-design.md`  
**Mockup:** `public/prototype_rm_workspace.html`  
**Status:** Ready to build

---

## Header

**Goal:** Scaffold and implement a React + FastAPI workspace for bank RMs covering four Phase 1 modules: Morning Briefing, Email Intelligence, Auto-Actions, and Priority Stack.

**Architecture:** Clean separation between frontend (React/Vite) and backend (FastAPI). All AI work is isolated in a service layer. All external integrations (email providers, Salesforce placeholder) are behind an abstraction interface — swapped via env vars, never via code changes. Supabase handles auth, database, and (optionally) realtime.

**Design Patterns:**
- Backend: Repository pattern for DB access, Strategy pattern for email providers, Service layer for all business logic
- Frontend: Context + custom hooks for shared state, component-per-screen with shared common components
- Integration: Factory pattern to select email provider at boot time

**Tech Stack:** React 18 + Vite + Tailwind CSS + React Router v6 · FastAPI (Python 3.12) · Supabase (PostgreSQL + Auth) · OpenAI GPT-4o · Microsoft Graph API / Google Workspace API (flag-selected)

---

## Project Structure

```
rm-personal-assistant/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/         Sidebar, TopBar
│   │   │   ├── briefing/       BriefingStats, PriorityPreviewCard
│   │   │   ├── priority/       PriorityCard, ActionBar
│   │   │   ├── email/          EmailList, EmailDetail, AIDraftPane
│   │   │   ├── autoactions/    RuleCard, ActionLog
│   │   │   └── common/         Tag, Badge, Button, Skeleton
│   │   ├── pages/
│   │   │   ├── MorningBriefing.jsx
│   │   │   ├── PriorityStack.jsx
│   │   │   ├── EmailIntelligence.jsx
│   │   │   ├── AutoActions.jsx
│   │   │   ├── Settings.jsx
│   │   │   └── Login.jsx
│   │   ├── services/
│   │   │   ├── api.js          axios instance with auth header
│   │   │   └── supabase.js     Supabase client
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── hooks/
│   │   │   ├── useEmails.js
│   │   │   ├── usePriority.js
│   │   │   └── useBriefing.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── routes/
│   │   │   │   ├── auth.py
│   │   │   │   ├── briefing.py
│   │   │   │   ├── emails.py
│   │   │   │   ├── priority.py
│   │   │   │   └── actions.py
│   │   │   └── deps.py         FastAPI dependency injection (current_user, db)
│   │   ├── services/
│   │   │   ├── email_service.py        orchestrates ingestion + classification
│   │   │   ├── llm_service.py          OpenAI wrapper (classify, score, draft)
│   │   │   ├── scoring_service.py      priority scoring logic
│   │   │   └── rule_engine.py          auto-action rule evaluation
│   │   ├── integrations/
│   │   │   ├── email/
│   │   │   │   ├── base.py             EmailProvider ABC
│   │   │   │   ├── outlook.py          MS Graph implementation
│   │   │   │   ├── gmail.py            Google API implementation
│   │   │   │   └── factory.py          reads EMAIL_PROVIDER env var
│   │   │   └── salesforce.py           no-op stub
│   │   ├── models/
│   │   │   ├── email.py                Pydantic models
│   │   │   ├── task.py
│   │   │   ├── rule.py
│   │   │   └── user.py
│   │   ├── db/
│   │   │   ├── supabase.py             Supabase client + helpers
│   │   │   └── schema.sql              full DB schema
│   │   ├── config.py                   pydantic-settings env loader
│   │   └── main.py                     FastAPI app + router registration
│   ├── tests/
│   │   ├── test_llm_service.py
│   │   ├── test_rule_engine.py
│   │   ├── test_scoring_service.py
│   │   ├── test_email_routes.py
│   │   └── test_priority_routes.py
│   ├── requirements.txt
│   └── .env.example
│
├── docs/plans/
├── public/                     HTML prototypes
├── .env.example                root-level (for dev convenience)
└── .gitignore
```

---

## Block 1 — Project Foundation

**Goal:** Scaffold both apps, define environment contract, initialise Supabase schema.

### Success Criteria
- [ ] `cd frontend && npm run dev` serves React app on port 5173
- [ ] `cd backend && uvicorn app.main:app --reload` serves FastAPI on port 8000
- [ ] `GET /health` returns `{"status": "ok"}`
- [ ] All required env vars documented in `.env.example`
- [ ] Supabase schema applied via `schema.sql`

---

### Chunk 1.1 — Backend scaffold + health endpoint

**Files:** Create: `backend/app/main.py`, `backend/app/config.py`, `backend/requirements.txt`, `backend/.env.example`

**Step 1 — Write failing test:**
```python
# backend/tests/test_health.py
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
```

**Step 2 — Verify failure:** `cd backend && pytest tests/test_health.py` → `ModuleNotFoundError: No module named 'app'`

**Step 3 — Implement:**
```python
# backend/app/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="RM AI Workspace API")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

@app.get("/health")
def health():
    return {"status": "ok"}
```

```python
# backend/app/config.py
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    supabase_url: str
    supabase_anon_key: str
    supabase_service_role_key: str
    openai_api_key: str
    email_provider: str = "outlook"  # outlook | gmail
    # Outlook
    ms_client_id: str = ""
    ms_client_secret: str = ""
    ms_tenant_id: str = ""
    # Gmail
    google_client_id: str = ""
    google_client_secret: str = ""
    # Salesforce (placeholder — not used in Phase 1)
    # salesforce_instance_url: str = ""
    # salesforce_client_id: str = ""
    # salesforce_client_secret: str = ""

    class Config:
        env_file = ".env"

settings = Settings()
```

**Step 4 — Verify pass:** `pytest tests/test_health.py` → 1 passed

**Step 5 — Commit:** `git commit -m "[scaffold] backend: FastAPI app + health endpoint + config"`

---

### Chunk 1.2 — Frontend scaffold

**Files:** Create: `frontend/package.json`, `frontend/vite.config.js`, `frontend/tailwind.config.js`, `frontend/src/main.jsx`, `frontend/src/App.jsx`, `frontend/index.html`

**Step 1 — Write failing test:**
```javascript
// frontend/src/__tests__/App.test.jsx
import { render, screen } from '@testing-library/react'
import App from '../App'

test('renders without crashing', () => {
    render(<App />)
    expect(document.body).toBeTruthy()
})
```

**Step 2 — Verify failure:** `npm test` → Cannot find module `../App`

**Step 3 — Implement:** Run `npm create vite@latest frontend -- --template react` then add Tailwind (`npm install -D tailwindcss postcss autoprefixer && npx tailwindcss init -p`). Minimal `App.jsx` returns `<div>RM Workspace</div>`.

**Step 4 — Verify pass:** `npm test` → 1 passed  
**Step 5 — Commit:** `git commit -m "[scaffold] frontend: React 18 + Vite + Tailwind"`

---

### Chunk 1.3 — Supabase schema

**Files:** Create: `backend/app/db/schema.sql`, `backend/app/db/supabase.py`

**Step 1 — Write failing test:**
```python
# backend/tests/test_schema.py
import pytest
from app.db.supabase import get_client

@pytest.mark.skipif(not os.getenv("RUN_INTEGRATION"), reason="needs Supabase")
def test_supabase_connection():
    client = get_client()
    result = client.table("users").select("id").limit(1).execute()
    assert result is not None
```

**Step 3 — Implement `schema.sql`:**
```sql
-- Apply in Supabase SQL Editor

create table if not exists public.users (
  id uuid primary key references auth.users,
  name text,
  email text,
  email_provider text check (email_provider in ('outlook', 'gmail')),
  email_token_json jsonb,
  settings_json jsonb default '{}',
  created_at timestamptz default now()
);

create table if not exists public.emails (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  external_id text unique,
  sender text,
  subject text,
  body text,
  received_at timestamptz,
  classification text,
  urgency_score numeric,
  complexity text check (complexity in ('simple','moderate','complex')),
  status text check (status in ('inbox','auto_replied','draft_ready','escalated','archived')) default 'inbox',
  created_at timestamptz default now()
);

create table if not exists public.email_drafts (
  id uuid primary key default gen_random_uuid(),
  email_id uuid references public.emails(id) on delete cascade,
  draft_body text,
  model_used text,
  status text check (status in ('pending','sent','discarded','edited_sent')) default 'pending',
  created_at timestamptz default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  title text not null,
  description text,
  priority_rank integer,
  why_tag text,
  score numeric,
  source_type text check (source_type in ('email','manual')),
  source_id uuid,
  scheduled_at timestamptz,
  status text check (status in ('pending','in_progress','done','deferred')) default 'pending',
  created_at timestamptz default now()
);

create table if not exists public.manager_overrides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id),
  task_id uuid references public.tasks(id) on delete cascade,
  manager_rank integer,
  note text,
  created_at timestamptz default now()
);

create table if not exists public.auto_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  name text not null,
  description text,
  conditions_json jsonb default '{}',
  action text check (action in ('auto_reply','escalate','archive','draft_only')) not null,
  template_key text,
  enabled boolean default true,
  created_at timestamptz default now()
);

create table if not exists public.action_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  rule_id uuid references public.auto_rules(id),
  email_id uuid references public.emails(id),
  action_taken text,
  status text check (status in ('executed','pending_approval','rule_conflict','failed')),
  notes text,
  executed_at timestamptz default now()
);

-- Row-level security: users can only access their own rows
alter table public.users enable row level security;
alter table public.emails enable row level security;
alter table public.email_drafts enable row level security;
alter table public.tasks enable row level security;
alter table public.auto_rules enable row level security;
alter table public.action_log enable row level security;

-- RLS policies (repeat pattern for each table)
create policy "users_own" on public.users for all using (auth.uid() = id);
create policy "emails_own" on public.emails for all using (auth.uid() = user_id);
```

**Step 5 — Commit:** `git commit -m "[db] Supabase schema: all Phase 1 tables + RLS policies"`

---

## Block 2 — Email Provider Integration

**Goal:** Pluggable email provider layer. Switching from Outlook to Gmail = one env var change.

### Success Criteria
- [ ] `EmailProvider` ABC defines `list_messages`, `get_message`, `send_message`, `subscribe_webhooks`
- [ ] `OutlookProvider` passes all unit tests with mocked Graph API responses
- [ ] `GmailProvider` passes all unit tests with mocked Google API responses
- [ ] `email_provider_factory(settings)` returns the correct implementation
- [ ] `integrations/salesforce.py` stub exists with no-op methods

---

### Chunk 2.1 — EmailProvider abstract base

**Files:** Create: `backend/app/integrations/email/base.py`

**Step 1 — Write failing test:**
```python
# backend/tests/test_email_integration.py
from app.integrations.email.base import EmailProvider

def test_email_provider_is_abstract():
    import inspect
    assert inspect.isabstract(EmailProvider)
    assert 'list_messages' in EmailProvider.__abstractmethods__
    assert 'send_message' in EmailProvider.__abstractmethods__
```

**Step 3 — Implement:**
```python
# backend/app/integrations/email/base.py
from abc import ABC, abstractmethod
from typing import Optional
from app.models.email import EmailMessage, SendEmailRequest

class EmailProvider(ABC):
    @abstractmethod
    async def list_messages(self, user_id: str, limit: int = 50) -> list[EmailMessage]: ...
    
    @abstractmethod
    async def get_message(self, user_id: str, message_id: str) -> EmailMessage: ...
    
    @abstractmethod
    async def send_message(self, user_id: str, request: SendEmailRequest) -> bool: ...
    
    @abstractmethod
    async def subscribe_webhooks(self, user_id: str, callback_url: str) -> str: ...
    
    @abstractmethod
    async def refresh_token(self, user_id: str, refresh_token: str) -> dict: ...
```

**Step 5 — Commit:** `git commit -m "[integration] email: EmailProvider ABC"`

---

### Chunk 2.2 — Outlook provider + factory

**Files:** Create: `backend/app/integrations/email/outlook.py`, `backend/app/integrations/email/factory.py`

**Step 1 — Write failing test:**
```python
# backend/tests/test_email_integration.py (append)
from unittest.mock import AsyncMock, patch
from app.integrations.email.outlook import OutlookProvider

@pytest.mark.asyncio
async def test_outlook_list_messages_returns_email_list():
    provider = OutlookProvider(client_id="x", client_secret="y", tenant_id="z")
    mock_response = {"value": [{"id": "msg1", "subject": "Test", "from": {"emailAddress": {"address": "a@b.com"}}, "receivedDateTime": "2026-05-10T08:00:00Z", "bodyPreview": "Hello"}]}
    
    with patch.object(provider, '_graph_get', new=AsyncMock(return_value=mock_response)):
        messages = await provider.list_messages(user_id="user1", limit=10)
    
    assert len(messages) == 1
    assert messages[0].subject == "Test"
```

**Step 3 — Implement `outlook.py`:** Wraps Microsoft Graph API `GET /me/messages`. Uses `httpx.AsyncClient`. Stores access token retrieved from Supabase `users.email_token_json`.

**Step 3 — Implement `factory.py`:**
```python
# backend/app/integrations/email/factory.py
from app.config import settings
from app.integrations.email.base import EmailProvider
from app.integrations.email.outlook import OutlookProvider
from app.integrations.email.gmail import GmailProvider

def email_provider_factory() -> EmailProvider:
    if settings.email_provider == "outlook":
        return OutlookProvider(settings.ms_client_id, settings.ms_client_secret, settings.ms_tenant_id)
    elif settings.email_provider == "gmail":
        return GmailProvider(settings.google_client_id, settings.google_client_secret)
    raise ValueError(f"Unknown EMAIL_PROVIDER: {settings.email_provider}")
```

**Step 5 — Commit:** `git commit -m "[integration] email: Outlook provider + factory"`

---

### Chunk 2.3 — Gmail provider

**Files:** Create: `backend/app/integrations/email/gmail.py`

Same test structure as Chunk 2.2 but mocking Google API (`/gmail/v1/users/me/messages`). Gmail uses Pub/Sub for push — `subscribe_webhooks` creates a watch on the inbox.

**Step 5 — Commit:** `git commit -m "[integration] email: Gmail provider"`

---

### Chunk 2.4 — Salesforce stub

**Files:** Create: `backend/app/integrations/salesforce.py`

```python
# backend/app/integrations/salesforce.py
# Salesforce integration — Phase 2 placeholder.
# Swap this stub for a real implementation by setting SALESFORCE_* env vars
# and implementing each method.

class SalesforceClient:
    def get_account(self, account_id: str) -> dict | None:
        return None

    def get_opportunity(self, opportunity_id: str) -> dict | None:
        return None

    def update_activity(self, account_id: str, activity: dict) -> bool:
        return False
```

**Step 5 — Commit:** `git commit -m "[integration] salesforce: Phase 1 no-op stub"`

---

## Block 3 — AI / LLM Service Layer

**Goal:** Single OpenAI wrapper that handles classification, scoring, and draft generation. All prompts live in the service layer, not in routes.

### Success Criteria
- [ ] `classify_email` returns a `ClassificationResult` with intent, urgency_score, complexity
- [ ] `score_tasks` returns a list of `ScoredTask` with rank, score, why_tag
- [ ] `generate_draft` returns a draft string for a given email + classification
- [ ] All tests pass with mocked OpenAI responses — no live API calls in CI

---

### Chunk 3.1 — LLM service + email classification

**Files:** Create: `backend/app/services/llm_service.py`, `backend/app/models/email.py`

**Step 1 — Write failing test:**
```python
# backend/tests/test_llm_service.py
import pytest
from unittest.mock import patch, MagicMock
from app.services.llm_service import LLMService
from app.models.email import ClassificationResult

@pytest.fixture
def llm():
    return LLMService(api_key="test-key")

def test_classify_email_returns_classification_result(llm):
    mock_content = '{"intent": "statement_request", "urgency_score": 0.3, "complexity": "simple", "confidence": 0.92}'
    with patch.object(llm.client.chat.completions, 'create') as mock_create:
        mock_create.return_value = MagicMock(choices=[MagicMock(message=MagicMock(content=mock_content))])
        result = llm.classify_email(subject="FY25 statement", body="Please send statement")
    assert isinstance(result, ClassificationResult)
    assert result.intent == "statement_request"
    assert result.complexity == "simple"
    assert result.confidence == 0.92
```

**Step 3 — Implement:**
```python
# backend/app/services/llm_service.py
import json
from openai import OpenAI
from app.models.email import ClassificationResult, ScoredTask

CLASSIFICATION_SYSTEM = """You are an email classifier for a bank Relationship Manager.
Classify the email and return JSON with:
- intent: one of [statement_request, rate_query, meeting_request, complaint, general_inquiry, approval_required, legal_flag, urgent_client]
- urgency_score: float 0-1
- complexity: simple | moderate | complex
- confidence: float 0-1
Return ONLY valid JSON."""

class LLMService:
    def __init__(self, api_key: str):
        self.client = OpenAI(api_key=api_key)
        self.model = "gpt-4o"

    def classify_email(self, subject: str, body: str) -> ClassificationResult:
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": CLASSIFICATION_SYSTEM},
                {"role": "user", "content": f"Subject: {subject}\n\nBody: {body[:2000]}"}
            ],
            response_format={"type": "json_object"},
            timeout=10
        )
        data = json.loads(response.choices[0].message.content)
        return ClassificationResult(**data)
    ...
```

**Step 5 — Commit:** `git commit -m "[service] llm: email classification with OpenAI GPT-4o"`

---

### Chunk 3.2 — Priority scoring

**Files:** Modify: `backend/app/services/llm_service.py` (add `score_tasks`), Create: `backend/app/services/scoring_service.py`

**Step 1 — Write failing test:**
```python
def test_score_tasks_returns_ranked_list(llm):
    mock_content = '[{"rank":1,"score":0.91,"why_tag":"NONLINEAR_RISK","title":"Mehta call"},{"rank":2,"score":0.78,"why_tag":"DECISION_NOW","title":"NPA Committee"}]'
    tasks_input = [{"title": "Mehta call", "context": "Rate query, ₹3.2 Cr"}, {"title": "NPA Committee", "context": "4 cases"}]
    with patch.object(llm.client.chat.completions, 'create') as mock_create:
        mock_create.return_value = MagicMock(choices=[MagicMock(message=MagicMock(content=mock_content))])
        results = llm.score_tasks(tasks_input)
    assert results[0].rank == 1
    assert results[0].why_tag == "NONLINEAR_RISK"
```

WHY tag vocabulary (in system prompt): `NONLINEAR_RISK`, `DECISION_NOW`, `RM_TIME_SAVED`, `NBA`, `SLA_BREACH`, `REVENUE_SIGNAL`, `SCORE_PENDING`

**Step 5 — Commit:** `git commit -m "[service] llm: priority scoring with WHY tags"`

---

### Chunk 3.3 — Draft generation

**Files:** Modify: `backend/app/services/llm_service.py` (add `generate_draft`)

**Step 1 — Write failing test:**
```python
def test_generate_draft_returns_string(llm):
    with patch.object(llm.client.chat.completions, 'create') as mock_create:
        mock_create.return_value = MagicMock(choices=[MagicMock(message=MagicMock(content="Dear Client,\n\nThank you..."))])
        draft = llm.generate_draft(
            sender="Rajan Mehta",
            subject="Rate query",
            body="Is 8.4% still available?",
            classification="rate_query",
            rm_name="Priya Sharma"
        )
    assert isinstance(draft, str)
    assert len(draft) > 20
```

**Step 5 — Commit:** `git commit -m "[service] llm: email draft generation"`

---

## Block 4 — Auto-Actions Rule Engine

**Goal:** Evaluate incoming classified emails against stored user rules. Decide: auto-reply, draft-only, escalate, or archive.

### Success Criteria
- [ ] `RuleEngine.evaluate(email, rules)` returns correct `ActionDecision` for all rule types
- [ ] Confidence threshold guard: emails with classification confidence < 0.75 always escalate
- [ ] Rules with `conditions_json` keyword matching work correctly
- [ ] Result written to `action_log` table

---

### Chunk 4.1 — Rule engine core

**Files:** Create: `backend/app/services/rule_engine.py`, `backend/app/models/rule.py`

**Step 1 — Write failing test:**
```python
# backend/tests/test_rule_engine.py
from app.services.rule_engine import RuleEngine
from app.models.rule import AutoRule, ActionDecision
from app.models.email import ClassificationResult

def test_simple_request_triggers_auto_reply():
    engine = RuleEngine()
    classification = ClassificationResult(intent="statement_request", urgency_score=0.2, complexity="simple", confidence=0.95)
    rules = [AutoRule(name="Auto-reply statements", conditions_json={"intent": ["statement_request"]}, action="auto_reply", enabled=True)]
    decision = engine.evaluate(classification, rules)
    assert decision.action == "auto_reply"

def test_low_confidence_always_escalates():
    engine = RuleEngine()
    classification = ClassificationResult(intent="statement_request", urgency_score=0.2, complexity="simple", confidence=0.60)
    decision = engine.evaluate(classification, rules=[])
    assert decision.action == "escalate"
    assert "low_confidence" in decision.reason

def test_rate_query_escalates():
    engine = RuleEngine()
    classification = ClassificationResult(intent="rate_query", urgency_score=0.8, complexity="moderate", confidence=0.90)
    rules = []  # no matching rule
    decision = engine.evaluate(classification, rules)
    assert decision.action == "escalate"
```

**Step 3 — Implement:** `RuleEngine.evaluate` checks: (1) confidence < 0.75 → always escalate, (2) iterate rules in order, match `conditions_json.intent` array, (3) if no rule matches → escalate by default.

**Step 5 — Commit:** `git commit -m "[service] rule engine: auto-action evaluation logic"`

---

## Block 5 — Backend API Routes

**Goal:** FastAPI routes for all four Phase 1 modules. Auth-gated via Supabase JWT.

### Success Criteria
- [ ] All routes return correct HTTP status codes and response shapes
- [ ] `GET /briefing/stats` returns stats object
- [ ] `GET /emails` returns paginated email list with classification
- [ ] `POST /emails/{id}/send-draft` sends the AI draft and updates email status
- [ ] `GET /priority` returns ranked task list
- [ ] `GET /actions/rules` and `PATCH /actions/rules/{id}` work correctly

---

### Chunk 5.1 — Auth dependency

**Files:** Create: `backend/app/api/deps.py`

**Step 1 — Write failing test:**
```python
# backend/tests/test_api.py
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_protected_route_rejects_unauthenticated():
    response = client.get("/briefing/stats")
    assert response.status_code == 401
```

**Step 3 — Implement:** `deps.py` defines `async def get_current_user(token: str = Depends(oauth2_scheme))` that verifies Supabase JWT using Supabase service role key.

**Step 5 — Commit:** `git commit -m "[api] deps: JWT auth dependency for all protected routes"`

---

### Chunk 5.2 — Briefing route

**Files:** Create: `backend/app/api/routes/briefing.py`

```python
# GET /briefing/stats  → {active_files, overdue_reviews, hot_priorities, time_saved_minutes}
# GET /briefing/top-priorities  → top 4 tasks from priority stack
```

**Step 1 — Write failing test:**
```python
def test_briefing_stats_shape(authed_client):
    response = authed_client.get("/briefing/stats")
    assert response.status_code == 200
    data = response.json()
    assert "active_files" in data
    assert "time_saved_minutes" in data
```

**Step 5 — Commit:** `git commit -m "[api] briefing: stats + top priorities routes"`

---

### Chunk 5.3 — Email routes

**Files:** Create: `backend/app/api/routes/emails.py`

```
GET  /emails                    list emails (status filter, pagination)
GET  /emails/{id}               email detail + draft
POST /emails/ingest             trigger manual ingestion (webhook also calls this)
POST /emails/{id}/send-draft    send pending draft → update status to sent
POST /emails/{id}/discard-draft discard pending draft → escalate
PATCH /emails/{id}/status       manual status update
```

**Step 5 — Commit:** `git commit -m "[api] emails: full CRUD + draft send/discard routes"`

---

### Chunk 5.4 — Priority routes

**Files:** Create: `backend/app/api/routes/priority.py`

```
GET  /priority          ranked task list (max 8, today)
POST /priority/refresh  re-score and regenerate from current email data
PATCH /priority/{id}    update task status (done, deferred)
```

**Step 5 — Commit:** `git commit -m "[api] priority: ranked stack + refresh + status routes"`

---

### Chunk 5.5 — Auto-actions routes

**Files:** Create: `backend/app/api/routes/actions.py`

```
GET    /actions/rules            list user rules
POST   /actions/rules            create rule
PATCH  /actions/rules/{id}       update rule (toggle enabled, edit conditions)
DELETE /actions/rules/{id}       delete rule
GET    /actions/log              today's action log (paginated)
```

**Step 5 — Commit:** `git commit -m "[api] actions: rules CRUD + action log routes"`

---

## Block 6 — Frontend Shell

**Goal:** React app with sidebar navigation, protected routing, auth context, and loading skeleton.

### Success Criteria
- [ ] Unauthenticated users redirected to `/login`
- [ ] Sidebar renders with correct nav items and active state
- [ ] React Router routes map to all four Phase 1 screens
- [ ] `AuthContext` provides `user`, `login`, `logout`
- [ ] All screens have a `<Skeleton />` loading state

---

### Chunk 6.1 — Auth context + Supabase client

**Files:** Create: `frontend/src/services/supabase.js`, `frontend/src/context/AuthContext.jsx`

**Step 1 — Write failing test:**
```javascript
// frontend/src/__tests__/AuthContext.test.jsx
import { render, screen } from '@testing-library/react'
import { AuthProvider, useAuth } from '../context/AuthContext'

const TestComponent = () => { const { user } = useAuth(); return <div>{user ? 'logged in' : 'logged out'}</div>; }

test('AuthContext defaults to logged out', () => {
    render(<AuthProvider><TestComponent /></AuthProvider>)
    expect(screen.getByText('logged out')).toBeInTheDocument()
})
```

**Step 5 — Commit:** `git commit -m "[frontend] auth: Supabase client + AuthContext + OAuth login"`

---

### Chunk 6.2 — Sidebar + routing

**Files:** Create: `frontend/src/components/layout/Sidebar.jsx`, `frontend/src/App.jsx` (rewrite)

**Step 1 — Write failing test:**
```javascript
// frontend/src/__tests__/Sidebar.test.jsx
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Sidebar from '../components/layout/Sidebar'

test('sidebar renders all Phase 1 nav items', () => {
    render(<MemoryRouter><Sidebar /></MemoryRouter>)
    expect(screen.getByText('Morning Briefing')).toBeInTheDocument()
    expect(screen.getByText('Priority Stack')).toBeInTheDocument()
    expect(screen.getByText('Inbox')).toBeInTheDocument()
    expect(screen.getByText('Auto-actions')).toBeInTheDocument()
})
```

**Step 5 — Commit:** `git commit -m "[frontend] shell: Sidebar + React Router + protected routes"`

---

### Chunk 6.3 — Common components

**Files:** Create: `frontend/src/components/common/Tag.jsx`, `frontend/src/components/common/Skeleton.jsx`, `frontend/src/components/common/Button.jsx`

Tag variants: `risk`, `decision`, `save`, `nba`, `auto`, `sla` — map to the CSS classes from prototype.

**Step 5 — Commit:** `git commit -m "[frontend] common: Tag, Skeleton, Button components"`

---

## Block 7 — Morning Briefing Screen

### Success Criteria
- [ ] Stats row shows live data from `GET /briefing/stats`
- [ ] Top priorities grid renders 4 cards from `GET /briefing/top-priorities`
- [ ] Skeleton shown while loading; error state shown on API failure
- [ ] "See full stack →" navigates to Priority Stack

---

### Chunk 7.1 — Briefing data hook

**Files:** Create: `frontend/src/hooks/useBriefing.js`

**Step 1 — Write failing test:**
```javascript
import { renderHook, waitFor } from '@testing-library/react'
import { useBriefing } from '../hooks/useBriefing'

test('useBriefing returns stats and priorities', async () => {
    vi.mock('../services/api', () => ({ get: vi.fn().mockResolvedValue({ data: { active_files: 12, time_saved_minutes: 108 } }) }))
    const { result } = renderHook(() => useBriefing())
    await waitFor(() => expect(result.current.stats).not.toBeNull())
    expect(result.current.stats.active_files).toBe(12)
})
```

**Step 5 — Commit:** `git commit -m "[frontend] briefing: useBriefing hook + stats + priority cards"`

---

### Chunk 7.2 — Morning Briefing page

**Files:** Create: `frontend/src/pages/MorningBriefing.jsx`, `frontend/src/components/briefing/BriefingStats.jsx`, `frontend/src/components/briefing/PriorityPreviewCard.jsx`

Matches prototype: header "Good morning, {name}", stats row (4 cards), top priority grid (2×2 responsive).

**Step 5 — Commit:** `git commit -m "[frontend] briefing: MorningBriefing page + components"`

---

## Block 8 — Priority Stack Screen

### Success Criteria
- [ ] 4-column card grid renders ranked tasks with WHY tags
- [ ] Manager Pick badge and "Taps to Lock" pill rendered correctly
- [ ] Lock action calls `POST /priority/lock` and disables re-ordering
- [ ] Task cards show sub-items (prepared by AI)

---

### Chunk 8.1 — Priority Stack page

**Files:** Create: `frontend/src/pages/PriorityStack.jsx`, `frontend/src/components/priority/PriorityCard.jsx`, `frontend/src/hooks/usePriority.js`

**Step 5 — Commit:** `git commit -m "[frontend] priority: PriorityStack page + PriorityCard + hook"`

---

## Block 9 — Email Intelligence Screen

### Success Criteria
- [ ] Email list renders with classification tags (Escalated, Auto-replied, Draft Ready)
- [ ] Clicking an email loads detail + AI draft in right pane
- [ ] "Send Draft" calls `POST /emails/{id}/send-draft` and updates list tag
- [ ] "Discard" calls discard endpoint; email re-classified as escalated
- [ ] Loading skeleton in both list and detail panes

---

### Chunk 9.1 — Email list + detail

**Files:** Create: `frontend/src/pages/EmailIntelligence.jsx`, `frontend/src/components/email/EmailList.jsx`, `frontend/src/components/email/EmailDetail.jsx`, `frontend/src/components/email/AIDraftPane.jsx`, `frontend/src/hooks/useEmails.js`

**Step 1 — Write failing test:**
```javascript
test('email list renders classification tags', async () => {
    vi.mock('../services/api')
    const mockEmails = [{ id: '1', sender: 'Mehta, Rajan', subject: 'Rate query', status: 'escalated', classification: 'rate_query' }]
    // ... render + assert tag
    expect(screen.getByText('Escalated')).toBeInTheDocument()
})
```

**Step 5 — Commit:** `git commit -m "[frontend] email: EmailIntelligence page + list + detail + draft pane"`

---

## Block 10 — Auto-Actions Settings Screen

### Success Criteria
- [ ] Rules list renders with enabled/disabled toggles
- [ ] Toggle calls `PATCH /actions/rules/{id}` immediately (optimistic update)
- [ ] Action log renders with dot indicators (auto/pending/failed)
- [ ] Add Rule modal opens and POSTs to `/actions/rules`

---

### Chunk 10.1 — Auto-Actions page

**Files:** Create: `frontend/src/pages/AutoActions.jsx`, `frontend/src/components/autoactions/RuleCard.jsx`, `frontend/src/components/autoactions/ActionLog.jsx`

**Step 5 — Commit:** `git commit -m "[frontend] autoactions: rules list + toggle + action log"`

---

### Chunk 10.2 — Add Rule modal

**Files:** Create: `frontend/src/components/autoactions/AddRuleModal.jsx`

Modal fields: Name, Description, Conditions (intent multi-select, keyword input), Action (dropdown: auto_reply | escalate | archive | draft_only), Template key (conditional on auto_reply).

**Step 5 — Commit:** `git commit -m "[frontend] autoactions: AddRule modal + form validation"`

---

## Block 11 — Email Ingestion Background Worker

**Goal:** Emails flow into the system automatically without RM intervention.

### Success Criteria
- [ ] Webhook endpoint `POST /webhooks/email` receives provider push events and triggers ingestion
- [ ] Each new email is classified and rule-evaluated within 10s of receipt
- [ ] Duplicate emails (same `external_id`) are silently ignored

---

### Chunk 11.1 — Webhook endpoint + ingestion pipeline

**Files:** Create: `backend/app/api/routes/webhooks.py`, Modify: `backend/app/services/email_service.py`

Ingestion pipeline: webhook fires → fetch full message from provider → classify via LLM → evaluate rules → store email + draft + log → return 200.

**Step 1 — Write failing test:**
```python
def test_ingestion_pipeline_classifies_and_stores(mock_db, mock_llm):
    from app.services.email_service import EmailService
    service = EmailService(db=mock_db, llm=mock_llm, rule_engine=RuleEngine())
    result = await service.ingest_email(raw_email=sample_raw_email, user_id="user1")
    assert result.status in ("auto_replied", "draft_ready", "escalated")
    mock_db.upsert.assert_called_once()
```

**Step 5 — Commit:** `git commit -m "[backend] ingestion: webhook endpoint + classify + rule evaluate pipeline"`

---

## Technical Debt Strategy

| Shortcut | Risk | Resolution |
|----------|------|-----------|
| Polling fallback (2min) if webhook fails | Latency, rate limits | Phase 2: reliable webhook retry queue |
| Email body truncated at 2000 chars for LLM | Misclassification on long emails | Phase 2: chunked summarisation before classification |
| No email token encryption at rest (stored as plaintext JSON) | Security risk | Before production: encrypt `email_token_json` with Supabase Vault |
| Rule engine is sequential, not weighted | Conflicts on overlapping rules | Phase 2: rule priority ordering |
| No retry on OpenAI timeout — tasks marked `SCORE_PENDING` | UX gap | Phase 2: background re-score job |

---

## Production & Design Standards (P0)

### Timeout Mapping
| Operation | Timeout |
|-----------|---------|
| `classify_email` (OpenAI) | 10s |
| `generate_draft` (OpenAI) | 15s |
| `score_tasks` (OpenAI) | 10s |
| Email provider API calls | 10s |
| Webhook processing total | 30s |

### Error Handling
- Every `async` route: `try/except` with `HTTPException` + `console.error`
- Frontend: every `useApi` hook has `error` state; render error banner
- OpenAI timeout: return `SCORE_PENDING` task; do not block the UI

### Loading States
- Every page has a `<Skeleton />` for the loading state
- Email list: skeleton rows for 5 emails while loading
- Priority Stack: skeleton cards for 4 columns

### Environment Variables (all required)
```env
# Supabase
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# OpenAI
OPENAI_API_KEY=

# Email provider (outlook | gmail)
EMAIL_PROVIDER=outlook

# Outlook (if EMAIL_PROVIDER=outlook)
MS_CLIENT_ID=
MS_CLIENT_SECRET=
MS_TENANT_ID=

# Gmail (if EMAIL_PROVIDER=gmail)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Salesforce — Phase 2 placeholder (leave blank)
# SALESFORCE_INSTANCE_URL=
# SALESFORCE_CLIENT_ID=
# SALESFORCE_CLIENT_SECRET=
```

---

## Phase Completion Requirements

This phase is NOT complete until:

1. `/build` — All 11 blocks executed
2. `/audit` — Full test suite green; UI manually verified against prototype; BUGS.md zero active items
3. `/closeout` — PROJECT_HISTORY.md updated; committed and pushed

> **Next:** Use `/build` to begin execution. Start with Block 1.
