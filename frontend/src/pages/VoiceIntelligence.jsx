import { useEffect, useState, useRef } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useVoiceAgent } from '../hooks/useVoiceAgent'
import { SkeletonLine } from '../components/common/Skeleton'
import Tag from '../components/common/Tag'
import api from '../services/api'

const MOCK_TRANSCRIPT = [
  { speaker: 'agent', text: 'Good morning, Mr. Mehta. I\'m calling regarding your ₹3.2 Cr sanction file.', ts: new Date(Date.now() - 120000).toISOString() },
  { speaker: 'user', text: 'Yes, I wanted to discuss the rate. The current offer seems a bit high.', ts: new Date(Date.now() - 90000).toISOString() },
  { speaker: 'agent', text: 'I understand. Your current pre-approved rate is 8.5%. Given your relationship history, I can escalate for a rate review.', ts: new Date(Date.now() - 60000).toISOString() },
  { speaker: 'user', text: 'That would be great. What\'s the earliest it can be resolved?', ts: new Date(Date.now() - 30000).toISOString() },
]

const CLIENT_CONTEXT = {
  'task-001': {
    name: 'Rajesh Mehta',
    company: 'Mehta Group',
    avatar: 'RM',
    relationship: 'Priority Client — 7 years',
    portfolio: '₹3.2 Cr pending sanction',
    lastContact: '3 days ago',
    sentiment: 'Cooling',
    sentimentColor: 'text-tag-risk',
    kycStatus: 'Complete',
    suggestions: [
      'Offer 8.3% rate with 30-day lock — within authority',
      'Escalate to credit committee if below 8.3%',
      'Propose EMI waiver for first 2 months to close today',
    ],
  },
  'task-002': {
    name: 'NPA Committee',
    company: 'Internal — Credit',
    avatar: 'NPA',
    relationship: 'Committee Review',
    portfolio: '4 cases | ₹8.7 Cr total exposure',
    lastContact: 'Today',
    sentiment: 'Neutral',
    sentimentColor: 'text-text-muted',
    kycStatus: 'N/A',
    suggestions: [
      'Cases #3 and #7 require your direct sign-off',
      'Case #3: recommend restructuring, strong repayment history',
      'Case #7: flag for legal — disputed collateral',
    ],
  },
  'task-003': {
    name: 'Internal Review',
    company: 'Q4 Portfolio Report',
    avatar: 'Q4',
    relationship: 'Compliance deadline: 17 May',
    portfolio: '12 active files reviewed',
    lastContact: 'Today',
    sentiment: 'On track',
    sentimentColor: 'text-tag-save',
    kycStatus: 'N/A',
    suggestions: [
      'Section 4.2 — override AI classification for Singhania file',
      'Section 6 — add judgement note on Patel restructuring',
      'Manager review scheduled: 14 May',
    ],
  },
  'task-004': {
    name: 'Pradeep Iyer',
    company: 'Iyer Family',
    avatar: 'PI',
    relationship: 'HNI Client — 4 years',
    portfolio: 'RD ₹45L maturing 25 May',
    lastContact: '2 weeks ago',
    sentiment: 'Warm',
    sentimentColor: 'text-tag-save',
    kycStatus: 'Complete',
    suggestions: [
      'Open with RD maturity — high intent signal',
      'Pitch conservative MF blend (60% debt / 40% equity)',
      'Avoid aggressive equity pitch — family risk profile',
    ],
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

function AgentStatusDot({ agentState, status }) {
  if (status === 'offline') return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-border-dim">
      <span className="w-1.5 h-1.5 rounded-full bg-text-muted" />
      <span className="text-[11px] text-text-muted">Voice agent offline — mock view</span>
    </div>
  )
  if (status === 'checking') return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-border-dim">
      <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
      <span className="text-[11px] text-text-muted">Connecting…</span>
    </div>
  )
  const stateMap = {
    idle: { color: 'bg-green-status', label: 'Live' },
    listening: { color: 'bg-tag-decision animate-pulse', label: 'Listening' },
    thinking: { color: 'bg-accent animate-pulse', label: 'Thinking' },
    speaking: { color: 'bg-accent', label: 'Speaking' },
  }
  const s = stateMap[agentState] || stateMap.idle
  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[rgba(61,138,94,0.08)] border border-[rgba(61,138,94,0.2)]">
      <span className={`w-1.5 h-1.5 rounded-full ${s.color}`} />
      <span className="text-[11px] text-tag-save font-semibold">{s.label}</span>
    </div>
  )
}

