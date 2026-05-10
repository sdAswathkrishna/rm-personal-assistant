import { useNavigate } from 'react-router-dom'
import { usePriority } from '../hooks/usePriority'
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

const HOUR_HEIGHT = 80   // px per hour
const TIMELINE_START = 8  // 08:00
const TIMELINE_END = 18   // 18:00
const HOURS = Array.from({ length: TIMELINE_END - TIMELINE_START + 1 }, (_, i) => TIMELINE_START + i)

function getTopPx(isoString) {
  if (!isoString) return null
  const d = new Date(isoString)
  const hours = d.getHours() + d.getMinutes() / 60
  return (hours - TIMELINE_START) * HOUR_HEIGHT
}

function formatHour(h) {
  return `${String(h).padStart(2, '0')}:00`
}

function formatTime(isoString) {
  if (!isoString) return ''
  return new Date(isoString).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
}

function CurrentTimeLine() {
  const now = new Date()
  const hours = now.getHours() + now.getMinutes() / 60
  if (hours < TIMELINE_START || hours > TIMELINE_END) return null
  const top = (hours - TIMELINE_START) * HOUR_HEIGHT

  return (
    <div className="absolute left-0 right-0 pointer-events-none z-20" style={{ top }}>
      <div className="flex items-center gap-0">
        <div className="w-2 h-2 rounded-full bg-accent flex-shrink-0 -ml-1" />
        <div className="flex-1 h-px bg-accent opacity-60" />
      </div>
    </div>
  )
}

function TaskCard({ task, onClick }) {
  const isP1 = task.priority_rank === 1
  return (
    <button
      onClick={onClick}
      className={`absolute left-2 right-2 rounded-lg border px-3 py-2.5 text-left
        transition-all hover:scale-[1.01] hover:shadow-lg hover:z-30 z-10
        ${isP1
          ? 'bg-[rgba(181,67,42,0.08)] border-[rgba(181,67,42,0.35)] border-t-2 border-t-[#b5432a]'
          : 'bg-bg-card border-border-dim hover:bg-bg-card-hover'
        }`}
      style={{ minHeight: 56 }}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`text-[9px] font-bold uppercase tracking-widest flex-shrink-0 ${isP1 ? 'text-[#df7055]' : 'text-text-muted'}`}>
            P{task.priority_rank}
          </span>
          <span className="text-[12px] font-semibold text-text-primary leading-snug truncate">
            {task.title}
          </span>
        </div>
        {task.scheduled_at && (
          <span className="text-[10px] text-text-muted flex-shrink-0">{formatTime(task.scheduled_at)}</span>
        )}
      </div>
      <p className="text-[11px] text-text-secondary leading-relaxed line-clamp-2 mb-1.5">{task.description}</p>
      <div className="flex items-center justify-between">
        {task.why_tag && (
          <Tag variant={task.why_tag} className="text-[9px]">
            {WHY_LABELS[task.why_tag] || task.why_tag}
          </Tag>
        )}
        <span className="text-[10px] text-accent ml-auto">Open call &rarr;</span>
      </div>
    </button>
  )
}

