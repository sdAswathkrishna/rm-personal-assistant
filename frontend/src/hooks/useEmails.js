import { useState, useEffect, useCallback } from 'react'
import api from '../services/api'

export function useEmails() {
  const [emails, setEmails] = useState([])
  const [selectedEmail, setSelectedEmail] = useState(null)
  const [draft, setDraft] = useState(null)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [error, setError] = useState(null)

  const selectEmail = useCallback((emailId) => {
    setDetailLoading(true)
    api.get(`/emails/${emailId}`).then(res => {
      setSelectedEmail(res.data.email)
      setDraft(res.data.draft)
    }).catch(err => setError(err.message)).finally(() => setDetailLoading(false))
  }, [])

  const fetchEmails = useCallback(() => {
    setLoading(true)
    api.get('/emails').then(res => {
      setEmails(res.data.emails)
      if (res.data.emails.length > 0) {
        selectEmail(res.data.emails[0].id)
      }
    }).catch(err => setError(err.message)).finally(() => setLoading(false))
  }, [selectEmail])

  useEffect(() => { fetchEmails() }, [fetchEmails])

  const sendDraft = useCallback(async (emailId) => {
    await api.post(`/emails/${emailId}/send-draft`)
    fetchEmails()
    selectEmail(emailId)
  }, [fetchEmails, selectEmail])

  const discardDraft = useCallback(async (emailId) => {
    await api.post(`/emails/${emailId}/discard-draft`)
    fetchEmails()
    selectEmail(emailId)
  }, [fetchEmails, selectEmail])

  return { emails, selectedEmail, draft, loading, detailLoading, error, selectEmail, sendDraft, discardDraft }
}
