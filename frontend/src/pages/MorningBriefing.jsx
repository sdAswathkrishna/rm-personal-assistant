import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBriefing } from '../hooks/useBriefing'
import { useActions } from '../hooks/useActions'
import { SkeletonLine } from '../components/common/Skeleton'
import Tag from '../components/common/Tag'

const WHY_LABELS = {
  NONLINEAR_RISK: 'Nonlinear Risk',
  DECISION_NOW: 'Decision-Now',
  RM_TIME_SAVED: '90m Saved',
  NBA: 'NBA',
  SLA_BREACH: 'SLA Breach',
  REVENUE_SIGNAL: 'Revenue Signal',
}

const ACTION_LABEL = {
  auto_reply: 'Auto',
  draft_only: 'Approval Required',
  escalate: 'Always Escalate',
  archive: 'Auto-archive',
}

const ACTION_STYLE = {
  auto_reply: 'text-tag-save',
  draft_only: 'text-accent',
  escalate: 'text-tag-risk',
  archive: 'text-tag-auto',
}

const CATEGORY_CONFIG = {
  escalated: {
    label: 'Needs your attention',
    dot: 'bg-tag-risk',
    border: 'border-[rgba(181,67,42,0.2)]',
    headerColor: 'text-tag-risk',
    bg: 'bg-[rgba(181,67,42,0.04)]',
  },
  drafts_ready: {
    label: 'Drafts awaiting review',
    dot: 'bg-accent',
    border: 'border-[rgba(194,125,62,0.2)]',
    headerColor: 'text-accent',
    bg: 'bg-[rgba(194,125,62,0.04)]',
  },
  auto_handled: {
    label: 'Auto-handled',
    dot: 'bg-tag-save',
    border: 'border-[rgba(61,138,94,0.2)]',
    headerColor: 'text-tag-save',
    bg: 'bg-[rgba(61,138,94,0.04)]',
  },
  ai_prepared: {
    label: 'AI prepared for you',
    dot: 'bg-tag-decision',
    border: 'border-[rgba(122,170,224,0.2)]',
    headerColor: 'text-tag-decision',
    bg: 'bg-[rgba(122,170,224,0.04)]',
  },
}

const CATEGORY_ORDER = ['escalated', 'drafts_ready', 'auto_handled', 'ai_prepared']


function deriveCategory(entry) {
  if (entry.category) return entry.category
  const at = (entry.action_taken || '').toLowerCase()
  if (at.includes('escalat')) return 'escalated'
  if (at.includes('draft') || entry.status === 'pending_approval') return 'drafts_ready'
  return 'auto_handled'
}