function UnscheduledTask({ task, onClick }) {
  const isP1 = task.priority_rank === 1
  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-lg border px-3 py-2.5 mb-2 transition-colors hover:bg-bg-card-hover
        ${isP1 ? 'bg-[rgba(181,67,42,0.06)] border-[rgba(181,67,42,0.25)]' : 'bg-bg-card border-border-dim'}`}
    >
      <div className="flex items-center gap-2 mb-0.5">
        <span className={`text-[9px] font-bold uppercase tracking-widest ${isP1 ? 'text-[#df7055]' : 'text-text-muted'}`}>
          P{task.priority_rank}
        </span>
        <span className="text-[12px] font-semibold text-text-primary truncate">{task.title}</span>
        {task.why_tag && (
          <Tag variant={task.why_tag} className="text-[9px] ml-auto flex-shrink-0">
            {WHY_LABELS[task.why_tag] || task.why_tag}
          </Tag>
        )}
      </div>
      <p className="text-[11px] text-text-secondary truncate">{task.description}</p>
    </button>
  )
}

export default function PriorityStack() {
  const navigate = useNavigate()
  const { tasks, managerAligned, alignedCount, locked, loading, error, lockStack, markDone } = usePriority()

  const scheduled = tasks.filter(t => t.scheduled_at && getTopPx(t.scheduled_at) !== null &&
    getTopPx(t.scheduled_at) >= 0 && getTopPx(t.scheduled_at) <= (TIMELINE_END - TIMELINE_START) * HOUR_HEIGHT)
  const unscheduled = tasks.filter(t => !scheduled.includes(t))

  const calendarHeight = (TIMELINE_END - TIMELINE_START) * HOUR_HEIGHT

  return (
    <div className="px-12 py-10">
      {/* Header */}
      <h1 className="font-serif text-[38px] font-normal leading-tight mb-3">
        Today&apos;s stack &mdash;<br />
        <em className="italic text-text-secondary">ranked &amp; reasoned.</em>
      </h1>
      <p className="text-[14px] text-text-secondary mb-6 leading-relaxed">
        Priorities scored by deal value &times; urgency &times; sentiment risk. Click any task to open a voice call.
      </p>

      {/* Error banner */}
      {error && (
        <div className="mb-6 px-4 py-3 rounded-lg border border-[rgba(181,67,42,0.4)] bg-[rgba(181,67,42,0.08)] text-tag-risk text-[12px]">
          Failed to load priorities: {error}
        </div>
      )}

      {/* Action bar */}
      {!loading && (
        <div className="flex items-center gap-3 mb-8">
          <div className="flex items-center gap-2 px-4 py-2 rounded-full border border-accent bg-accent-muted text-[11px] font-semibold text-accent">
            <span className="text-[10px]">&#10003;</span>
            <span>Manager&apos;s Pick &mdash; Aligned {alignedCount}/{tasks.length}</span>
          </div>
          <button
            onClick={lockStack}
            disabled={locked}
            className={`flex items-center gap-2 px-4 py-2 rounded-full border text-[11px] font-semibold transition-colors
              ${locked
                ? 'border-green-status text-tag-save bg-[rgba(61,138,94,0.12)] cursor-default'
                : 'border-border-dim text-text-secondary hover:border-accent hover:text-accent'
              }`}
          >
            {locked ? '🔒 Locked' : '3 Taps to Lock'}
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-bg-card border border-border-dim rounded-lg px-4 py-3 space-y-2">
              <SkeletonLine className="h-3 w-1/3" />
              <SkeletonLine className="h-3 w-2/3" />
            </div>
          ))}
        </div>
      ) : tasks.length > 0 ? (
        <div className="flex gap-8">
          {/* Day Calendar */}
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-3">Day View</p>
            <div className="flex">
              {/* Hour axis */}
              <div className="w-14 flex-shrink-0 relative" style={{ height: calendarHeight }}>
                {HOURS.map(h => (
                  <div
                    key={h}
                    className="absolute left-0 right-0 flex items-center justify-end pr-2"
                    style={{ top: (h - TIMELINE_START) * HOUR_HEIGHT - 8 }}
                  >
                    <span className="text-[10px] text-text-muted tabular-nums">{formatHour(h)}</span>
                  </div>
                ))}
              </div>

              {/* Grid + tasks */}
              <div className="flex-1 relative border-l border-border-dim" style={{ height: calendarHeight }}>
                {/* Hour grid lines */}
                {HOURS.map(h => (
                  <div
                    key={h}
                    className="absolute left-0 right-0 border-t border-border-dim"
                    style={{ top: (h - TIMELINE_START) * HOUR_HEIGHT }}
                  />
                ))}

                {/* Half-hour faint lines */}
                {HOURS.slice(0, -1).map(h => (
                  <div
                    key={`${h}-half`}
                    className="absolute left-0 right-0 border-t border-white/[0.03]"
                    style={{ top: (h - TIMELINE_START) * HOUR_HEIGHT + HOUR_HEIGHT / 2 }}
                  />
                ))}

                {/* Current time indicator */}
                <CurrentTimeLine />

                {/* Task cards */}
                {scheduled.map(task => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onClick={() => navigate(`/voice-intelligence?taskId=${task.id}`)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Unscheduled tasks panel */}
          {unscheduled.length > 0 && (
            <div className="w-[220px] flex-shrink-0">
              <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-3">Unscheduled</p>
              {unscheduled.map(task => (
                <UnscheduledTask
                  key={task.id}
                  task={task}
                  onClick={() => navigate(`/voice-intelligence?taskId=${task.id}`)}
                />
              ))}
            </div>
          )}
        </div>
      ) : !error ? (
        <div className="text-[13px] text-text-muted py-8 text-center">
          No tasks in the priority stack right now.
        </div>
      ) : null}
    </div>
  )
}
