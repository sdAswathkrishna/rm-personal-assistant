# RM AI Workspace — Phase 2 UX Plan

**Date:** 2026-05-10  
**Audience:** Priya Sharma, RM — IDFC First Bank  
**Status:** Draft  
**Predecessor:** `docs/plans/2026-05-10-rm-workspace-phase1-plan.md`

---

## Why This Exists — The RM Pain Map

Priya does not have a focus problem. She has a triage problem. Her day is a 9-hour stream of decisions ranging from trivial (confirm a meeting) to career-defining (₹7.8 Cr renewal with a sentiment-flagged client). Every tool she currently uses — email, calendar, CRM — treats all decisions as equally urgent. Her attention is governed by recency and volume, not value.

The five screens built in Phase 1 attack five specific nodes of that problem:

| Pain | Phase 1 screen |
|---|---|
| Starts day with no orientation | Morning Briefing — curated digest, auto-action log |
| 40–80 emails with no order | Email Intelligence — classified, drafted, auto-handled |
| No sense of the day's shape | Priority Stack — day calendar, AI-ranked tasks |
| 15–30 min call prep per client | Voice Intelligence — live transcript + client context |
| 40% of meetings are wasted time | Avatar Meetings — score every meeting, delegate low-value ones |

Phase 2 is not about adding more screens. It is about closing the gaps that make each existing screen incomplete — and adding the two cross-cutting capabilities the screens currently lack entirely: **CRM-free call note capture** and **compliance/sentiment visibility**.

---

## Screen-by-Screen Analysis

### 1. Morning Briefing

**What it does now:** Two-column layout. Left: AI-ranked vertical priority list with WHY tags and scheduled times. Right: categorised overnight auto-action log (Escalated / Drafts Ready / Auto-handled / AI Prepared) with expandable rules panel. Stats row at top (active files, overdue reviews, hot priorities, time saved).

**Gaps:**
- Stats cards show raw numbers with no trend delta. "8 overdue reviews" means nothing without knowing if it went up or down from yesterday. A `+2 since yesterday` indicator converts a number into a signal.
- Priority rows in the left column link to Priority Stack, not directly to Voice Intelligence. Clicking a P1 client should open a call-ready view in one tap.
- No sentiment surface. If Mehta Group's sentiment shifted from Warm → Cooling overnight, Morning Briefing is the right place to flag it — before Priya composes a single email.
- No compliance exposure summary. If a KYC expires today or an SLA window closes at 5pm, Priya learns about it when it becomes a problem, not at 9am.

---

### 2. Priority Stack (Day Calendar)

**What it does now:** Vertical day calendar (08:00–18:00, 80px/hr). Tasks positioned at scheduled time. Unscheduled tasks in right panel. Current time indicator. Click task → Voice Intelligence. Manager's Pick alignment badge and Lock action.

**Gaps:**
- After a call ends on Voice Intelligence, there is no way to mark the task done and return to the stack in one action. Navigation is one-directional.
- "3 Taps to Lock" has no tooltip, no counter, and no confirmation — invisible to new users.
- No duration awareness. A 45-min sanction call and a 15-min FD follow-up occupy the same visual height on the calendar.
- No "defer" gesture. Priya can mark tasks done but cannot push a task to tomorrow without a backend operation.

---

### 3. Email Intelligence

**What it does now:** Two-pane layout. Email list (left) with classification tags. Email detail + AI draft pane (right) with Send / Edit / Discard.

**Gaps:**
- **Edit is broken.** `alert('Edit mode coming soon')` is in production. This is a Phase 1 bug masquerading as a gap. Highest-priority fix in the codebase.
- No filter or search on the email list. At 40–80 emails, linear scroll is unusable.
- Draft pane shows no classification context — why was this email classified as `rate_query`? Priya cannot correct a misclassification she cannot see.
- No bulk confirmation for auto-replied emails. Priya has to click each auto-handled email individually to verify.

---

### 4. Voice Intelligence

**What it does now:** Two-pane layout. Live transcript (left, chat bubbles). Client context panel (right, 300px) with KYC, AI suggestions, call prep items. Online/offline agent status indicator. Falls back to mock transcript when agent is offline.

**Gaps:**
- **CLIENT_CONTEXT is hardcoded.** It is a static dictionary keyed by mock task IDs (`task-001` to `task-004`). When real tasks load, the context panel shows wrong client data. This is a correctness failure, not a gap.
- No post-call note capture. After every call, Priya is supposed to log a CRM note. An AI-generated summary with a one-click Save — delivered the moment the call ends — has a realistic chance of being used consistently. Without this, Voice Intelligence improves efficiency but does nothing for compliance standing or manager trust.
- Transcript is read-only. No way to flag a commitment ("I'll send the rate sheet by EOD") or highlight a client concern as a task.
- AI suggestions are static — loaded before the call, never updated as the conversation evolves.
- No "End Call" action. No terminal state, no handoff confirmation.

---

### 5. Avatar Meetings

