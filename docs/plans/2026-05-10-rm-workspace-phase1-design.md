# RM AI Workspace — Phase 1 PRD

**Date:** 2026-05-10  
**Author:** Brainstorm session  
**Status:** Approved for planning

---

## Goal

Build an AI-powered central workspace for Bank Relationship Managers that eliminates context switching by autonomously handling routine email operations and surfacing a daily AI-scored priority stack. Phase 1 delivers four modules: Morning Briefing, Email Intelligence, Auto-Actions, and Priority Stack.

---

## Audience

**Primary persona:** Priya Sharma, senior RM at IDFC First Bank managing 47+ corporate and retail accounts. Operates under SLA deadlines, revenue targets, and compliance requirements. Uses email and calendar daily. Her key pain: too much time routing low-value work instead of high-value client interactions.

**Secondary persona:** Branch Manager — sets strategic weights and reviews priority alignment. Can override AI picks.

---

## Scope

### What We ARE Building (Phase 1)

| Module | Description |
|--------|-------------|
| Morning Briefing | Daily digest: active files, overdue reviews, hot priorities, time saved by auto-actions |
| Email Intelligence | Ingest emails, AI-classify by intent/urgency/complexity, generate context-aware drafts, auto-send or escalate based on rules |
| Auto-Actions | Rule-based autonomous execution engine. User-editable rules via Settings page. Full execution log. |
| Priority Stack | AI-scored daily task list (deal value × urgency × sentiment risk × manager weights). Rendered as ranked cards with WHY tags. |

### What We Are NOT Building (Phase 1)

- Salesforce integration (placeholder stub only)
- Live Call Assistance
- AI Meeting Avatars (attendee.dev + Deepgram)
- Gamification or leaderboard
- Daily Debrief
- Any CRM-dependent feature
- Customer-facing features
- Calendar event creation or modification

---

## Core Requirements

### R1 — Email Provider Integration (Plug-and-Play)

- Abstract `EmailProvider` interface with two concrete implementations:
  - `OutlookProvider` — Microsoft Graph API (OAuth 2.0, webhook subscriptions)
  - `GmailProvider` — Google Workspace API (OAuth 2.0, Pub/Sub push notifications)
- Provider selected via `EMAIL_PROVIDER` environment variable (`outlook` | `gmail`)
- Switching providers: change env var + re-authenticate. Zero code changes.
- All provider-specific logic is isolated inside `backend/app/integrations/email/`

### R2 — Auto-Actions Execution Boundary

**Auto-execute without RM approval:**
- Simple reply emails (acknowledgements, status confirmations, document sending)
- Meeting confirmations to known clients
- Balance / statement requests (template-based reply)

**Always require RM approval (escalate):**
- Rate queries or offer discussions
- Emails with legal, compliance, or approval keywords
- Emails with multiple decision-recipients in the To field
- Any email where the AI classification confidence is < 0.75

**User-editable rules:**
- Rules stored in `auto_rules` table in Supabase
- Default rules ship pre-configured; user can toggle, add, modify via Settings
- Rule conditions are JSON (can be extended without schema change)

### R3 — Priority Scoring

- OpenAI GPT-4o scores each actionable item using structured prompt
- Scoring inputs: email metadata, body, classified intent, last interaction date
- Scoring dimensions: deal value signal, urgency, sentiment risk
- Manager can set/override priority picks (stored in DB as `manager_overrides`)
- Output: ranked list (max 8) with score, WHY tag, and supporting sub-items
- WHY tag vocabulary: `NONLINEAR_RISK`, `DECISION_NOW`, `RM_TIME_SAVED`, `NBA`, `SLA_BREACH`, `REVENUE_SIGNAL`

### R4 — Salesforce Placeholder

- `backend/app/integrations/salesforce.py` exists as a stub with no-op methods
- `.env.example` includes all Salesforce env vars as commented placeholders
- Scoring engine gracefully handles absent Salesforce data with a null-safe pattern

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 (Vite) + Tailwind CSS + React Router v6 |
| Backend | Python 3.12 + FastAPI |
| Database | Supabase (PostgreSQL + Auth + Realtime) |
| AI / LLM | OpenAI GPT-4o (all LLM operations) |
| Email | MS Graph API (Outlook) or Google API (Gmail) — flag-selected |
| Auth | Supabase Auth with OAuth providers (Google, Microsoft 365) |

