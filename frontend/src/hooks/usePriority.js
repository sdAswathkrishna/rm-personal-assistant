import { useState, useEffect } from 'react'
import api from '../services/api'

export function usePriority() {
  const [tasks, setTasks] = useState([])
  const [managerAligned, setManagerAligned] = useState(false)
  const [alignedCount, setAlignedCount] = useState(0)
  const [locked, setLocked] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/priority').then(res => {
      setTasks(res.data.tasks)
      setManagerAligned(res.data.manager_aligned)
      setAlignedCount(res.data.aligned_count || res.data.tasks?.length || 0)
    }).catch(err => setError(err.message)).finally(() => setLoading(false))
  }, [])

  const lockStack = () => setLocked(true)

  const markDone = async (taskId) => {
    await api.patch(`/priority/${taskId}`, { status: 'done' })
    setTasks(prev => prev.filter(t => t.id !== taskId))
  }

  return { tasks, managerAligned, alignedCount, locked, loading, error, lockStack, markDone }
}
