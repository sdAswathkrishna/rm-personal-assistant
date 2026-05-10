import { useState } from 'react'
import { useActions } from '../hooks/useActions'
import { SkeletonLine } from '../components/common/Skeleton'
import Button from '../components/common/Button'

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

const LOG_DOT_COLOR = {
  executed: 'bg-tag-save',
  pending_approval: 'bg-accent',
  failed: 'bg-tag-risk',
}

function formatLogTime(isoString) {
  if (!isoString) return ''
  return new Date(isoString).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

function ToggleSwitch({ enabled, onToggle }) {
  return (
    <button
      onClick={onToggle}
      className={`w-9 h-5 rounded-full relative flex-shrink-0 transition-colors ${enabled ? 'bg-green-status' : 'bg-white/10'}`}
      aria-label={enabled ? 'Disable rule' : 'Enable rule'}
    >
      <span
        className={`absolute top-[3px] w-[14px] h-[14px] bg-white rounded-full transition-all ${enabled ? 'right-[3px]' : 'left-[3px]'}`}
      />
    </button>
  )
}

function RuleCard({ rule, onToggle }) {
  const isEnabled = rule.enabled
  const actionLabel = ACTION_LABEL[rule.action] || rule.action
  const actionStyle = ACTION_STYLE[rule.action] || 'text-text-muted'

  return (
    <div className={`bg-bg-card border border-border-dim rounded-lg px-5 py-4 flex items-center gap-4 transition-colors hover:bg-bg-card-hover ${!isEnabled ? 'opacity-60' : ''}`}>
      <ToggleSwitch enabled={isEnabled} onToggle={() => onToggle(rule.id, !isEnabled)} />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 mb-1">
          <span className="text-[13px] font-semibold text-text-primary">{rule.name}</span>
          <span className={`text-[10px] font-bold uppercase tracking-wider ${isEnabled ? actionStyle : 'text-text-muted'}`}>
            {isEnabled ? actionLabel : 'Paused'}
          </span>
        </div>
        {rule.description && (
          <p className="text-[12px] text-text-secondary leading-relaxed">{rule.description}</p>
        )}
        {rule.trigger && (
          <p className="text-[11px] text-text-muted mt-1">
            Trigger: <span className="text-text-secondary">{rule.trigger}</span>
          </p>
        )}
      </div>
    </div>
  )
}

function LogItem({ entry }) {
  const dotColor = LOG_DOT_COLOR[entry.status] || 'bg-text-muted'

  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-border-dim last:border-0">
      <span className={`mt-[5px] w-2 h-2 rounded-full flex-shrink-0 ${dotColor}`} />
      <div className="flex-1 min-w-0">
        <p className="text-[12.5px] text-text-secondary leading-snug">
          {entry.action_text ? (
            <span dangerouslySetInnerHTML={{ __html: entry.action_text }} />
          ) : (
            <>
              {entry.rule_name && (
                <strong className="text-text-primary font-semibold">{entry.rule_name}</strong>
              )}
              {entry.description && ` — ${entry.description}`}
              {entry.sender && (
                <> · <strong className="text-text-primary">{entry.sender}</strong></>
              )}
            </>
          )}
        </p>
        {entry.subject && (
          <p className="text-[11px] text-text-muted truncate mt-0.5">{entry.subject}</p>
        )}
      </div>
      <span className="text-[10px] text-text-muted flex-shrink-0 mt-[3px]">
        {formatLogTime(entry.executed_at || entry.created_at)}
      </span>
    </div>
  )
}