function TranscriptBubble({ entry }) {
  const isAgent = entry.speaker === 'agent'
  const time = new Date(entry.ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  return (
    <div className={`flex gap-2.5 ${isAgent ? '' : 'flex-row-reverse'}`}>
      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold flex-shrink-0 mt-0.5
        ${isAgent ? 'bg-accent-muted text-accent' : 'bg-white/[0.08] text-text-secondary'}`}>
        {isAgent ? 'AI' : 'C'}
      </div>
      <div className={`max-w-[75%] ${isAgent ? '' : 'items-end flex flex-col'}`}>
        <div className={`px-3 py-2 rounded-xl text-[12.5px] leading-relaxed
          ${isAgent
            ? 'bg-[rgba(194,125,62,0.08)] border border-[rgba(194,125,62,0.15)] text-text-secondary'
            : 'bg-white/[0.05] border border-border-dim text-text-secondary'
          }`}>
          {entry.text}
        </div>
        <span className="text-[10px] text-text-muted mt-1 px-1">{time}</span>
      </div>
    </div>
  )
}

export default function VoiceIntelligence() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const taskId = searchParams.get('taskId')

  const [task, setTask] = useState(null)
  const [taskLoading, setTaskLoading] = useState(true)
  const transcriptEndRef = useRef(null)

  const { status, transcript, agentState } = useVoiceAgent()

  const displayTranscript = status === 'online' && transcript.length > 0 ? transcript : MOCK_TRANSCRIPT
  const context = CLIENT_CONTEXT[taskId] || Object.values(CLIENT_CONTEXT)[0]

  useEffect(() => {
    if (!taskId) { setTaskLoading(false); return }
    api.get('/priority').then(res => {
      const found = res.data.tasks?.find(t => t.id === taskId)
      setTask(found || null)
    }).catch(() => {}).finally(() => setTaskLoading(false))
  }, [taskId])

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [displayTranscript])

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <div className="px-8 pt-8 pb-4 border-b border-border-dim flex-shrink-0 flex items-center justify-between">
        <div>
          <h1 className="font-serif text-[24px] font-normal leading-tight">
            {taskLoading ? '—' : task?.title || 'Voice Call'}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <AgentStatusDot agentState={agentState} status={status} />
          <button
            onClick={() => navigate('/priority')}
            className="text-[11px] text-text-muted hover:text-text-secondary transition-colors"
          >
            ← Back to stack
          </button>
        </div>
      </div>

      {/* Two-pane body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left — transcript */}
        <div className="flex-1 flex flex-col overflow-hidden border-r border-border-dim">
          <div className="px-5 py-3 border-b border-border-dim flex items-center gap-2 flex-shrink-0">
            <span className="text-[11px] font-semibold text-text-muted uppercase tracking-widest">Live Transcript</span>
            {status === 'offline' && (
              <span className="text-[10px] text-text-muted">(preview — connect voice agent to go live)</span>
            )}
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {displayTranscript.map((entry, i) => (
              <TranscriptBubble key={i} entry={entry} />
            ))}
            <div ref={transcriptEndRef} />
          </div>
        </div>

        {/* Right — client context */}
        <div className="w-[300px] flex-shrink-0 overflow-y-auto">
          {/* Client card */}
          <div className="px-5 py-4 border-b border-border-dim">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-accent-muted border border-accent/20 flex items-center justify-center text-[11px] font-bold text-accent flex-shrink-0">
                {context.avatar}
              </div>
              <div>
                <p className="text-[13px] font-semibold text-text-primary">{context.name}</p>
                <p className="text-[11px] text-text-muted">{context.company}</p>
              </div>
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-text-muted">Relationship</span>
                <span className="text-text-secondary">{context.relationship}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Portfolio</span>
                <span className="text-text-secondary text-right max-w-[160px]">{context.portfolio}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Last contact</span>
                <span className="text-text-secondary">{context.lastContact}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-muted">Sentiment</span>
                <span className={`font-semibold ${context.sentimentColor}`}>{context.sentiment}</span>
              </div>
              {context.kycStatus !== 'N/A' && (
                <div className="flex justify-between">
                  <span className="text-text-muted">KYC</span>
                  <span className="text-tag-save">{context.kycStatus}</span>
                </div>
              )}
            </div>
            {task?.why_tag && (
              <div className="mt-3">
                <Tag variant={task.why_tag}>{WHY_LABELS[task.why_tag] || task.why_tag}</Tag>
              </div>
            )}
          </div>

          {/* AI suggestions */}
          <div className="px-5 py-4">
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-3">AI Suggestions</p>
            <ul className="space-y-2.5">
              {context.suggestions.map((s, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-[5px] w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
                  <span className="text-[11.5px] text-text-secondary leading-snug">{s}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Sub-items from task */}
          {task?.sub_items?.length > 0 && (
            <div className="px-5 py-4 border-t border-border-dim">
              <p className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-3">Call Prep</p>
              <ul className="space-y-2">
                {task.sub_items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-[5px] w-1.5 h-1.5 rounded-full bg-green-status flex-shrink-0" />
                    <span className="text-[11.5px] text-tag-save leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
