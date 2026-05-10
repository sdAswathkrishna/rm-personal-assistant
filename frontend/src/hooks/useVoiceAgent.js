import { useState, useEffect, useRef, useCallback } from 'react'

const VOICE_AGENT_URL = import.meta.env.VITE_VOICE_AGENT_URL || 'http://localhost:5005'
const WS_URL = VOICE_AGENT_URL.replace(/^http/, 'ws') + '/events'

export function useVoiceAgent() {
  const [status, setStatus] = useState('checking')  // 'checking' | 'online' | 'offline'
  const [transcript, setTranscript] = useState([])
  const [agentState, setAgentState] = useState('idle')  // 'idle' | 'thinking' | 'speaking' | 'listening'
  const wsRef = useRef(null)

  // Check if voice agent service is running
  useEffect(() => {
    fetch(`${VOICE_AGENT_URL}/status`)
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(() => setStatus('online'))
      .catch(() => setStatus('offline'))
  }, [])

  // Open WS connection when online
  useEffect(() => {
    if (status !== 'online') return

    const ws = new WebSocket(WS_URL)
    wsRef.current = ws

    ws.onmessage = (e) => {
      try {
        const event = JSON.parse(e.data)
        switch (event.type) {
          case 'transcript':
            setTranscript(prev => [...prev, {
              speaker: event.speaker,
              text: event.text,
              ts: event.ts || new Date().toISOString(),
            }])
            break
          case 'agent_thinking':
            setAgentState('thinking')
            break
          case 'agent_speaking':
            setAgentState('speaking')
            break
          case 'agent_done':
            setAgentState('listening')
            break
          case 'user_speaking':
            setAgentState('listening')
            break
          default:
            break
        }
      } catch {
        // ignore malformed messages
      }
    }

    ws.onclose = () => setAgentState('idle')

    return () => ws.close()
  }, [status])

  const dispatchAvatar = useCallback(async (meetingUrl, wsUrl, taskContext = {}) => {
    const res = await fetch(`${VOICE_AGENT_URL}/join-meeting`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        meetingUrl,
        wsUrl,
        prompt: taskContext.prompt || 'You are a helpful relationship manager assistant.',
        greeting: taskContext.greeting || 'Hello, I am joining on behalf of your relationship manager.',
        model: taskContext.model || 'aura-2-thalia-en',
      }),
    })
    if (!res.ok) throw new Error(`Dispatch failed: ${res.status}`)
    return res.json()
  }, [])

  return { status, transcript, agentState, dispatchAvatar }
}