export default function AutoActions() {
  const { rules, log, loading, toggleRule, addRule } = useActions()
  const [showAddForm, setShowAddForm] = useState(false)
  const [newRuleName, setNewRuleName] = useState('')
  const [newRuleDesc, setNewRuleDesc] = useState('')
  const [addLoading, setAddLoading] = useState(false)

  const handleAddRule = async () => {
    if (!newRuleName.trim()) return
    setAddLoading(true)
    try {
      await addRule({ name: newRuleName.trim(), description: newRuleDesc.trim(), action: 'draft_only', enabled: true })
      setNewRuleName('')
      setNewRuleDesc('')
      setShowAddForm(false)
    } finally {
      setAddLoading(false)
    }
  }

  return (
    <div className="px-12 py-10 max-w-[900px]">

      {/* Header */}
      <h1 className="font-serif text-[38px] font-normal leading-tight mb-3">
        Auto-actions &mdash; <em className="italic text-text-secondary">running silently.</em>
      </h1>
      <p className="text-[14px] text-text-secondary mb-8 leading-relaxed">
        These rules run automatically in the background. Toggle to pause or resume any action.
      </p>

      {/* Execution Rules section */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[11px] font-bold text-text-muted uppercase tracking-widest">
          Execution Rules
        </h2>
        <Button variant="secondary" onClick={() => setShowAddForm(v => !v)}>
          + Add Rule
        </Button>
      </div>

      {/* Add Rule inline form */}
      {showAddForm && (
        <div className="mb-4 bg-bg-card border border-border-dim rounded-lg px-5 py-4 space-y-3">
          <p className="text-[12px] font-semibold text-text-primary">New Rule</p>
          <input
            type="text"
            placeholder="Rule name"
            value={newRuleName}
            onChange={e => setNewRuleName(e.target.value)}
            className="w-full bg-white/[0.04] border border-border-dim rounded px-3 py-2 text-[12px] text-text-primary placeholder-text-muted outline-none focus:border-accent transition-colors"
          />
          <input
            type="text"
            placeholder="Description (optional)"
            value={newRuleDesc}
            onChange={e => setNewRuleDesc(e.target.value)}
            className="w-full bg-white/[0.04] border border-border-dim rounded px-3 py-2 text-[12px] text-text-primary placeholder-text-muted outline-none focus:border-accent transition-colors"
          />
          <div className="flex items-center gap-2">
            <Button variant="primary" onClick={handleAddRule} disabled={addLoading || !newRuleName.trim()}>
              {addLoading ? 'Adding...' : 'Add Rule'}
            </Button>
            <Button variant="secondary" onClick={() => setShowAddForm(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Rules list */}
      {loading ? (
        <div className="space-y-3 mb-10">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-bg-card border border-border-dim rounded-lg px-5 py-4 flex items-center gap-4">
              <div className="w-9 h-5 bg-white/[0.05] rounded-full animate-pulse" />
              <div className="flex-1 space-y-2">
                <SkeletonLine className="h-3 w-40" />
                <SkeletonLine className="h-3 w-64" />
              </div>
            </div>
          ))}
        </div>
      ) : rules.length > 0 ? (
        <div className="space-y-2 mb-10">
          {rules.map(rule => (
            <RuleCard key={rule.id} rule={rule} onToggle={toggleRule} />
          ))}
        </div>
      ) : (
        <div className="mb-10 py-8 text-[13px] text-text-muted text-center">
          No rules configured yet. Add your first rule above.
        </div>
      )}

      {/* Action Log section */}
      <div className="mb-4">
        <h2 className="text-[11px] font-bold text-text-muted uppercase tracking-widest mb-4">
          Today&apos;s Action Log
        </h2>

        {loading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2">
                <div className="w-2 h-2 rounded-full bg-white/[0.05] animate-pulse" />
                <SkeletonLine className="h-3 flex-1" />
                <SkeletonLine className="h-3 w-12" />
              </div>
            ))}
          </div>
        ) : log.length > 0 ? (
          <div className="bg-bg-card border border-border-dim rounded-lg px-5 py-2">
            {log.map((entry, i) => (
              <LogItem key={entry.id || i} entry={entry} />
            ))}
          </div>
        ) : (
          <div className="py-6 text-[13px] text-text-muted text-center bg-bg-card border border-border-dim rounded-lg">
            No actions logged today yet.
          </div>
        )}
      </div>
    </div>
  )
}
