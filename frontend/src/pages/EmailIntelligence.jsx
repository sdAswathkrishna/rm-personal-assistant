import { useEmails } from '../hooks/useEmails'
import { SkeletonLine } from '../components/common/Skeleton'
import Tag from '../components/common/Tag'
import Button from '../components/common/Button'

const STATUS_TAG_VARIANT = {
  escalated: 'risk',
  draft_ready: 'nba',
  auto_replied: 'auto',
  archived: 'auto',
  inbox: 'decision',
}

const STATUS_TAG_LABEL = {
  escalated: 'Escalated',
  draft_ready: 'Draft Ready',
  auto_replied: 'Auto-replied',
  archived: 'Auto-filed',
  inbox: 'Inbox',
}

function formatEmailTime(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  const now = new Date()
  const diffH = (now - d) / 3600000
  if (diffH < 24) {
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  }
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function EmailListItem({ email, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-3 border-b border-border-dim transition-colors
        ${isActive ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'}`}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-[12px] font-semibold text-text-primary truncate mr-2 max-w-[140px]">
          {email.sender}
        </span>
        <span className="text-[10px] text-text-muted flex-shrink-0">{formatEmailTime(email.received_at)}</span>
      </div>
      <p className="text-[11.5px] text-text-secondary truncate mb-1">{email.subject}</p>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-text-muted truncate flex-1">{email.preview || email.body?.slice(0, 60)}</p>
        {email.status && (
          <Tag variant={STATUS_TAG_VARIANT[email.status] || 'auto'} className="flex-shrink-0">
            {STATUS_TAG_LABEL[email.status] || email.status}
          </Tag>
        )}
      </div>
    </button>
  )
}

function DraftPane({ draft, email, onSend, onDiscard }) {
  if (!draft) {
    if (email?.status === 'auto_replied') {
      return (
        <div className="mt-6 px-4 py-3 rounded-lg bg-[rgba(61,138,94,0.08)] border border-[rgba(61,138,94,0.2)] text-tag-save text-[12px]">
          &#10003; Auto-replied using template
        </div>
      )
    }
    return null
  }

  if (draft.status === 'sent') {
    return (
      <div className="mt-6 px-4 py-3 rounded-lg bg-[rgba(61,138,94,0.08)] border border-[rgba(61,138,94,0.2)] text-tag-save text-[12px]">
        &#10003; Draft sent
      </div>
    )
  }

  if (draft.status === 'discarded') {
    return (
      <div className="mt-6 px-4 py-3 rounded-lg bg-[rgba(181,67,42,0.08)] border border-[rgba(181,67,42,0.2)] text-tag-risk text-[12px]">
        Draft discarded — escalated
      </div>
    )
  }

  if (draft.status === 'pending') {
    return (
      <div className="mt-6 rounded-lg border border-[rgba(194,125,62,0.25)] bg-[rgba(194,125,62,0.06)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[rgba(194,125,62,0.2)] flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
          <span className="text-[11px] font-semibold text-accent uppercase tracking-wider">
            AI Draft — Awaiting your approval
          </span>
        </div>
        <div className="px-4 py-4">
          <p className="text-[13px] text-text-secondary leading-relaxed whitespace-pre-wrap">{draft.draft_body}</p>
        </div>
        <div className="px-4 py-3 border-t border-[rgba(194,125,62,0.15)] flex items-center gap-2">
          <Button variant="primary" onClick={() => onSend(email.id)}>Send</Button>
          <Button variant="secondary" onClick={() => alert('Edit mode coming soon')}>Edit</Button>
          <Button variant="danger" onClick={() => onDiscard(email.id)}>Discard</Button>
        </div>
      </div>
    )
  }

  return null
}

export default function EmailIntelligence() {
  const { emails, selectedEmail, draft, loading, detailLoading, error, selectEmail, sendDraft, discardDraft } = useEmails()

  const totalEmails = emails.length
  const autoHandled = emails.filter(e => e.status === 'auto_replied' || e.status === 'archived').length
  const draftsWaiting = emails.filter(e => e.status === 'draft_ready').length

  return (
    <div className="h-screen flex flex-col">
      {/* Page header */}
      <div className="px-12 pt-10 pb-6 border-b border-border-dim flex-shrink-0">
        <h1 className="font-serif text-[38px] font-normal leading-tight mb-2">
          Inbox &mdash; <em className="italic text-text-secondary">classified &amp; drafted.</em>
        </h1>
        <p className="text-[13px] text-text-secondary">
          {totalEmails} emails.{' '}
          {autoHandled > 0 && <>{autoHandled} auto&#8209;handled. </>}
          {draftsWaiting > 0 && <>{draftsWaiting} draft{draftsWaiting !== 1 ? 's' : ''} awaiting your review.</>}
        </p>
      </div>

      {/* Error banner */}
      {error && (
        <div className="mx-12 mt-4 px-4 py-3 rounded-lg border border-[rgba(181,67,42,0.4)] bg-[rgba(181,67,42,0.08)] text-tag-risk text-[12px]">
          Failed to load emails: {error}
        </div>
      )}

      {/* Two-column layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: email list */}
        <div className="w-[290px] flex-shrink-0 border-r border-border-dim flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-border-dim flex-shrink-0">
            <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
              Inbox | {totalEmails}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-4 space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="space-y-2">
                    <SkeletonLine className="h-3 w-3/4" />
                    <SkeletonLine className="h-3 w-full" />
                    <SkeletonLine className="h-3 w-1/2" />
                  </div>
                ))}
              </div>
            ) : emails.length > 0 ? (
              emails.map(email => (
                <EmailListItem
                  key={email.id}
                  email={email}
                  isActive={selectedEmail?.id === email.id}
                  onClick={() => selectEmail(email.id)}
                />
              ))
            ) : (
              <div className="p-6 text-[12px] text-text-muted text-center">No emails found.</div>
            )}
          </div>
        </div>

        {/* Right: email detail */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {detailLoading ? (
            <div className="space-y-4">
              <SkeletonLine className="h-5 w-2/3" />
              <SkeletonLine className="h-3 w-1/3" />
              <div className="mt-6 space-y-2">
                {[...Array(6)].map((_, i) => <SkeletonLine key={i} className="h-3 w-full" />)}
              </div>
            </div>
          ) : selectedEmail ? (
            <div>
              {/* Subject */}
              <h2 className="text-[18px] font-semibold text-text-primary mb-2 leading-snug">
                {selectedEmail.subject}
              </h2>

              {/* From/To meta */}
              <div className="flex flex-wrap items-center gap-4 mb-6 text-[12px] text-text-muted">
                <span>
                  <span className="text-text-secondary font-medium">From:</span>{' '}
                  {selectedEmail.sender}
                  {selectedEmail.sender_email && ` <${selectedEmail.sender_email}>`}
                </span>
                {selectedEmail.received_at && (
                  <span className="ml-auto">{formatEmailTime(selectedEmail.received_at)}</span>
                )}
              </div>

              {/* Email body */}
              <div className="text-[13px] text-text-secondary leading-relaxed">
                {selectedEmail.body
                  ? selectedEmail.body.split('\n').map((line, i) => (
                      <p key={i} className={line === '' ? 'h-4' : 'mb-1'}>
                        {line}
                      </p>
                    ))
                  : <span className="text-text-muted">No message body.</span>
                }
              </div>

              {/* Draft pane */}
              <DraftPane
                draft={draft}
                email={selectedEmail}
                onSend={sendDraft}
                onDiscard={discardDraft}
              />
            </div>
          ) : !loading ? (
            <div className="flex items-center justify-center h-full text-[13px] text-text-muted">
              Select an email to view it here.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
