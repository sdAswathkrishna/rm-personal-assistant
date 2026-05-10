const variants = {
  risk: 'bg-[rgba(181,67,42,0.14)] text-tag-risk',
  decision: 'bg-[rgba(58,110,168,0.18)] text-tag-decision',
  save: 'bg-[rgba(61,138,94,0.18)] text-tag-save',
  nba: 'bg-[rgba(140,100,200,0.18)] text-tag-nba',
  auto: 'bg-white/[0.07] text-tag-auto',
  sla: 'bg-[rgba(220,170,50,0.18)] text-yellow-300',
  escalated: 'bg-[rgba(181,67,42,0.14)] text-tag-risk',
  draft_ready: 'bg-[rgba(140,100,200,0.18)] text-tag-nba',
  auto_replied: 'bg-white/[0.07] text-tag-auto',
  archived: 'bg-white/[0.04] text-text-muted',
  inbox: 'bg-[rgba(58,110,168,0.18)] text-tag-decision',
}

const WHY_VARIANTS = {
  NONLINEAR_RISK: 'risk',
  DECISION_NOW: 'decision',
  RM_TIME_SAVED: 'save',
  NBA: 'nba',
  SLA_BREACH: 'sla',
  REVENUE_SIGNAL: 'save',
}

export default function Tag({ variant, children, className = '' }) {
  const v = WHY_VARIANTS[variant] || (variants[variant] ? variant : 'auto')
  const cls = variants[v] || variants.auto
  return (
    <span className={`inline-block text-[9px] font-bold tracking-[0.07em] uppercase px-2 py-[3px] rounded ${cls} ${className}`}>
      {children}
    </span>
  )
}