---

## Data Model

```sql
-- Core user record, links to Supabase auth.users
users (
  id uuid PRIMARY KEY REFERENCES auth.users,
  name text,
  email text,
  email_provider text CHECK (email_provider IN ('outlook', 'gmail')),
  email_token_json jsonb,     -- encrypted OAuth token
  settings_json jsonb,
  created_at timestamptz DEFAULT now()
)

-- Ingested emails
emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id),
  external_id text UNIQUE,    -- provider message ID (for dedup)
  sender text,
  subject text,
  body text,
  received_at timestamptz,
  classification text,        -- intent label from LLM
  urgency_score numeric,      -- 0–1
  complexity text CHECK (complexity IN ('simple', 'moderate', 'complex')),
  status text CHECK (status IN ('inbox','auto_replied','draft_ready','escalated','archived')),
  created_at timestamptz DEFAULT now()
)

-- AI-generated draft replies
email_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id uuid REFERENCES emails(id),
  draft_body text,
  model_used text,
  status text CHECK (status IN ('pending','sent','discarded','edited_sent')),
  created_at timestamptz DEFAULT now()
)

-- Priority stack items
tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id),
  title text,
  description text,
  priority_rank integer,
  why_tag text,
  score numeric,
  source_type text CHECK (source_type IN ('email', 'manual')),
  source_id uuid,             -- references emails.id if source_type = 'email'
  scheduled_at timestamptz,
  status text CHECK (status IN ('pending','in_progress','done','deferred')),
  created_at timestamptz DEFAULT now()
)

-- Manager priority overrides
manager_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id),
  task_id uuid REFERENCES tasks(id),
  manager_rank integer,
  note text,
  created_at timestamptz DEFAULT now()
)

-- User-defined automation rules
auto_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id),
  name text,
  description text,
  conditions_json jsonb,      -- {keywords: [], senders: [], complexity: [], ...}
  action text CHECK (action IN ('auto_reply','escalate','archive','draft_only')),
  template_key text,          -- for auto_reply: which template to use
  enabled boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
)

-- Execution log for all auto-actions
action_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id),
  rule_id uuid REFERENCES auto_rules(id),
  email_id uuid REFERENCES emails(id),
  action_taken text,
  status text CHECK (status IN ('executed','pending_approval','rule_conflict','failed')),
  notes text,
  executed_at timestamptz DEFAULT now()
)
```

---

## Success Criteria

- [ ] RM connects email account (Outlook or Gmail) via OAuth and sees classified inbox within 30s
- [ ] New email triggers classification within 10s of receipt
- [ ] Auto-actions execute for simple emails without RM intervention within 60s
- [ ] Priority Stack renders ranked cards with correct WHY tags from email signal data
- [ ] Morning Briefing shows accurate real-time stats (time saved, active files, hot priorities)
- [ ] Settings page allows adding, editing, and toggling auto-action rules
- [ ] Email provider switch requires only changing `EMAIL_PROVIDER` env var + re-auth

---

## Edge Cases & Failure Modes

| Scenario | Handling |
|----------|---------|
| OAuth token expired | Refresh token flow; surface banner if refresh fails |
| OpenAI API timeout (>10s) | Task scores as medium, WHY tag = `SCORE_PENDING` |
| Auto-rule fires on ambiguous email | Status = `rule_conflict` in action_log, escalate |
| Email with attachments | Classify on subject + body; note attachment in task description |
| Manager picks conflict with AI | Render both; manager pick shown with `MANAGER'S PICK` badge |
| Duplicate email ingestion | Deduplicate on `external_id`; idempotent upsert |
| Email provider webhook fails | Fall back to polling every 2 minutes; log degraded state |

---

*Next step: See `docs/plans/2026-05-10-rm-workspace-phase1-plan.md` for implementation.*
