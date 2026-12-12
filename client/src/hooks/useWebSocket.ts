import { useEffect, useRef, useCallback, useState } from 'react'
import type { WSMessage, AppState, UserRole, CheckRequest } from '../types'

const WS_URL = `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`
const RECONNECT_MS = 2000

export interface DirectMessage {
  fromCharId: string | 'gm'
  fromName: string
  toCharId: string
  text: string
  timestamp: number
  read: boolean
}

interface UseWebSocketOptions {
  role?: UserRole
  campaignId?: string
  token?: string
  onAnnouncement?: (label: string, text: string) => void
  onDirectMessage?: (dm: DirectMessage) => void
  onSystemAlert?: (text: string) => void
  onSound?: (soundId: string) => void
  onCheckRequest?: (request: CheckRequest) => void
}

export function useWebSocket({
  role,
  campaignId,
  token,
  onAnnouncement,
  onDirectMessage,
  onSystemAlert,
  onSound,
  onCheckRequest,
}: UseWebSocketOptions = {}) {
  const wsRef = useRef<WebSocket | null>(null)
  const [state, setState] = useState<AppState | null>(null)
  const [connected, setConnected] = useState(false)
  const [activeCrawlerIds, setActiveCrawlerIds] = useState<string[]>([])

  const announcementRef = useRef(onAnnouncement)
  const dmRef = useRef(onDirectMessage)
  const alertRef = useRef(onSystemAlert)
  const soundRef = useRef(onSound)
  const checkRequestRef = useRef(onCheckRequest)
  const roleRef = useRef(role)
  const campaignIdRef = useRef(campaignId)
  const tokenRef = useRef(token)

  announcementRef.current = onAnnouncement
  dmRef.current = onDirectMessage
  alertRef.current = onSystemAlert
  soundRef.current = onSound
  checkRequestRef.current = onCheckRequest
  roleRef.current = role
  campaignIdRef.current = campaignId
  tokenRef.current = token

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    const wsUrlWithQuery = campaignIdRef.current
      ? `${WS_URL}?campaignId=${campaignIdRef.current}`
      : WS_URL

    const ws = new WebSocket(wsUrlWithQuery)
    wsRef.current = ws

    ws.onopen = () => {
      setConnected(true)
      if (roleRef.current) {
        ws.send(JSON.stringify({ type: 'register', role: roleRef.current, token: tokenRef.current }))
      }
    }

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data) as WSMessage
        switch (msg.type) {
          case 'full_state_sync':
            setState(msg.state)
            return
          case 'presence_sync':
            setActiveCrawlerIds(msg.activeCrawlerIds)
            return
          case 'pong':
            return
          case 'announcement':
            announcementRef.current?.(msg.label, msg.text)
            return
          case 'system_alert':
            alertRef.current?.(msg.text)
            return
          case 'direct_message':
            dmRef.current?.({ ...msg, read: false })
            return
          case 'play_sound':
            soundRef.current?.(msg.soundId)
            return
          case 'check_request':
            checkRequestRef.current?.(msg.request)
            return
          default:
            return
        }
      } catch (err) {
        console.error('[WS] Parse error:', err)
      }
    }

    ws.onclose = () => {
      setConnected(false)
      setTimeout(connect, RECONNECT_MS)
    }

    ws.onerror = () => ws.close()
  }, [])

  useEffect(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    connect()
    return () => {
      wsRef.current?.close()
    }
  }, [connect, campaignId])

  useEffect(() => {
    if (role && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'register', role, token }))
    }
  }, [role, token])

  const send = useCallback((msg: WSMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg))
    }
  }, [])

  return { state, connected, send, activeCrawlerIds }
}
