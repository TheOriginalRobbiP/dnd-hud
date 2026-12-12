import { useEffect, useState } from 'react'
import { useWebSocket } from '../../hooks/useWebSocket'
import { HealthSlots } from '../shared/HealthSlots'

export function DisplayScreen() {
  const params = new URLSearchParams(window.location.search)
  const slug = params.get('slug')
  const [campaignId, setCampaignId] = useState<string | undefined>(
    params.get('campaignId') ?? localStorage.getItem('hud:active_campaign_id') ?? undefined,
  )

  useEffect(() => {
    if (!slug) return
    fetch(`/api/campaigns/by-slug/${slug}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.id) setCampaignId(data.id)
      })
      .catch(() => {})
  }, [slug])

  const { state, connected } = useWebSocket({ role: 'display', campaignId })

  if (!state) {
    return (
      <div className="h-screen bg-black flex flex-col items-center justify-center font-hud text-hud-muted">
        <div className="text-xs tracking-widest mb-2">BORANT CORPORATION — DISPLAY FEED</div>
        <div className="animate-pulse">{connected ? 'AWAITING CAMPAIGN SIGNAL...' : 'CONNECTING TO STREAM...'}</div>
      </div>
    )
  }

  const crawlers = state.crawlers.filter((crawler) => crawler.isActive !== false)
  const latestRoll = state.rolls[state.rolls.length - 1]

  return (
    <div className="min-h-screen bg-black text-hud-text font-sans p-6 flex flex-col gap-6">
      <header className="flex items-end justify-between border-b border-hud-border pb-3">
        <div>
          <div className="font-hud text-[11px] text-hud-muted tracking-[0.3em]">BORANT CORPORATION — LIVE CRAWL</div>
          <div className="font-hud text-3xl text-hud-accent tracking-widest">{state.campaign?.name ?? 'THE HUD'}</div>
        </div>
        <div className="text-right font-hud">
          <div className="text-[11px] text-hud-muted tracking-widest">
            FLOOR {state.floor.floorNumber} — {state.floor.neighbourhoodName.toUpperCase()}
          </div>
          <div className={`text-xs tracking-widest ${state.floor.sessionActive ? 'text-green-400' : 'text-red-400'}`}>
            {state.floor.sessionActive ? '● SESSION ACTIVE' : '○ SESSION STOPPED'}
          </div>
          <div className="text-[11px] text-hud-muted mt-1">DAY {state.floor.dungeonDay} · HOUR {state.floor.dungeonHour}</div>
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {crawlers.length === 0 ? (
          <div className="col-span-full flex items-center justify-center font-hud text-hud-muted text-sm">
            NO CRAWLERS REGISTERED
          </div>
        ) : (
          crawlers.map((crawler) => {
            const remaining = crawler.health.filter((slot) => !slot.marked).length
            return (
              <div key={crawler.id} className="border border-hud-border bg-hud-panel p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-hud text-xl text-hud-accent tracking-widest uppercase truncate">{crawler.crawlerName}</div>
                    <div className="font-hud text-[11px] text-hud-muted truncate">
                      LVL {crawler.level} {crawler.className || 'CRAWLER'} · {crawler.race || 'UNKNOWN'}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-hud text-xs text-yellow-400">★ {crawler.popularity}</div>
                    {!crawler.isAlive && <div className="font-hud text-[10px] text-red-500">☠ DEAD</div>}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-hud text-[10px] text-hud-muted mb-1">
                    <span>HEALTH BAR</span>
                    <span>{remaining}/{crawler.health.length}</span>
                  </div>
                  <HealthSlots health={crawler.health} showValues />
                </div>

                <div className="flex flex-wrap gap-1">
                  {crawler.conditions.length === 0 && <span className="font-hud text-[10px] text-hud-muted italic">No conditions</span>}
                  {crawler.conditions.map((condition) => (
                    <span
                      key={condition.id}
                      className={`font-hud text-[9px] border px-1.5 py-0.5 ${
                        condition.kind === 'buff' ? 'border-green-800 text-green-400' : 'border-red-900 text-red-400'
                      }`}
                    >
                      {condition.name}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-1 font-hud text-[10px] text-hud-muted">
                  <span>DR {crawler.dr}</span>
                  <span>MOVE {crawler.move}</span>
                  <span>MANA {crawler.currentMana}/{crawler.maxMana}</span>
                </div>
              </div>
            )
          })
        )}
      </main>

      <footer className="border-t border-hud-border pt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="border border-hud-border bg-hud-panel p-3">
          <div className="font-hud text-[10px] text-hud-muted tracking-widest mb-1">LATEST CHECK</div>
          {latestRoll ? (
            <div className="font-hud text-sm text-hud-text">
              {latestRoll.actor} — {latestRoll.label}: <span className="text-hud-accent">{latestRoll.total}</span> vs {latestRoll.difficulty} · {latestRoll.degree}
            </div>
          ) : (
            <div className="font-hud text-xs text-hud-muted italic">No checks yet.</div>
          )}
        </div>
        <div className="border border-hud-border bg-hud-panel p-3">
          <div className="font-hud text-[10px] text-hud-muted tracking-widest mb-1">SYSTEM LOG</div>
          <div className="font-mono text-[10px] text-hud-muted flex flex-col gap-0.5 max-h-20 overflow-hidden">
            {state.gmLog.slice(0, 3).map((entry, index) => (
              <div key={index} className="truncate">{entry}</div>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}