**What it does now:** Grid of meeting cards with score rings (0–100), recommendation badges (YOU ATTEND / AVATAR ATTENDS / STANDBY), reason text, and a Dispatch Avatar button. On dispatch, a form modal shows with pre-filled agent greeting and context.

**Gaps:**
- After dispatch, the meeting card dims but there is no live status. Priya has no way to know whether the avatar joined, is in the waiting room, or failed. A status indicator (Joining / In Meeting / Completed / Failed) is required before this can be trusted.
- Meeting list is fully mocked. No calendar integration. The entire value of Avatar Meetings depends on real calendar data.
- No "override" action for STANDBY meetings. If Priya decides to attend a compliance training for political reasons, there is no way to cancel the avatar.
- Avatar briefing context is minimal. The dispatch prompt contains no client history, deal context, or constraints ("do not commit to rates below 8.3%"). This matters enormously for the quality of the avatar's performance.

---

## Phase 2 Priorities

### Priority 1 — Email draft inline edit mode *(1–2 days)*

**Why first:** This is a shipped bug on a screen used every day. An `alert()` in place of the core action breaks trust immediately. Fix: replace the "Edit" stub with an inline `<textarea>` pre-populated with the draft body. Add a "Send Edited" button that posts the modified text to the existing `POST /emails/{id}/send-draft` endpoint. No new APIs needed.

**Acceptance:** Priya can edit a draft, see her changes, and send the modified version. Email tag updates to "Sent."

---

### Priority 2 — Post-call note capture on Voice Intelligence *(2–3 days)*

**Why second:** CRM notes are never filled. An AI-generated call summary delivered the moment a call ends — with a single "Save Note" button — has a realistic chance of being used consistently. No feature changes compliance exposure and manager trust as directly.

**What to build:** An "End Call" button that (a) sends the full transcript to GPT-4o with a structured summary prompt, (b) renders a 4–5 line AI summary in a modal (client name, key points, commitments made, next steps, sentiment read), and (c) lets Priya edit and save in one click. Store as a `tasks` record with `source_type = 'call_note'`. Surface count in Morning Briefing stats.

**Acceptance:** After ending a call, Priya sees an editable AI summary and can save it in one click.

---

### Priority 3 — Client sentiment surface in Morning Briefing *(1–2 days)*

**Why third:** Sentiment shifts are the highest-value early signal in relationship banking. A client who was Warm last week and is Cooling today needs a different call script, a different offer, and more RM attention — and this is invisible until escalation.

**What to build:** A "Client Signals" section at the bottom of Morning Briefing. For any client where sentiment has changed since last interaction: "Mehta Group — Warm → Cooling. Last contact: 3 days ago. → Open call." Sentiment derived initially from email classification patterns (repeated escalation = cooling).

**Acceptance:** Morning Briefing shows a sentiment alert when signals are present. Alert links to a relevant task.

---

### Priority 4 — Email inbox filter + classification inspector *(1 day)*

**Why fourth:** At 40–80 emails, a flat list is unusable without filtering. The classification inspector addresses the trust gap — Priya cannot improve a rule she cannot see.

**What to build:** Filter bar above email list with quick-filter buttons: All / Needs Action / Auto-handled / Escalated. In the email detail pane, add a one-line classification footer: "Classified as: Rate Query · Confidence: 91% · Rule: Escalate rate queries." Add a thumbs-down misclassification flag.

**Acceptance:** Priya can filter to "Needs Action" in one click and see why an email was classified a specific way.

---

## Decision Log

**Calendar integration is Phase 3, not Phase 2.**  
MS Graph / Google Calendar OAuth, webhook setup, and backend plumbing make this a 2-week workstream. The dispatch UX must be working correctly with mock data before real calendar data would add value. Fix the form-to-dispatch flow and live status tracking first.

**CLIENT_CONTEXT hardcoding is documented debt, not a Phase 2 blocker.**  
Fixing it properly requires a client profile data model — either Salesforce integration (Phase 3) or a lightweight client table in Supabase. A partial fix creates more maintenance debt than the mock. Document the dependency explicitly. Fix in Phase 2 only if Salesforce timeline slips past Q3.

**Note capture ships before email filter.**  
Email filtering improves efficiency (linear gain). Note capture changes behaviour (compounding gain). An RM who captures call notes consistently has better compliance standing, better performance reviews, and a data asset that improves every other AI feature. The efficiency gain from inbox filtering is real but downstream of the behaviour change.

**Why the Morning Briefing redesign happened in Phase 1.5 rather than Phase 2.**  
The original Phase 1 Morning Briefing shipped two separate tabs: Morning Briefing (stats + priority grid) and Auto-actions (rule log). This was discovered to be the wrong mental model during the first UI review. The correct model — one unified morning view with priorities on the left and overnight automation on the right — was backported before Phase 2 began.

---

*Next step: Priority 1 (email edit mode) unblocks daily usage. Then Priority 2 (post-call notes) changes the product's value category from "efficiency tool" to "compliance and relationship asset."*