function formatTimeSaved(mins) {
  if (!mins && mins !== 0) return '—'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

function formatTime(isoString) {
  if (!isoString) return ''
  return new Date(isoString).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}


function StatCard({ label, value, accent = false }) {
  return (
    <div className="flex flex-col items-end">
      <span className={`text-[28px] font-semibold leading-none tabular-nums ${accent ? 'text-accent' : 'text-text-primary'}`}>
        {value}
      </span>
      <span className="text-[10px] text-text-muted uppercase tracking-widest mt-1.5 font-medium text-right">{label}</span>
    </div>
  )
}

function PriorityRow({ task, onClick }) {
  const isP1 = task.priority_rank === 1
  return (
    <button
      onClick={onClick}
      className="w-full text-left flex items-start gap-3 py-3.5 border-b border-border-dim last:border-0 hover:bg-white/[0.02] transition-colors rounded px-1 -mx-1"
    >
      <span className={`text-[10px] font-bold uppercase tracking-widest pt-[3px] w-5 flex-shrink-0 ${isP1 ? 'text-[#df7055]' : 'text-text-muted'}`}>
        P{task.priority_rank}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <h3 className="text-[13px] font-semibold text-text-primary leading-snug truncate">{task.title}</h3>
          {task.scheduled_at && (
            <span className="text-[11px] text-text-muted flex-shrink-0">{formatTime(task.scheduled_at)}</span>
          )}
        </div>
        <p className="text-[12px] text-text-secondary leading-relaxed line-clamp-2 mb-2">{task.description}</p>
        <div className="flex items-center justify-between gap-2">
          {task.why_tag && (
            <Tag variant={task.why_tag}>{WHY_LABELS[task.why_tag] || task.why_tag}</Tag>
          )}
          {task.sub_items?.length > 0 && (
            <span className="text-[10px] text-text-muted">{task.sub_items[0]}</span>
          )}
        </div>
      </div>
    </button>
  )
}


function ActionCategory({ category, entries }) {
  const cfg = CATEGORY_CONFIG[category]
  if (!cfg || entries.length === 0) return null

  return (
    <div className={`rounded-lg border ${cfg.border} ${cfg.bg} overflow-hidden mb-3`}>
      <div className="px-4 py-2.5 flex items-center gap-2">
        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${cfg.dot}`} />
        <span className={`text-[10px] font-bold uppercase tracking-widest ${cfg.headerColor}`}>
          {cfg.label}
        </span>
        <span className="text-[10px] text-text-muted ml-auto">{entries.length}</span>
      </div>
      <div className="px-4 pb-3 space-y-2">
        {entries.map((entry, i) => (
          <div key={entry.id || i} className="flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-[12px] text-text-secondary leading-snug">
                {entry.email_sender && (
                  <strong className="text-text-primary font-medium">{entry.email_sender} — </strong>
                )}
                {entry.action_taken}
              </p>
              {entry.email_subject && (
                <p className="text-[11px] text-text-muted truncate mt-0.5">{entry.email_subject}</p>
              )}
            </div>
            <span className="text-[10px] text-text-muted flex-shrink-0 mt-0.5">
              {entry.executed_at
                ? new Date(entry.executed_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function ToggleSwitch({ enabled, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className={`w-9 h-5 rounded-full relative flex-shrink-0 transition-colors ${enabled ? 'bg-green-status' : 'bg-white/10'}`}
      aria-label={enabled ? 'Disable rule' : 'Enable rule'}
    >
      <span className={`absolute top-[3px] w-[14px] h-[14px] bg-white rounded-full transition-all ${enabled ? 'right-[3px]' : 'left-[3px]'}`} />
    </button>
  )
}

export default function MorningBriefing() {
  const navigate = useNavigate()
  const { stats, priorities, loading, error } = useBriefing()
  const { rules, log, loading: actionsLoading, toggleRule } = useActions()
  const [showRules, setShowRules] = useState(false)

  const now = new Date()
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  const dateStr = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

  const grouped = {}
  for (const cat of CATEGORY_ORDER) grouped[cat] = []
  for (const entry of log) {
    const cat = deriveCategory(entry)
    if (grouped[cat]) grouped[cat].push(entry)
    else grouped['auto_handled'].push(entry)
  }

  const needsAttention = (grouped.escalated?.length || 0) + (grouped.drafts_ready?.length || 0)

  return (
    <div className="px-12 py-10">

      {/* Row 1: Greeting (left) + Stats (right) */}
      <div className="flex items-start justify-between gap-8 mb-3">
        <h1 className="font-serif text-[38px] font-normal leading-tight flex-shrink-0">
          Good morning, <em className="italic text-text-secondary">Priya.</em>
        </h1>

        {loading ? (
          <div className="flex items-center gap-10 pt-2 flex-shrink-0">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-2 flex flex-col items-end">
                <SkeletonLine className="h-7 w-10" />
                <SkeletonLine className="h-2 w-24" />
              </div>
            ))}
          </div>
        ) : stats ? (
          <div className="flex items-start gap-10 pt-2 flex-shrink-0">
            <StatCard label="Active Files" value={stats.active_files ?? '—'} />
            <StatCard label="Overdue Reviews" value={stats.overdue_reviews ?? '—'} />
            <StatCard label="Hot Priorities" value={stats.hot_priorities ?? '—'} accent />
            <StatCard label="Time Saved Today" value={formatTimeSaved(stats.time_saved_minutes)} />
          </div>
        ) : null}
      </div>

      {/* Row 2: Subtitle — left-aligned below greeting */}
      <p className="text-[13px] text-text-secondary leading-relaxed max-w-[520px] mb-8">
        Your day is ready. While you slept, AI handled the routine and prepared what needs your judgement.
        {needsAttention > 0 && (
          <> <strong className="text-accent">{needsAttention} item{needsAttention !== 1 ? 's' : ''}</strong> need your attention.</>
        )}
      </p>

      {/* Error banner */}
      {error && (
        <div className="mb-6 px-4 py-3 rounded-lg border border-[rgba(181,67,42,0.4)] bg-[rgba(181,67,42,0.08)] text-tag-risk text-[12px]">
          Failed to load briefing data: {error}
        </div>
      )}

      {/* Divider */}
      <div className="border-t border-border-dim mb-8" />

      {/* Two equal columns */}
      <div className="grid grid-cols-2 gap-8">

        {/* Left: Top priorities */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[11px] font-bold text-text-muted uppercase tracking-widest">
              Top priorities for today
            </h2>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-accent bg-accent-muted">
              <span className="text-[9px] text-accent font-bold">&#10003;</span>
              <span className="text-[9px] text-accent font-semibold">Manager&apos;s Pick</span>
            </div>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="border-b border-border-dim pb-4 space-y-1.5">
                  <SkeletonLine className="h-3 w-1/3" />
                  <SkeletonLine className="h-3 w-2/3" />
                  <SkeletonLine className="h-3 w-1/2" />
                </div>
              ))}
            </div>
          ) : priorities?.length > 0 ? (
            <div>
              {priorities.slice(0, 4).map(task => (
                <PriorityRow
                  key={task.id}
                  task={task}
                  onClick={() => navigate(`/voice-intelligence?taskId=${task.id}`)}
                />
              ))}
            </div>
          ) : !error ? (
            <div className="text-[13px] text-text-muted py-8">No priorities loaded yet.</div>
          ) : null}

          {!loading && priorities?.length > 0 && (
            <button
              onClick={() => navigate('/priority')}
              className="mt-4 text-[11px] text-accent hover:opacity-80 transition-opacity"
            >
              See full day stack &rarr;
            </button>
          )}
        </div>

        {/* Right: Handled while away */}
        <div id="autoactions" className="scroll-mt-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[11px] font-bold text-text-muted uppercase tracking-widest">
              Handled while you were away
            </h2>
            <button
              onClick={() => setShowRules(v => !v)}
              className="text-[10px] text-text-muted hover:text-accent transition-colors"
            >
              {showRules ? 'Hide' : 'Edit'} rules
            </button>
          </div>

          {/* Rules panel */}
          {showRules && (
            <div className="mb-4 bg-bg-card border border-border-dim rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-border-dim flex items-center justify-between">
                <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Execution Rules</span>
                <span className="text-[10px] text-text-muted">{rules.filter(r => r.enabled).length} active</span>
              </div>
              {actionsLoading ? (
                <div className="p-3 space-y-2">
                  {[...Array(3)].map((_, i) => <SkeletonLine key={i} className="h-3 w-full" />)}
                </div>
              ) : (
                <div className="divide-y divide-border-dim">
                  {rules.map(rule => (
                    <div key={rule.id} className={`px-4 py-2.5 flex items-center gap-3 ${!rule.enabled ? 'opacity-50' : ''}`}>
                      <ToggleSwitch enabled={rule.enabled} onToggle={() => toggleRule(rule.id, !rule.enabled)} />
                      <div className="flex-1 min-w-0">
                        <span className="text-[12px] font-semibold text-text-primary mr-2 leading-snug">{rule.name}</span>
                        <span className={`text-[10px] font-bold uppercase ${ACTION_STYLE[rule.action] || 'text-text-muted'}`}>
                          {ACTION_LABEL[rule.action] || rule.action}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {actionsLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="rounded-lg border border-border-dim p-4 space-y-2">
                  <SkeletonLine className="h-2.5 w-32" />
                  <SkeletonLine className="h-3 w-full" />
                  <SkeletonLine className="h-3 w-3/4" />
                </div>
              ))}
            </div>
          ) : log.length > 0 ? (
            <div>
              {CATEGORY_ORDER.map(cat => (
                <ActionCategory
                  key={cat}
                  category={cat}
                  entries={grouped[cat] || []}
                />
              ))}
            </div>
          ) : (
            <div className="py-6 text-[13px] text-text-muted text-center bg-bg-card border border-border-dim rounded-lg">
              No actions logged today yet.
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
