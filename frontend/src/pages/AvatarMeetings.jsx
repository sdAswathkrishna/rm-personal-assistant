import { useState } from 'react'
import { useVoiceAgent } from '../hooks/useVoiceAgent'
import Tag from '../components/common/Tag'
import Button from '../components/common/Button'

const MOCK_MEETINGS = [
  {
    id: 'meet-001',
    title: 'Singhania & Co. — Quarterly Review',
    time: '10:30',
    duration: '45 min',
    platform: 'Zoom',
    meetingUrl: 'https://zoom.us/j/example-001',
    score: 92,
    recommendation: 'YOU_ATTEND',
    reason: 'High-value decision: ₹7.8 Cr renewal. Client sentiment flagged as risk. Your presence required.',
    client: 'Arjun Singhania',
    tags: ['NONLINEAR_RISK', 'DECISION_NOW'],
    avatarContext: {
      greeting: 'Hello, I\'m joining on behalf of Priya Sharma from IDFC First Bank. She\'s monitoring this call closely.',
      instructions: 'This is a high-stakes renewal call. Do not commit to any rate or term changes. Take notes on client concerns and escalate if client threatens to move accounts.',
      model: 'aura-2-thalia-en',
    },
  },
  {
    id: 'meet-002',
    title: 'Patel Family — FD Renewal Pitch',
    time: '12:00',
    duration: '30 min',
    platform: 'Google Meet',
    meetingUrl: 'https://meet.google.com/example-002',
    score: 55,
    recommendation: 'AVATAR_ATTENDS',
    reason: 'Routine renewal. Script and tone tuned. Avatar can handle — escalates if client deviates.',
    client: 'Suresh Patel',
    tags: ['NBA'],
    avatarContext: {
      greeting: 'Good afternoon, Mr. Patel! I\'m joining on behalf of your relationship manager Priya. How are you doing today?',
      instructions: 'Pitch FD renewal at current rates. If client asks for higher rates, note down the request and say Priya will confirm by end of day. Do not promise anything beyond the current published rate.',
      model: 'aura-2-thalia-en',
    },
  },
  {
    id: 'meet-003',
    title: 'Internal — Compliance Training',
    time: '14:00',
    duration: '60 min',
    platform: 'Teams',
    meetingUrl: 'https://teams.microsoft.com/example-003',
    score: 18,
    recommendation: 'STANDBY',
    reason: 'Low RM value. Avatar joins to take notes and flag action items for you.',
    client: 'Internal',
    tags: ['RM_TIME_SAVED'],
    avatarContext: {
      greeting: 'Hello everyone, I\'m joining on behalf of Priya Sharma. She\'ll review the notes after the session.',
      instructions: 'Attend silently. Take structured notes on: action items, deadlines, and any compliance requirements that apply to Priya\'s client portfolio. Do not speak unless directly asked a question.',
      model: 'aura-2-thalia-en',
    },
  },
  {
    id: 'meet-004',
    title: 'Mehta Group — Follow-up on Sanction',
    time: '16:30',
    duration: '20 min',
    platform: 'Zoom',
    meetingUrl: 'https://zoom.us/j/example-004',
    score: 78,
    recommendation: 'YOU_ATTEND',
    reason: 'Rate negotiation follow-up. Relationship at inflection point.',
    client: 'Rajesh Mehta',
    tags: ['NONLINEAR_RISK'],
    avatarContext: {
      greeting: 'Good evening, Mr. Mehta. Priya asked me to follow up on the rate discussion from this morning.',
      instructions: 'Follow up on the rate query from this morning. You can offer 8.3% with 30-day lock as maximum concession. Do not go below 8.3%. If client insists, close the call and escalate to Priya immediately.',
      model: 'aura-2-thalia-en',
    },
  },
]

const RECOMMENDATION_CONFIG = {
  YOU_ATTEND: {
    label: 'YOU ATTEND',
    color: 'text-tag-risk',
    bg: 'bg-[rgba(181,67,42,0.08)]',
    border: 'border-[rgba(181,67,42,0.3)]',
    dot: 'bg-tag-risk',
  },
  AVATAR_ATTENDS: {
    label: 'AVATAR ATTENDS',
    color: 'text-accent',
    bg: 'bg-accent-muted',
    border: 'border-accent/30',
    dot: 'bg-accent',
  },
  STANDBY: {
    label: 'STANDBY',
    color: 'text-text-muted',
    bg: 'bg-white/[0.03]',
    border: 'border-border-dim',
    dot: 'bg-text-muted',
  },
}

const WHY_LABELS = {
  NONLINEAR_RISK: 'Nonlinear Risk',
  DECISION_NOW: 'Decision-Now',
  RM_TIME_SAVED: '90m Saved',
  NBA: 'NBA',
  SLA_BREACH: 'SLA Breach',
  REVENUE_SIGNAL: 'Revenue Signal',
}

const VOICE_MODELS = [
  { value: 'aura-2-thalia-en', label: 'Thalia (Female, Professional)' },
  { value: 'aura-2-orion-en', label: 'Orion (Male, Warm)' },
  { value: 'aura-2-luna-en', label: 'Luna (Female, Calm)' },
  { value: 'aura-2-asteria-en', label: 'Asteria (Female, Energetic)' },
]

