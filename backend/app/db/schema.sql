-- RM AI Workspace — Supabase Schema
-- Run this in the Supabase SQL editor to initialize the database.

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ============================================================
-- Table: profiles
-- Extended user info linked to Supabase auth.users
-- ============================================================
create table if not exists profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    name text not null,
    email text not null unique,
    email_provider text default 'mock',
    branch_code text,
    manager_id uuid references profiles(id),
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

alter table profiles enable row level security;

create policy "Users can view their own profile"
    on profiles for select
    using (auth.uid() = id);

create policy "Users can update their own profile"
    on profiles for update
    using (auth.uid() = id);

-- ============================================================
-- Table: emails
-- Stores ingested email messages per RM user
-- ============================================================
create table if not exists emails (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid not null references profiles(id) on delete cascade,
    external_id text,                          -- provider message ID (Graph, Gmail, etc.)
    sender text not null,
    sender_email text,
    subject text not null,
    body text not null,
    received_at timestamptz not null,
    classification text,                       -- intent label from LLM
    urgency_score float check (urgency_score >= 0 and urgency_score <= 1),
    complexity text check (complexity in ('simple', 'moderate', 'complex')),
    status text not null default 'inbox'
        check (status in ('inbox', 'auto_replied', 'draft_ready', 'escalated', 'archived')),
    draft_id uuid,                             -- FK to drafts set after insert
    created_at timestamptz default now()
);

alter table emails enable row level security;

create policy "Users see only their emails"
    on emails for all
    using (auth.uid() = user_id);

create index if not exists idx_emails_user_id on emails(user_id);
create index if not exists idx_emails_status on emails(status);
create index if not exists idx_emails_received_at on emails(received_at desc);

-- ============================================================
-- Table: drafts
-- AI-generated draft replies, linked to an email
-- ============================================================
create table if not exists drafts (
    id uuid primary key default uuid_generate_v4(),
    email_id uuid not null references emails(id) on delete cascade,
    draft_body text not null,
    model_used text,
    status text not null default 'pending'
        check (status in ('pending', 'sent', 'discarded', 'edited_sent')),
    created_at timestamptz default now()
);

alter table drafts enable row level security;

create policy "Users see drafts for their emails"
    on drafts for all
    using (
        exists (
            select 1 from emails
            where emails.id = drafts.email_id
            and emails.user_id = auth.uid()
        )
    );

-- Back-fill FK on emails after drafts table exists
alter table emails
    add constraint fk_emails_draft
    foreign key (draft_id) references drafts(id) on delete set null
    not valid;

-- ============================================================
-- Table: tasks
-- Priority stack items for each RM
-- ============================================================
create table if not exists tasks (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid not null references profiles(id) on delete cascade,
    title text not null,
    description text,
    priority_rank int not null default 99,
    why_tag text,                              -- e.g. NONLINEAR_RISK, DECISION_NOW, NBA
    score float check (score >= 0 and score <= 1),
    source_type text check (source_type in ('email', 'manual')),
    source_id text,                            -- email ID or other source reference
    scheduled_at timestamptz,
    status text not null default 'pending'
        check (status in ('pending', 'in_progress', 'done', 'deferred')),
    sub_items jsonb default '[]',
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

alter table tasks enable row level security;

create policy "Users see only their tasks"
    on tasks for all
    using (auth.uid() = user_id);

create index if not exists idx_tasks_user_id on tasks(user_id);
create index if not exists idx_tasks_priority_rank on tasks(user_id, priority_rank);

-- ============================================================
-- Table: auto_rules
-- RM-configurable automation rules
-- ============================================================
create table if not exists auto_rules (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid not null references profiles(id) on delete cascade,
    name text not null,
    description text,
    conditions_json jsonb not null default '{}',
    action text not null
        check (action in ('auto_reply', 'escalate', 'archive', 'draft_only')),
    template_key text,
    enabled boolean not null default true,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

alter table auto_rules enable row level security;

create policy "Users manage their own rules"
    on auto_rules for all
    using (auth.uid() = user_id);

create index if not exists idx_auto_rules_user_id on auto_rules(user_id);
create index if not exists idx_auto_rules_enabled on auto_rules(user_id, enabled);

-- ============================================================
-- Table: action_log
-- Immutable audit log of every automated action taken
-- ============================================================
create table if not exists action_log (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid not null references profiles(id) on delete cascade,
    rule_id uuid references auto_rules(id) on delete set null,
    email_id uuid references emails(id) on delete set null,
    email_sender text,
    email_subject text,
    action_taken text not null,
    status text not null
        check (status in ('executed', 'pending_approval', 'rule_conflict', 'failed')),
    notes text,
    executed_at timestamptz not null default now()
);

alter table action_log enable row level security;

create policy "Users view their own action log"
    on action_log for select
    using (auth.uid() = user_id);

create policy "Service role inserts action log"
    on action_log for insert
    with check (true);

create index if not exists idx_action_log_user_id on action_log(user_id);
create index if not exists idx_action_log_executed_at on action_log(user_id, executed_at desc);

-- ============================================================
-- Table: email_tokens
-- OAuth tokens for email provider connections
-- ============================================================
create table if not exists email_tokens (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid not null references profiles(id) on delete cascade unique,
    provider text not null check (provider in ('outlook', 'gmail', 'mock')),
    access_token text,
    refresh_token text,
    token_expires_at timestamptz,
    scopes text[],
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

alter table email_tokens enable row level security;

create policy "Users manage their own tokens"
    on email_tokens for all
    using (auth.uid() = user_id);
