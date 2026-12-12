import { useState } from 'react'
import type { Character, UserRole } from '../../types'
import { CharacterWizard } from '../gm/CharacterWizard'
import { SavedCrawlerLibrary } from './SavedCrawlerLibrary'

interface RoleSelectorProps {
  characters: Character[]
  sessionActive: boolean
  onSelect: (role: UserRole) => void
  onCharacterCreated?: () => void
  campaignId?: string
}

type Stage =
  | { type: 'home' }
  | { type: 'slot'; slot: number }
  | { type: 'wizard'; slot: number }
  | { type: 'library'; slot: number }
  | { type: 'occupied_slot'; slot: number; character: Character }

const SLOT_LABELS = ['PLAYER 1', 'PLAYER 2', 'PLAYER 3', 'PLAYER 4']

export function RoleSelector({ characters, sessionActive, onSelect, onCharacterCreated, campaignId }: RoleSelectorProps) {
  const [stage, setStage] = useState<Stage>({ type: 'home' })
  const [saving, setSaving] = useState(false)

  // ── Wizard ───────────────────────────────────────────────────
  if (stage.type === 'wizard') {
    return (
      <CharacterWizard
        campaignId={campaignId}
        slot={stage.slot}
        onClose={() => setStage({ type: 'slot', slot: stage.slot })}
        onCreated={(created) => {
          onCharacterCreated?.()
          if (created?.id) {
            onSelect(`player:${created.id}`)
          } else {
            setStage({ type: 'slot', slot: stage.slot })
          }
        }}
      />
    )
  }

  // ── Library ───────────────────────────────────────────────────
  if (stage.type === 'library') {
    const handleSelectSaved = async (char: Character) => {
      if (saving) return
      setSaving(true)
      try {
        const res = await fetch(`/api/characters/${char.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slot: stage.slot, isActive: true })
        })
        if (!res.ok) throw new Error('Failed to update slot')
        onCharacterCreated?.()
        onSelect(`player:${char.id}`)
      } catch (e) {
        console.error(e)
        setSaving(false)
      }
    }

    return (
      <div className="min-h-screen bg-hud-bg flex items-center justify-center p-4">
        <SavedCrawlerLibrary
          characters={characters}
          onSelect={handleSelectSaved}
          onCancel={() => setStage({ type: 'slot', slot: stage.slot })}
        />
      </div>
    )
  }

  // ── Occupied Slot Confirmation Screen ────────────────────────
  if (stage.type === 'occupied_slot') {
    const { slot, character: char } = stage

    const handleRetire = async () => {
      if (saving) return
      setSaving(true)
      try {
        const res = await fetch(`/api/characters/${char.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slot: null, isActive: false })
        })
        if (!res.ok) throw new Error('Failed to retire')
        onCharacterCreated?.() // Refresh characters state
        setSaving(false)
        setStage({ type: 'slot', slot })
      } catch {
        setSaving(false)
      }
    }

    const handleVaporize = async () => {
      if (saving) return
      if (!window.confirm(`Are you absolutely sure you want to VAPORIZE ${char.crawlerName}? This permanently deletes them from the Borant database!`)) return
      setSaving(true)
      try {
        const res = await fetch(`/api/characters/${char.id}`, {
          method: 'DELETE',
        })
        if (!res.ok) throw new Error('Failed to delete')
        onCharacterCreated?.() // Refresh characters state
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
          {/* Portrait if available */}
          <div className="w-48 h-60 border-2 border-hud-accent overflow-hidden relative bg-hud-panel">
            {char.portrait ? (
              <img src={char.portrait} alt={char.crawlerName} className="w-full h-full object-cover object-top" />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-hud text-5xl text-hud-muted">?</div>
            )}
            {!char.isAlive && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                <span className="text-4xl text-red-500 font-bold font-hud uppercase tracking-widest">☠ DEAD</span>
              </div>
            )}
          </div>

          {/* Identity */}
          <div className="text-center">
            <div className="font-hud text-xs text-hud-muted tracking-widest mb-1 uppercase">SLOT {slot} ACTIVE CRAWLER</div>
            <div className="font-hud text-2xl text-hud-accent tracking-widest">{char.crawlerName}</div>
            <div className="font-hud text-sm text-hud-muted mt-1 leading-none">{char.playerName}</div>
            <div className="font-hud text-[11px] text-hud-muted mt-2 uppercase opacity-60">
              HP {char.hp}/{char.maxHp} · MP {char.mp}/{char.maxMp} · 👁 {char.class ? char.viewerCount.toLocaleString() : '0'}
            </div>
          </div>

          <div className="w-full flex flex-col gap-3">
            <button
              onClick={() => onSelect(`player:${char.id}`)}
              className="w-full py-4 border border-hud-accent text-hud-accent bg-hud-panel font-hud tracking-widest text-sm
                         hover:bg-hud-accent hover:text-hud-bg transition-colors"
            >
              🚀 RESUME CRAWL
            </button>

            <button
              onClick={handleRetire}
              disabled={saving}
              className="w-full py-3.5 border border-amber-950 text-amber-500 font-hud tracking-widest text-xs
                         hover:bg-amber-950/20 hover:border-amber-800 transition-colors disabled:opacity-30 flex flex-col items-center justify-center gap-0.5"
            >
              <span>📁 RETIRE & ARCHIVE CRAWLER</span>
              <span className="text-[8px] opacity-60">Saves to library bank for future sessions</span>
            </button>

            <button
              onClick={handleVaporize}
              disabled={saving}
              className="w-full py-2.5 border border-red-950 text-red-500 font-hud tracking-widest text-[10px]
                         hover:bg-red-950/20 hover:border-red-800 transition-colors disabled:opacity-30"
            >
              ☠ DISINTEGRATE / START FRESH
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Slot choice screen ───────────────────────────────────────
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

        {/* Create your own — official Level 10 crawler */}
        <button
          onClick={() => setStage({ type: 'wizard', slot })}
          className="w-full max-w-lg py-4 border border-hud-accent text-hud-accent font-hud tracking-widest text-sm
                     hover:bg-hud-accent hover:text-hud-bg transition-colors flex flex-col items-center gap-1 mb-6"
        >
          <span>⬡ CREATE YOUR OWN</span>
          <span className="text-xs text-hud-muted font-hud normal-case tracking-normal group-hover:text-hud-bg">
            Guided Level 10 crawler creation — Royal Court rules
          </span>
        </button>

        {/* Divider */}
        <div className="flex items-center gap-3 w-full max-w-lg mb-6">
          <div className="flex-1 h-px bg-hud-border" />
          <span className="font-hud text-hud-muted text-xs tracking-widest">OR</span>
          <div className="flex-1 h-px bg-hud-border" />
        </div>

        {/* Import Saved Crawler */}
        <button
          onClick={() => setStage({ type: 'library', slot })}
          className="w-full max-w-lg py-4 border border-amber-500/50 text-amber-500 font-hud tracking-widest text-sm
                     hover:bg-amber-500 hover:text-hud-bg transition-colors flex flex-col items-center gap-1"
        >
          <span>📁 RECONSTRUCT ARCHIVED CRAWLER</span>
          <span className="text-xs text-hud-muted font-hud normal-case tracking-normal group-hover:text-hud-bg">
            Load an existing crawler from the soul bank
          </span>
        </button>

        <p className="font-hud text-hud-muted text-xs mt-10 opacity-40">
          Your choice remains private until you enter the dungeon.
        </p>
      </div>
    )
  }

  // ── Home screen ──────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-hud-bg flex flex-col items-center justify-center p-8">
      <div className="mb-12 text-center">
        <h1 className="font-hud text-4xl text-hud-accent tracking-widest mb-2">THE HUD</h1>
        <p className="font-hud text-hud-muted text-base tracking-wider">DUNGEON CRAWLER CARL — COMPANION SYSTEM v1.0</p>
        <p className="font-hud text-hud-muted text-sm mt-1 italic">The audience is watching. Choose your role.</p>
      </div>

      <button
        onClick={() => onSelect('gm')}
        className="w-full max-w-xs mb-4 py-4 border border-hud-accent bg-hud-panel text-hud-accent font-hud tracking-widest text-base sm:text-lg
                   hover:bg-hud-accent hover:text-hud-bg transition-colors flex items-center justify-center gap-1 sm:gap-2"
      >
        <span>GAME MASTER</span>
        <span className="text-[9px] sm:text-[10px] border border-current px-1 py-0.5 leading-none flex items-center flex-shrink-0">🔒 GM</span>
      </button>

      <div className="w-full max-w-xs flex items-center gap-3 my-6">
        <div className="flex-1 h-px bg-hud-border" />
        <span className="font-hud text-hud-muted text-sm tracking-widest">OR</span>
        <div className="flex-1 h-px bg-hud-border" />
      </div>

      <div className="w-full max-w-xs flex flex-col gap-2">
        {SLOT_LABELS.map((label, i) => {
          const char = characters.find(c => c.slot === i + 1)
          const isDisabled = !sessionActive
          return (
            <button
              key={i}
              onClick={() => {
                if (isDisabled) return
                if (char && char.isActive) {
                  setStage({ type: 'occupied_slot', slot: i + 1, character: char })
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
              {char && char.isActive ? (
                <span className="text-xs text-hud-muted mt-1">{char.crawlerName} {!char.isAlive && '☠'}</span>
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