function ScoreRing({ score }) {
  const r = 20
  const circ = 2 * Math.PI * r
  const filled = (score / 100) * circ
  const color = score >= 70 ? '#b5432a' : score >= 40 ? '#c27d3e' : '#505050'

  return (
    <div className="relative w-14 h-14 flex-shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 52 52">
        <circle cx="26" cy="26" r={r} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="4" />
        <circle cx="26" cy="26" r={r} fill="none" stroke={color} strokeWidth="4"
          strokeDasharray={`${filled} ${circ}`} strokeLinecap="round" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-[12px] font-bold text-text-primary">
        {score}
      </span>
    </div>
  )
}

function DispatchModal({ meeting, onClose, onConfirm, agentStatus }) {
  const [wsUrl, setWsUrl] = useState('')
  const [greeting, setGreeting] = useState(meeting.avatarContext.greeting)
  const [instructions, setInstructions] = useState(meeting.avatarContext.instructions)
  const [model, setModel] = useState(meeting.avatarContext.model)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    setSubmitting(true)
    await onConfirm({ wsUrl, greeting, instructions, model })
    setSubmitting(false)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="bg-bg-card border border-border-dim rounded-xl w-full max-w-[540px] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border-dim flex items-start justify-between">
          <div>
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">Dispatch Avatar</p>
            <h2 className="text-[15px] font-semibold text-text-primary leading-snug">{meeting.title}</h2>
            <p className="text-[11px] text-text-muted mt-0.5">{meeting.client} · {meeting.time} · {meeting.platform}</p>
          </div>
          <button onClick={onClose} className="text-text-muted hover:text-text-secondary text-[18px] leading-none mt-0.5">
            &times;
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4 max-h-[60vh] overflow-y-auto">
          {/* Meeting URL (read-only) */}
          <div>
            <label className="block text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1.5">
              Meeting URL
            </label>
            <div className="px-3 py-2 rounded bg-white/[0.03] border border-border-dim text-[12px] text-text-muted truncate">
              {meeting.meetingUrl}
            </div>
          </div>

          {/* WebSocket tunnel URL */}
          <div>
            <label className="block text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1.5">
              WebSocket Tunnel URL
              <span className="text-[10px] font-normal text-text-muted normal-case tracking-normal ml-2">
                (your ngrok or public WS endpoint)
              </span>
            </label>
            <input
              type="text"
              placeholder="wss://your-tunnel.ngrok.io"
              value={wsUrl}
              onChange={e => setWsUrl(e.target.value)}
              className="w-full px-3 py-2 rounded bg-white/[0.04] border border-border-dim text-[12px] text-text-primary placeholder-text-muted outline-none focus:border-accent transition-colors"
            />
            {agentStatus === 'offline' && (
              <p className="text-[10px] text-text-muted mt-1">Voice agent is offline — dispatch will be simulated.</p>
            )}
          </div>

          {/* Avatar greeting */}
          <div>
            <label className="block text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1.5">
              Opening Greeting
            </label>
            <textarea
              value={greeting}
              onChange={e => setGreeting(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 rounded bg-white/[0.04] border border-border-dim text-[12px] text-text-primary placeholder-text-muted outline-none focus:border-accent transition-colors resize-none leading-relaxed"
            />
          </div>

          {/* Agent instructions */}
          <div>
            <label className="block text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1.5">
              Agent Instructions &amp; Context
            </label>
            <textarea
              value={instructions}
              onChange={e => setInstructions(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 rounded bg-white/[0.04] border border-border-dim text-[12px] text-text-primary placeholder-text-muted outline-none focus:border-accent transition-colors resize-none leading-relaxed"
            />
          </div>

          {/* Voice model */}
          <div>
            <label className="block text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1.5">
              Voice Model
            </label>
            <select
              value={model}
              onChange={e => setModel(e.target.value)}
              className="w-full px-3 py-2 rounded bg-white/[0.04] border border-border-dim text-[12px] text-text-primary outline-none focus:border-accent transition-colors"
            >
              {VOICE_MODELS.map(m => (
                <option key={m.value} value={m.value} className="bg-bg-card">{m.label}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border-dim flex items-center gap-3">
          <Button variant="primary" onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Dispatching…' : 'Dispatch Avatar'}
          </Button>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <span className="ml-auto text-[10px] text-text-muted">
            Avatar will join within ~30 seconds
          </span>
        </div>
      </div>
    </div>
  )
}

function MeetingCard({ meeting, onDispatch, dispatched, dispatchedStatus }) {
  const cfg = RECOMMENDATION_CONFIG[meeting.recommendation]
  const isDispatched = dispatched

  return (
    <div className={`bg-bg-card border ${cfg.border} rounded-lg p-5 transition-colors ${isDispatched ? 'opacity-60' : 'hover:bg-bg-card-hover'}`}>
      {/* Top row */}
      <div className="flex items-start gap-4 mb-4">
        <ScoreRing score={meeting.score} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${cfg.color}`}>
              {cfg.label}
            </span>
            <span className="text-[10px] text-text-muted">{meeting.platform}</span>
          </div>
          <h3 className="text-[13.5px] font-semibold text-text-primary leading-snug mb-0.5">{meeting.title}</h3>
          <p className="text-[11px] text-text-muted">{meeting.client} · {meeting.time} · {meeting.duration}</p>
        </div>
      </div>

      {/* Reason */}
      <p className="text-[12px] text-text-secondary leading-relaxed mb-3">{meeting.reason}</p>

      {/* Tags */}
      <div className="flex flex-wrap gap-2 mb-4">
        {meeting.tags.map(tag => (
          <Tag key={tag} variant={tag}>{WHY_LABELS[tag] || tag}</Tag>
        ))}
      </div>

      {/* Action */}
      {isDispatched ? (
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-green-status animate-pulse" />
          <span className="text-[11px] text-tag-save font-semibold">
            {dispatchedStatus || 'Avatar dispatched — joining meeting'}
          </span>
        </div>
      ) : meeting.recommendation === 'YOU_ATTEND' ? (
        <div className="flex items-center gap-2">
          <div className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
          <span className="text-[11px] text-tag-risk font-semibold">Your attendance required</span>
        </div>
      ) : (
        <Button variant="primary" onClick={() => onDispatch(meeting)}>
          Dispatch Avatar
        </Button>
      )}
    </div>
  )
}

export default function AvatarMeetings() {
  const { status, dispatchAvatar } = useVoiceAgent()
  const [modalMeeting, setModalMeeting] = useState(null)
  const [dispatched, setDispatched] = useState({})
  const [error, setError] = useState(null)

  const totalMeetings = MOCK_MEETINGS.length
  const youAttendCount = MOCK_MEETINGS.filter(m => m.recommendation === 'YOU_ATTEND').length
  const avatarCount = MOCK_MEETINGS.filter(m => m.recommendation !== 'YOU_ATTEND').length

  const handleDispatch = async ({ wsUrl, greeting, instructions, model }) => {
    const meeting = modalMeeting
    setError(null)
    try {
      if (status === 'online' && wsUrl) {
        await dispatchAvatar(meeting.meetingUrl, wsUrl, {
          prompt: instructions,
          greeting,
          model,
        })
      }
      setDispatched(prev => ({ ...prev, [meeting.id]: 'Avatar dispatched — joining meeting' }))
      setModalMeeting(null)
    } catch (e) {
      setError(`Failed to dispatch avatar for "${meeting.title}": ${e.message}`)
      setModalMeeting(null)
    }
  }

  return (
    <div className="px-12 py-10 max-w-[1100px]">
      {/* Header */}
      <h1 className="font-serif text-[38px] font-normal leading-tight mb-3">
        Today&apos;s meetings &mdash;<br />
        <em className="italic text-text-secondary">scored &amp; routed.</em>
      </h1>
      <p className="text-[14px] text-text-secondary mb-2 leading-relaxed">
        {totalMeetings} meetings today. {youAttendCount} require your presence.{' '}
        {avatarCount > 0 && <>{avatarCount} can be handled or monitored by your avatar.</>}
      </p>

      {/* Service status */}
      <div className="mb-6 flex items-center gap-2">
        <span className={`w-1.5 h-1.5 rounded-full ${
          status === 'online' ? 'bg-green-status'
          : status === 'checking' ? 'bg-accent animate-pulse'
          : 'bg-text-muted'
        }`} />
        <span className="text-[11px] text-text-muted">
          {status === 'online' ? 'Voice agent online — avatars ready to dispatch'
            : status === 'checking' ? 'Checking voice agent…'
            : 'Voice agent offline — dispatch will be simulated'}
        </span>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-6 px-4 py-3 rounded-lg border border-[rgba(181,67,42,0.4)] bg-[rgba(181,67,42,0.08)] text-tag-risk text-[12px]">
          {error}
        </div>
      )}

      {/* Dispatched summary */}
      {Object.keys(dispatched).length > 0 && (
        <div className="mb-6 px-4 py-3 rounded-lg bg-[rgba(61,138,94,0.08)] border border-[rgba(61,138,94,0.2)] text-tag-save text-[12px]">
          &#10003; {Object.keys(dispatched).length} avatar{Object.keys(dispatched).length > 1 ? 's' : ''} dispatched — monitoring calls
        </div>
      )}

      {/* Meeting grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {MOCK_MEETINGS.map(meeting => (
          <MeetingCard
            key={meeting.id}
            meeting={meeting}
            onDispatch={m => setModalMeeting(m)}
            dispatched={!!dispatched[meeting.id]}
            dispatchedStatus={dispatched[meeting.id]}
          />
        ))}
      </div>

      {/* Dispatch modal */}
      {modalMeeting && (
        <DispatchModal
          meeting={modalMeeting}
          agentStatus={status}
          onClose={() => setModalMeeting(null)}
          onConfirm={handleDispatch}
        />
      )}
    </div>
  )
}
