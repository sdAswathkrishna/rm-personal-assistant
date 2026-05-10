"""
Seed script — inserts mock data into Supabase for Phase 1 testing.
Run AFTER applying backend/app/db/schema.sql to your Supabase project.

Usage:
  cd rm-personal-assistant
  pip install supabase python-dotenv
  python scripts/seed_mock_data.py

Requires SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY in .env
"""

import os
import sys
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent.parent / ".env")

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
    print("ERROR: Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env first.")
    sys.exit(1)

from supabase import create_client

client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

MOCK_USER_ID = "mock-user-001"
MOCK_USER_EMAIL = "priya.sharma@idfcfirst.com"

EMAILS = [
    {
        "id": "email-001",
        "user_id": MOCK_USER_ID,
        "external_id": "ext-001",
        "sender": "rajan.mehta@mehtacorp.in",
        "subject": "Re: Loan sanction — urgent query",
        "body": "Hi Priya,\n\nWanted to follow up on the rate lock discussion from our last call. The committee meets tomorrow and I need to confirm the lock-in rate today. Is 8.4% still on the table, or has the floor shifted?\n\nPlease advise urgently.\n\nRegards,\nRajan Mehta",
        "received_at": "2026-05-10T09:12:00+00:00",
        "classification": "rate_query",
        "urgency_score": 0.92,
        "complexity": "moderate",
        "status": "escalated",
    },
    {
        "id": "email-002",
        "user_id": MOCK_USER_ID,
        "external_id": "ext-002",
        "sender": "sunita.kapoor@gmail.com",
        "subject": "Statement request for FY25",
        "body": "Hi Priya,\n\nCould you please send me the annual account statement for FY 2024–25? I need it for tax filing.\n\nThanks,\nSunita Kapoor",
        "received_at": "2026-05-10T08:45:00+00:00",
        "classification": "statement_request",
        "urgency_score": 0.2,
        "complexity": "simple",
        "status": "auto_replied",
    },
    {
        "id": "email-003",
        "user_id": MOCK_USER_ID,
        "external_id": "ext-003",
        "sender": "krishna.iyer@iyer.co.in",
        "subject": "FD renewal — interested in rates",
        "body": "Dear Priya,\n\nOur FD is maturing next month on 12 June. We are a family of 4 and would like to continue with IDFC First. Could you send us the current rates and any special offers?\n\nBest,\nK. Iyer",
        "received_at": "2026-05-10T08:22:00+00:00",
        "classification": "general_inquiry",
        "urgency_score": 0.45,
        "complexity": "simple",
        "status": "draft_ready",
    },
    {
        "id": "email-004",
        "user_id": MOCK_USER_ID,
        "external_id": "ext-004",
        "sender": "ops@idfcfirst.com",
        "subject": "Daily ops summary — 10 May",
        "body": "Automated daily branch operations summary for 10 May 2026.\n\nSee attached PDF for full report.",
        "received_at": "2026-05-10T07:55:00+00:00",
        "classification": "general_inquiry",
        "urgency_score": 0.05,
        "complexity": "simple",
        "status": "archived",
    },
    {
        "id": "email-005",
        "user_id": MOCK_USER_ID,
        "external_id": "ext-005",
        "sender": "alok.verma@vermatex.com",
        "subject": "KYC documents required — urgent",
        "body": "Dear Priya,\n\nAs discussed, I am attaching the updated KYC documents for the NPA regularization. Please confirm receipt and advise next steps.\n\nRegards,\nAlok Verma",
        "received_at": "2026-05-10T09:30:00+00:00",
        "classification": "urgent_client",
        "urgency_score": 0.75,
        "complexity": "moderate",
        "status": "draft_ready",
    },
    {
        "id": "email-006",
        "user_id": MOCK_USER_ID,
        "external_id": "ext-006",
        "sender": "harpreet.singh@singhco.in",
        "subject": "Portfolio review — meeting request",
        "body": "Hi Priya,\n\nI would like to schedule a portfolio review for this week. Could we meet on Thursday at 4 PM?\n\nBest regards,\nHarpreet Singh",
        "received_at": "2026-05-10T07:30:00+00:00",
        "classification": "meeting_request",
        "urgency_score": 0.35,
        "complexity": "simple",
        "status": "draft_ready",
    },
    {
        "id": "email-007",
        "user_id": MOCK_USER_ID,
        "external_id": "ext-007",
        "sender": "deepak.sharma@gmail.com",
        "subject": "Re: Meeting confirmation — 11 AM tomorrow",
        "body": "Hi Priya,\n\nConfirmed for 11 AM. Looking forward to it.\n\nDeepak",
        "received_at": "2026-05-10T08:10:00+00:00",
        "classification": "meeting_request",
        "urgency_score": 0.1,
        "complexity": "simple",
        "status": "auto_replied",
    },
]

