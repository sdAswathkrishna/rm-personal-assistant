import { useState, useEffect } from 'react'
import api from '../services/api'

export function useBriefing() {
  const [stats, setStats] = useState(null)
  const [priorities, setPriorities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    Promise.all([
      api.get('/briefing/stats'),
      api.get('/briefing/top-priorities')
    ]).then(([statsRes, priRes]) => {
      setStats(statsRes.data)
      setPriorities(priRes.data)
    }).catch(err => {
      setError(err.message)
    }).finally(() => setLoading(false))
  }, [])

  return { stats, priorities, loading, error }
}
