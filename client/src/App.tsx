import { useState, useCallback, useEffect } from 'react'
import { useWebSocket } from './hooks/useWebSocket'
import { RoleSelector } from './components/shared/RoleSelector'
import { GMDashboard } from './components/gm/GMDashboard'
import { GMAuthGate } from './components/gm/GMAuthGate'
import { GMCampaignDashboard } from './components/gm/GMCampaignDashboard'
import { PlayerHUD } from './components/player/PlayerHUD'
import { ToastFeed } from './components/shared/ToastFeed'
import { DisplayScreen } from './components/display/DisplayScreen'
import { ThemeProvider } from './components/shared/ThemeProvider'
import { PinJoinScreen } from './components/shared/PinJoinScreen'
import type { UserRole, CheckRequest } from './types'
import type { DirectMessage } from './hooks/useWebSocket'
import type { Toast } from './components/shared/ToastFeed'

const isDisplayRoute =
  window.location.pathname === '/display' ||
  new URLSearchParams(window.location.search).get('display') === '1'

const ROLE_KEY = 'hud:role'
const TOKEN_KEY = 'hud:gm_token'
const CAMPAIGN_KEY = 'hud:active_campaign_id'

interface ParsedRoute {
  campaignSlug: string
  subView: 'spectator' | 'gm' | 'p'
  characterId?: string
}

function parsePath(): ParsedRoute | null {
  const parts = window.location.pathname.split('/').filter(Boolean)
  if (parts[0] === 'c' && parts[1]) {
    return {
      campaignSlug: parts[1],
      subView: (parts[2] as any) || 'spectator',
      characterId: parts[2] === 'p' ? parts[3] : undefined,
    }
  }
  return null
}