DRAFTS = [
    {
        "id": "draft-001",
        "email_id": "email-001",
        "draft_body": "Dear Rajan,\n\nThank you for reaching out. I have noted your urgency and am checking the current rate position with our credit team. I will revert with a confirmed rate by 11:00 AM today.\n\nMeanwhile, please rest assured that your application is a priority on my desk.\n\nWarm regards,\nPriya Sharma",
        "model_used": "gpt-4o",
        "status": "pending",
    },
    {
        "id": "draft-002",
        "email_id": "email-003",
        "draft_body": "Dear Mr. Iyer,\n\nThank you for your continued trust in IDFC First Bank. We have a special family FD offer at 7.9% p.a. for tenors above 1 year — I believe this aligns well with your family's needs.\n\nI would love to schedule a brief call to walk you through the options. Would Tuesday at 3 PM work for you?\n\nWarm regards,\nPriya Sharma",
        "model_used": "gpt-4o",
        "status": "pending",
    },
    {
        "id": "draft-003",
        "email_id": "email-005",
        "draft_body": "Dear Alok,\n\nThank you for sending the KYC documents. I have received them and will review them today. I will update you on the next steps for the NPA regularization process by end of day.\n\nBest regards,\nPriya Sharma",
        "model_used": "gpt-4o",
        "status": "pending",
    },
    {
        "id": "draft-004",
        "email_id": "email-006",
        "draft_body": "Dear Harpreet,\n\nThank you for reaching out. I would be happy to schedule a portfolio review. Thursday at 4 PM works well for me. I will send you a calendar invite shortly.\n\nLooking forward to our discussion.\n\nBest regards,\nPriya Sharma",
        "model_used": "gpt-4o",
        "status": "pending",
    },
]

TASKS = [
    {
        "id": "task-001",
        "user_id": MOCK_USER_ID,
        "title": "Mehta Group — sanction call",
        "description": "₹3.2 Cr. Sentiment cooling. Lock-in rate question outstanding. Client flagged urgency this morning.",
        "priority_rank": 1,
        "why_tag": "NONLINEAR_RISK",
        "score": 0.91,
        "source_type": "email",
        "source_id": "email-001",
        "scheduled_at": "2026-05-10T09:30:00+00:00",
        "status": "pending",
    },
    {
        "id": "task-002",
        "user_id": MOCK_USER_ID,
        "title": "NPA Committee — your call",
        "description": "Score 92. 4 cases on the docket. 2 decisions require your sign-off today.",
        "priority_rank": 2,
        "why_tag": "DECISION_NOW",
        "score": 0.78,
        "source_type": "manual",
        "scheduled_at": "2026-05-10T11:00:00+00:00",
        "status": "pending",
    },
    {
        "id": "task-003",
        "user_id": MOCK_USER_ID,
        "title": "Q4 Prep — review & sign-off",
        "description": "Drafted. SF + Core Banking + Compliance. 2 sections need judgement before Manager review.",
        "priority_rank": 3,
        "why_tag": "RM_TIME_SAVED",
        "score": 0.65,
        "source_type": "manual",
        "scheduled_at": "2026-05-10T15:00:00+00:00",
        "status": "pending",
    },
    {
        "id": "task-004",
        "user_id": MOCK_USER_ID,
        "title": "Iyer family — wealth pitch",
        "description": "Conservative tone. RD maturing — high signal. Pitch script tone-tuned for family preference.",
        "priority_rank": 4,
        "why_tag": "NBA",
        "score": 0.52,
        "source_type": "email",
        "source_id": "email-003",
        "scheduled_at": "2026-05-10T16:00:00+00:00",
        "status": "pending",
    },
]

