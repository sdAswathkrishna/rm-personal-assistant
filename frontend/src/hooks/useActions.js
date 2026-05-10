import { useState, useEffect, useCallback } from 'react'
import api from '../services/api'

export function useActions() {
  const [rules, setRules] = useState([])
  const [log, setLog] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.get('/actions/rules'), api.get('/actions/log')])
      .then(([rulesRes, logRes]) => {
        setRules(rulesRes.data.rules)
        setLog(logRes.data.logs)
      }).finally(() => setLoading(false))
  }, [])

  const toggleRule = useCallback(async (ruleId, enabled) => {
    setRules(prev => prev.map(r => r.id === ruleId ? { ...r, enabled } : r))
    await api.patch(`/actions/rules/${ruleId}`, { enabled })
  }, [])

  const addRule = useCallback(async (ruleData) => {
    const res = await api.post('/actions/rules', ruleData)
    setRules(prev => [...prev, res.data.rule])
  }, [])

  const deleteRule = useCallback(async (ruleId) => {
    await api.delete(`/actions/rules/${ruleId}`)
    setRules(prev => prev.filter(r => r.id !== ruleId))
  }, [])

  return { rules, log, loading, toggleRule, addRule, deleteRule }
}