function App() {
  if (isDisplayRoute) return <DisplayScreen />

  const [route] = useState<ParsedRoute | null>(() => parsePath())

  const [role, setRole] = useState<UserRole | null>(() => {
    const parsed = parsePath()
    if (parsed && parsed.subView === 'p' && parsed.characterId) {
      return `player:${parsed.characterId}` as UserRole
    }
    if (parsed && parsed.subView === 'gm') return 'gm'
    return (localStorage.getItem(ROLE_KEY) as UserRole | null)
  })

  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY))
  const [activeCampaignId, setActiveCampaignId] = useState<string | null>(() => localStorage.getItem(CAMPAIGN_KEY))
  const [campaignInfo, setCampaignInfo] = useState<any | null>(null)
  const [resolvingCampaign, setResolvingCampaign] = useState(false)
  const [campaignError, setCampaignError] = useState<string | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [dmMessages, setDmMessages] = useState<DirectMessage[]>([])
  const [checkRequest, setCheckRequest] = useState<CheckRequest | null>(null)

  useEffect(() => {
    if (route?.campaignSlug) {
      setResolvingCampaign(true)
      setCampaignError(null)
      fetch(`/api/campaigns/by-slug/${route.campaignSlug}`)
        .then((res) => {
          if (!res.ok) throw new Error('Campaign module not found')
          return res.json()
        })
        .then((data) => {
          setCampaignInfo(data)
          setActiveCampaignId(data.id)
          localStorage.setItem(CAMPAIGN_KEY, data.id)
        })
        .catch((err) => setCampaignError(err.message || 'Error resolving campaign.'))
        .finally(() => setResolvingCampaign(false))
    } else {
      setCampaignInfo(null)
      if (role !== 'gm') {
        setActiveCampaignId(null)
        localStorage.removeItem(CAMPAIGN_KEY)
      }
    }
  }, [route?.campaignSlug, role])

  const onDM = useCallback((dm: DirectMessage) => setDmMessages((prev) => [...prev, dm]), [])
  const onDMRead = useCallback(() => setDmMessages((prev) => prev.map((m) => ({ ...m, read: true }))), [])
  const onAnnouncement = useCallback((label: string, text: string) => {
    setToasts((prev) => [...prev, { id: crypto.randomUUID(), label, text, ts: Date.now() }].slice(-3))
  }, [])
  const onSystemAlert = useCallback((text: string) => {
    setToasts((prev) => [...prev, { id: crypto.randomUUID(), label: 'SYSTEM', text, ts: Date.now() }].slice(-3))
  }, [])
  const onSound = useCallback((soundId: string) => {
    const audio = new Audio(`/audio/${soundId}.mp3`)
    audio.play().catch(() => {})
  }, [])
  const onCheckRequest = useCallback((request: CheckRequest) => setCheckRequest(request), [])

  const { state, connected, send, activeCrawlerIds } = useWebSocket({
    role: role ?? undefined,
    campaignId: activeCampaignId ?? undefined,
    token: token ?? undefined,
    onAnnouncement,
    onDirectMessage: onDM,
    onSystemAlert,
    onSound,
    onCheckRequest,
  })

  const dismissToast = useCallback((id: string) => setToasts((p) => p.filter((t) => t.id !== id)), [])

  const handleRoleSelect = useCallback((r: UserRole) => {
    localStorage.setItem(ROLE_KEY, r)
    setRole(r)
    if (campaignInfo?.slug) {
      if (r === 'gm') {
        window.history.pushState({}, '', `/c/${campaignInfo.slug}/gm`)
      } else if (r.startsWith('player:')) {
        const charId = r.replace('player:', '')
        window.history.pushState({}, '', `/c/${campaignInfo.slug}/p/${charId}`)
      }
    }
  }, [campaignInfo])

  const handleLoginSuccess = useCallback((_user: any, newToken: string) => {
    localStorage.setItem(TOKEN_KEY, newToken)
    setToken(newToken)
  }, [])

  const handleSelectCampaign = useCallback((campaign: { id: string; slug: string }) => {
    localStorage.setItem(CAMPAIGN_KEY, campaign.id)
    setActiveCampaignId(campaign.id)
    window.location.pathname = `/c/${campaign.slug}/gm`
  }, [])

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(CAMPAIGN_KEY)
    setToken(null)
    setActiveCampaignId(null)
    window.location.pathname = '/'
  }, [])

  const handleCrawlerCreated = useCallback(() => {
    send({ type: 'full_state_sync_request' })
  }, [send])

  const connBadge = (
    <div className={`fixed top-2 right-2 text-xs px-2 py-1 font-hud z-50 ${
      connected ? 'bg-green-950 text-green-400 border border-green-900' : 'bg-red-950 text-red-400 border border-red-900 animate-pulse'
    }`}>
      {connected ? '● ONLINE' : '● RECONNECTING'}
    </div>
  )

  if (role === 'gm') {
    if (!token) {
      return (
        <ThemeProvider campaign={campaignInfo}>
          <GMAuthGate
            onLoginSuccess={handleLoginSuccess}
            onBack={() => {
              localStorage.removeItem(ROLE_KEY)
              setRole(null)
              window.location.pathname = '/'
            }}
          />
        </ThemeProvider>
      )
    }

    if (!activeCampaignId || !route) {
      return (
        <ThemeProvider campaign={campaignInfo}>
          <GMCampaignDashboard token={token} onSelectCampaign={handleSelectCampaign} onLogout={handleLogout} />
        </ThemeProvider>
      )
    }
  }

  if (!route) {
    return (
      <ThemeProvider campaign={state?.campaign}>
        <PinJoinScreen
          onGoToGM={() => {
            localStorage.setItem(ROLE_KEY, 'gm')
            setRole('gm')
          }}
        />
      </ThemeProvider>
    )
  }

  if (resolvingCampaign) {
    return (
      <div className="h-screen bg-hud-bg flex flex-col items-center justify-center font-hud text-hud-muted animate-pulse">
        RESOLVING CAMPAIGN MODULE SYSTEMS...
      </div>
    )
  }

  if (campaignError) {
    return (
      <div className="h-screen bg-hud-bg flex flex-col items-center justify-center p-6 text-center">
        <div className="font-hud text-hp-low text-lg mb-2">SYSTEM ERROR: INVALID PORTAL</div>
        <div className="font-hud text-xs text-hud-muted mb-6 max-w-sm">
          No campaign matched slug "{route.campaignSlug}". The game PIN may be stale, or the campaign slug was renamed.
        </div>
        <button
          onClick={() => { window.location.pathname = '/' }}
          className="font-hud text-xs border border-hud-border hover:border-hud-accent hover:text-hud-accent px-4 py-2 transition-all"
        >
          ← EXIT TO MAIN ENTRYPOINT
        </button>
      </div>
    )
  }

  if (!role) {
    return (
      <ThemeProvider campaign={campaignInfo}>
        {connBadge}
        <RoleSelector
          crawlers={state?.crawlers ?? []}
          sessionActive={state?.floor?.sessionActive ?? false}
          onSelect={handleRoleSelect}
          onCrawlerCreated={handleCrawlerCreated}
          campaignId={campaignInfo?.id ?? state?.campaign?.id}
        />
      </ThemeProvider>
    )
  }

  if (role === 'gm') {
    if (!state) {
      return <div className="h-screen bg-hud-bg flex items-center justify-center font-hud text-hud-muted animate-pulse">SYNCING STATE...</div>
    }

    return (
      <ThemeProvider campaign={state?.campaign}>
        {connBadge}
        <GMDashboard
          state={state}
          send={send}
          activeCrawlerIds={activeCrawlerIds}
        />
        <div className="fixed bottom-2 right-2 z-50">
          <button
            onClick={() => {
              localStorage.removeItem(CAMPAIGN_KEY)
              setActiveCampaignId(null)
              window.location.pathname = '/'
            }}
            className="font-hud text-[10px] bg-hud-panel border border-hud-border text-hud-muted px-2 py-1 hover:text-hud-accent hover:border-hud-accent transition-colors"
          >
            ← LEAVE CAMPAIGN
          </button>
        </div>
        <ToastFeed toasts={toasts} onDismiss={dismissToast} />
      </ThemeProvider>
    )
  }

  const charId = role.replace('player:', '')
  const crawler = state?.crawlers.find((c) => c.id === charId)

  if (!state || !crawler) {
    return (
      <ThemeProvider campaign={campaignInfo}>
        {connBadge}
        <StreamConnecting
          onBack={() => {
            localStorage.removeItem(ROLE_KEY)
            setRole(null)
            window.location.pathname = `/c/${campaignInfo?.slug}`
          }}
        />
      </ThemeProvider>
    )
  }

  return (
    <ThemeProvider campaign={state?.campaign}>
      {connBadge}
      <PlayerHUD
        crawler={crawler}
        state={state}
        send={send}
        activeCrawlerIds={activeCrawlerIds}
        dmMessages={dmMessages}
        onDMRead={onDMRead}
        onDMEcho={onDM}
        checkRequest={checkRequest}
        onCheckRequestClose={() => setCheckRequest(null)}
      />
      <ToastFeed toasts={toasts} onDismiss={dismissToast} />
    </ThemeProvider>
  )
}

function StreamConnecting({ onBack }: { onBack: () => void }) {
  const [timedOut, setTimedOut] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), 8000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="h-screen bg-hud-bg flex flex-col items-center justify-center gap-4 px-6 text-center">
      {timedOut ? (
        <>
          <div className="font-hud text-hp-low font-bold tracking-widest">CRAWLER NOT FOUND IN THIS CAMPAIGN</div>
          <div className="font-hud text-xs text-hud-muted max-w-sm">
            This crawler is not in the active campaign state. It may belong to another campaign, or the session has not synced yet.
          </div>
          <button
            onClick={onBack}
            className="font-hud text-xs text-hud-muted border border-hud-border px-3 py-1 hover:border-hud-accent hover:text-hud-accent transition-colors"
          >
            ← BACK TO CRAWLER SELECT
          </button>
        </>
      ) : (
        <>
          <div className="font-hud text-hud-muted animate-pulse font-bold">CONNECTING TO STREAM SERVER...</div>
          <button
            onClick={onBack}
            className="font-hud text-xs text-hud-muted border border-hud-border px-3 py-1 hover:border-hud-accent hover:text-hud-accent transition-colors"
          >
            CHANGE CRAWLER
          </button>
        </>
      )}
    </div>
  )
}

export default App