RULES = [
    {
        "id": "rule-001",
        "user_id": MOCK_USER_ID,
        "name": "Auto-reply: statement & balance requests",
        "description": "Simple document requests from known clients → reply with template BAL-STMT-01.",
        "conditions_json": {"intent": ["statement_request"], "complexity": ["simple"]},
        "action": "auto_reply",
        "template_key": "BAL-STMT-01",
        "enabled": True,
    },
    {
        "id": "rule-002",
        "user_id": MOCK_USER_ID,
        "name": "Auto-reply: meeting acknowledgements",
        "description": "Calendar invite confirmations from known clients → standard confirmation.",
        "conditions_json": {"intent": ["meeting_request"], "complexity": ["simple"]},
        "action": "auto_reply",
        "template_key": "MTG-CONFIRM-01",
        "enabled": True,
    },
    {
        "id": "rule-003",
        "user_id": MOCK_USER_ID,
        "name": "Draft only: rate enquiries",
        "description": "Rate and offer queries require human review before sending.",
        "conditions_json": {"intent": ["rate_query"]},
        "action": "draft_only",
        "enabled": False,
    },
    {
        "id": "rule-004",
        "user_id": MOCK_USER_ID,
        "name": "Escalate: legal & compliance keywords",
        "description": "Any email with legal flags or compliance keywords → always escalate.",
        "conditions_json": {"keywords": ["legal", "compliance", "npa", "approver", "audit"]},
        "action": "escalate",
        "enabled": False,
    },
]

ACTION_LOG = [
    {
        "id": "log-001",
        "user_id": MOCK_USER_ID,
        "email_id": "email-001",
        "action_taken": "Escalated — rate query",
        "status": "executed",
        "notes": "Rate query detected. Approval required before reply.",
        "executed_at": "2026-05-10T09:13:00+00:00",
    },
    {
        "id": "log-002",
        "user_id": MOCK_USER_ID,
        "rule_id": "rule-001",
        "email_id": "email-002",
        "action_taken": "Auto-replied using template BAL-STMT-01",
        "status": "executed",
        "executed_at": "2026-05-10T08:46:00+00:00",
    },
    {
        "id": "log-003",
        "user_id": MOCK_USER_ID,
        "email_id": "email-003",
        "action_taken": "Draft generated — awaiting approval",
        "status": "pending_approval",
        "notes": "FD renewal inquiry. Draft ready for review.",
        "executed_at": "2026-05-10T08:23:00+00:00",
    },
    {
        "id": "log-004",
        "user_id": MOCK_USER_ID,
        "rule_id": "rule-002",
        "email_id": "email-007",
        "action_taken": "Auto-replied — meeting confirmed",
        "status": "executed",
        "executed_at": "2026-05-10T08:11:00+00:00",
    },
    {
        "id": "log-005",
        "user_id": MOCK_USER_ID,
        "email_id": "email-004",
        "action_taken": "Auto-filed to Archive",
        "status": "executed",
        "notes": "Automated summary. Filed to Archive/Ops.",
        "executed_at": "2026-05-10T07:56:00+00:00",
    },
    {
        "id": "log-006",
        "user_id": MOCK_USER_ID,
        "email_id": "email-005",
        "action_taken": "Draft generated — awaiting approval",
        "status": "pending_approval",
        "notes": "KYC follow-up. Draft ready for review.",
        "executed_at": "2026-05-10T09:31:00+00:00",
    },
]


def seed_table(table: str, rows: list, label: str):
    print(f"Seeding {label}...", end=" ")
    try:
        result = client.table(table).upsert(rows).execute()
        print(f"✓ {len(rows)} rows")
    except Exception as e:
        print(f"✗ {e}")


if __name__ == "__main__":
    print("RM AI Workspace — Mock Data Seed")
    print("=" * 40)
    print("NOTE: This script requires a real Supabase project.")
    print("For local dev without Supabase, use USE_MOCK_DATA=true in .env instead.\n")

    seed_table("emails", EMAILS, "emails")
    seed_table("email_drafts", DRAFTS, "email drafts")
    seed_table("tasks", TASKS, "tasks")
    seed_table("auto_rules", RULES, "auto-action rules")
    seed_table("action_log", ACTION_LOG, "action log")

    print("\nDone. Switch USE_MOCK_DATA=false in .env to use this seeded data.")
