import { useState } from 'react'
import type { Crawler, UserRole } from '../../types'
import { CharacterWizard } from '../gm/CharacterWizard'
import { SavedCrawlerLibrary } from './SavedCrawlerLibrary'

interface RoleSelectorProps {
  crawlers: Crawler[]
  sessionActive: boolean
  onSelect: (role: UserRole) => void
  onCrawlerCreated?: () => void
  campaignId?: string
}

type Stage =
  | { type: 'home' }
  | { type: 'slot'; slot: number }
  | { type: 'wizard'; slot: number }
  | { type: 'library'; slot: number }
  | { type: 'occupied_slot'; slot: number; crawler: Crawler }

const SLOT_LABELS = ['PLAYER 1', 'PLAYER 2', 'PLAYER 3', 'PLAYER 4']

export function RoleSelector({ crawlers, sessionActive, onSelect, onCrawlerCreated, campaignId }: RoleSelectorProps) {
  const [stage, setStage] = useState<Stage>({ type: 'home' })
  const [saving, setSaving] = useState(false)

  // Player-side crawler actions are gated by the campaign PIN, not the GM token.
  const pinHeaders = (): Record<string, string> => {
    const pin = (campaignId ? localStorage.getItem(`hud:campaign_pin:${campaignId}`) : null)
      ?? localStorage.getItem('hud:campaign_pin')
    return pin ? { 'X-Campaign-Pin': pin } : {}
  }

  if (stage.type === 'wizard') {
    return (
      <CharacterWizard
        campaignId={campaignId}
        slot={stage.slot}
        onClose={() => setStage({ type: 'slot', slot: stage.slot })}
        onCreated={(created) => {
          onCrawlerCreated?.()
          if (created?.id) {
            onSelect(`player:${created.id}`)
          } else {
            setStage({ type: 'slot', slot: stage.slot })
          }
        }}
      />
    )
  }

  if (stage.type === 'library') {
    const handleSelectSaved = async (crawler: Crawler) => {
      if (saving) return
      setSaving(true)
      try {
        const res = await fetch(`/api/crawlers/${crawler.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', ...pinHeaders() },
          body: JSON.stringify({ slot: stage.slot, isActive: true }),
        })
        if (!res.ok) throw new Error('Failed to update slot')
        onCrawlerCreated?.()
        onSelect(`player:${crawler.id}`)
      } catch (e) {
        console.error(e)
        setSaving(false)
      }
    }

    return (
      <div className="min-h-screen bg-hud-bg flex items-center justify-center p-4">
        <SavedCrawlerLibrary
          crawlers={crawlers}
          onSelect={handleSelectSaved}
          onCancel={() => setStage({ type: 'slot', slot: stage.slot })}
        />
      </div>
    )
  }

  if (stage.type === 'occupied_slot') {
    const { slot, crawler } = stage

    const handleRetire = async () => {
      if (saving) return
      setSaving(true)
      try {
        const res = await fetch(`/api/crawlers/${crawler.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', ...pinHeaders() },
          body: JSON.stringify({ slot: null, isActive: false }),
        })
        if (!res.ok) throw new Error('Failed to retire')
        onCrawlerCreated?.()
        setSaving(false)
        setStage({ type: 'slot', slot })
      } catch {
        setSaving(false)
      }
    }

    const handleVaporize = async () => {
      if (saving) return
      if (!window.confirm(`Are you absolutely sure you want to VAPORIZE ${crawler.crawlerName}? This permanently deletes them from the Borant database!`)) return
      setSaving(true)
      try {
        const res = await fetch(`/api/crawlers/${crawler.id}`, { method: 'DELETE', headers: pinHeaders() })
        if (!res.ok) throw new Error('Failed to delete')
        onCrawlerCreated?.()
        setSaving(false)
        setStage({ type: 'slot', slot })
      } catch {
        setSaving(false)
      }
    }

    return (
      <div className="min-h-screen bg-hud-bg flex flex-col items-center justify-center p-8">
        <button
          onClick={() => setStage({ type: 'home' })}
          className="absolute top-6 left-6 font-hud text-hud-muted text-sm hover:text-hud-accent transition-colors"
        >
          ← BACK
        </button>

        <div className="w-full max-w-sm flex flex-col items-center gap-6">
          <div className="w-48 h-60 border-2 border-hud-accent overflow-hidden relative bg-hud-panel">
            {crawler.portrait ? (
              <img src={crawler.portrait} alt={crawler.crawlerName} className="w-full h-full object-cover object-top" />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-hud text-5xl text-hud-muted">?</div>
            )}
            {!crawler.isAlive && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <span className="text-4xl text-red-500 font-bold font-hud uppercase tracking-widest">☠ DEAD</span>
              </div>
            )}
          </div>

          <div className="text-center">
            <div className="font-hud text-xs text-hud-muted tracking-widest mb-1 uppercase">SLOT {slot} ACTIVE CRAWLER</div>
            <div className="font-hud text-2xl text-hud-accent tracking-widest">{crawler.crawlerName}</div>
            <div className="font-hud text-sm text-hud-muted mt-1 leading-none">{crawler.playerName}</div>
            <div className="font-hud text-[0.8125rem] text-hud-muted mt-2 uppercase opacity-60">
              HB {crawler.health.filter((slot) => !slot.marked).length}/{crawler.health.length} · MANA {crawler.currentMana}/{crawler.maxMana} · POP {crawler.popularity}
            </div>
          </div>

          <div className="w-full flex flex-col gap-3">
            <button
              onClick={() => onSelect(`player:${crawler.id}`)}
              className="w-full py-4 border border-hud-accent text-hud-accent bg-hud-panel font-hud tracking-widest text-sm hover:bg-hud-accent hover:text-hud-bg transition-colors"
            >
              🚀 RESUME CRAWL
            </button>

            <button
              onClick={handleRetire}
              disabled={saving}
              className="w-full py-3.5 border border-amber-950 text-amber-500 font-hud tracking-widest text-xs hover:bg-amber-950/20 hover:border-amber-800 transition-colors disabled:opacity-30 flex flex-col items-center justify-center gap-0.5"
            >
              <span>📁 RETIRE & ARCHIVE CRAWLER</span>
              <span className="text-[0.625rem] opacity-60">Saves to the crawler bank for future sessions</span>
            </button>

            <button
              onClick={handleVaporize}
              disabled={saving}
              className="w-full py-2.5 border border-red-950 text-red-500 font-hud tracking-widest text-xs hover:bg-red-950/20 hover:border-red-800 transition-colors disabled:opacity-30"
            >
              ☠ DISINTEGRATE / START FRESH
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (stage.type === 'slot') {
    const slot = stage.slot
    return (
      <div className="min-h-screen bg-hud-bg flex flex-col items-center justify-center p-6">
        <button
          onClick={() => setStage({ type: 'home' })}
          className="absolute top-6 left-6 font-hud text-hud-muted text-sm hover:text-hud-accent transition-colors"
        >
          ← BACK
        </button>

        <div className="mb-8 text-center">
          <div className="font-hud text-hud-muted text-xs tracking-widest mb-1">BORANT CORPORATION — CRAWLER REGISTRATION</div>
          <h2 className="font-hud text-2xl text-hud-accent tracking-widest">{SLOT_LABELS[slot - 1]}</h2>
          <p className="font-hud text-hud-muted text-sm mt-2 italic">"Choose how you enter the dungeon."</p>
        </div>

        <button
          onClick={() => setStage({ type: 'wizard', slot })}
          className="w-full max-w-lg py-4 border border-hud-accent text-hud-accent font-hud tracking-widest text-sm hover:bg-hud-accent hover:text-hud-bg transition-colors flex flex-col items-center gap-1 mb-6"
        >
          <span>⬡ CREATE YOUR OWN</span>
          <span className="text-xs text-hud-muted font-hud normal-case tracking-normal">
            Guided Level 10 crawler creation — Royal Court rules
          </span>
        </button>

        <div className="flex items-center gap-3 w-full max-w-lg mb-6">
          <div className="flex-1 h-px bg-hud-border" />
          <span className="font-hud text-hud-muted text-xs tracking-widest">OR</span>
          <div className="flex-1 h-px bg-hud-border" />
        </div>

        <button
          onClick={() => setStage({ type: 'library', slot })}
          className="w-full max-w-lg py-4 border border-amber-500/50 text-amber-500 font-hud tracking-widest text-sm hover:bg-amber-500 hover:text-hud-bg transition-colors flex flex-col items-center gap-1"
        >
          <span>📁 RECONSTRUCT ARCHIVED CRAWLER</span>
          <span className="text-xs text-hud-muted font-hud normal-case tracking-normal">
            Load an existing crawler from the soul bank
          </span>
        </button>

        <p className="font-hud text-hud-muted text-xs mt-10 opacity-40">
          Your choice remains private until you enter the dungeon.
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-hud-bg flex flex-col items-center justify-center p-8">
      <div className="mb-12 text-center">
        <h1 className="font-hud text-4xl text-hud-accent tracking-widest mb-2">THE HUD</h1>
        <p className="font-hud text-hud-muted text-base tracking-wider">DUNGEON CRAWLER CARL — COMPANION SYSTEM v1.0</p>
        <p className="font-hud text-hud-muted text-sm mt-1 italic">The audience is watching. Choose your role.</p>
      </div>

      <button
        onClick={() => onSelect('gm')}
        className="w-full max-w-xs mb-4 py-4 border border-hud-accent bg-hud-panel text-hud-accent font-hud tracking-widest text-base sm:text-lg hover:bg-hud-accent hover:text-hud-bg transition-colors flex items-center justify-center gap-1 sm:gap-2"
      >
        <span>GAME MASTER</span>
        <span className="text-[0.6875rem] sm:text-xs border border-current px-1 py-0.5 leading-none flex items-center flex-shrink-0">🔒 GM</span>
      </button>

      <div className="w-full max-w-xs flex items-center gap-3 my-6">
        <div className="flex-1 h-px bg-hud-border" />
        <span className="font-hud text-hud-muted text-sm tracking-widest">OR</span>
        <div className="flex-1 h-px bg-hud-border" />
      </div>

      <div className="w-full max-w-xs flex flex-col gap-2">
        {SLOT_LABELS.map((label, i) => {
          const crawler = crawlers.find((c) => c.slot === i + 1)
          const isDisabled = !sessionActive
          return (
            <button
              key={i}
              onClick={() => {
                if (isDisabled) return
                if (crawler && crawler.isActive) {
                  setStage({ type: 'occupied_slot', slot: i + 1, crawler })
                } else {
                  setStage({ type: 'slot', slot: i + 1 })
                }
              }}
              disabled={isDisabled}
              className={`py-3 px-4 border font-hud text-left transition-colors flex flex-col ${
                isDisabled
                  ? 'border-hud-border text-hud-muted opacity-40 cursor-not-allowed'
                  : 'border-hud-border hover:border-hud-accent hover:text-hud-accent text-hud-text'
              } tracking-wider`}
            >
              <span>{label}</span>
              {crawler && crawler.isActive ? (
                <span className="text-xs text-hud-muted mt-1">{crawler.crawlerName} {!crawler.isAlive && '☠'}</span>
              ) : (
                <span className="text-xs text-hud-muted italic mt-1">VACANT</span>
              )}
            </button>
          )
        })}
        {!sessionActive && (
          <p className="font-hud text-xs text-hud-muted italic text-center mt-2 opacity-60">
            Waiting for GM to start the session...
          </p>
        )}
      </div>

      <p className="font-hud text-hud-muted text-sm mt-12 opacity-40">
        BORANT CORPORATION — SYNDICATE CRAWL v47.002.HUMAN
      </p>
    </div>
  )
}
