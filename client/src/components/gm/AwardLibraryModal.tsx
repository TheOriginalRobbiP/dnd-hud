import { useMemo, useState } from 'react'
import type { Crawler, LootTier, WSMessage } from '../../types'
import { LOOT_TIERS, LOOT_TIER_LABELS } from '../../shared/rules/loot'
import {
  ACHIEVEMENT_LIBRARY,
  SPONSOR_LIBRARY,
  buildAchievement,
  buildSponsor,
} from '../../data/tableLibrary'

interface AwardLibraryModalProps {
  crawler: Crawler
  mode: 'achievement' | 'sponsor'
  onClose: () => void
  send: (msg: WSMessage) => void
}

export function AwardLibraryModal({ crawler, mode, onClose, send }: AwardLibraryModalProps) {
  const [query, setQuery] = useState('')
  const [tier, setTier] = useState<LootTier>('bronze')
  const [customName, setCustomName] = useState('')
  const [customText, setCustomText] = useState('')
  const [tierFilter, setTierFilter] = useState<LootTier | 'all'>('all')

  const needle = query.trim().toLowerCase()
  const achievements = useMemo(() => {
    const pool = tierFilter === 'all'
      ? ACHIEVEMENT_LIBRARY
      : ACHIEVEMENT_LIBRARY.filter((entry) => entry.tier === tierFilter)
    if (!needle) return pool
    return pool.filter(
      (entry) =>
        entry.name.toLowerCase().includes(needle) ||
        entry.description.toLowerCase().includes(needle),
    )
  }, [needle, tierFilter])

  const sponsors = useMemo(() => {
    if (!needle) return SPONSOR_LIBRARY
    return SPONSOR_LIBRARY.filter(
      (entry) =>
        entry.name.toLowerCase().includes(needle) ||
        entry.description.toLowerCase().includes(needle) ||
        entry.benefit.toLowerCase().includes(needle),
    )
  }, [needle])

  const awardAchievement = (achievement: ReturnType<typeof buildAchievement>) => {
    send({ type: 'achievement_unlock', charId: crawler.id, achievement })
    onClose()
  }

  const awardSponsor = (sponsor: ReturnType<typeof buildSponsor>) => {
    send({ type: 'sponsor_set', charId: crawler.id, sponsor })
    onClose()
  }

  const submitCustom = () => {
    const name = customName.trim()
    if (!name) return
    if (mode === 'achievement') {
      send({
        type: 'achievement_unlock',
        charId: crawler.id,
        achievement: {
          id: crypto.randomUUID(),
          name,
          description: customText.trim() || 'Awarded by the Game Master.',
          tier,
          unlockedAt: Date.now(),
          isNew: true,
        },
      })
    } else {
      send({
        type: 'sponsor_set',
        charId: crawler.id,
        sponsor: {
          id: crypto.randomUUID(),
          name,
          description: customText.trim() || 'Sponsor deal arranged by the Game Master.',
          benefit: 'GM assigned benefit.',
          isActive: true,
        },
      })
    }
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-start justify-center p-3 md:p-8 overflow-y-auto">
      <div className="w-full max-w-3xl border border-hud-border bg-hud-bg shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-hud-border bg-hud-panel px-4 py-3">
          <div>
            <div className="font-hud text-[10px] text-hud-muted tracking-[0.25em] uppercase">
              {mode === 'achievement' ? 'AWARD ACHIEVEMENT' : 'ASSIGN SPONSOR'}
            </div>
            <div className="font-hud text-lg text-hud-accent tracking-widest">
              {crawler.crawlerName}
            </div>
          </div>
          <button
            onClick={onClose}
            className="font-hud text-xs border border-hud-border text-hud-muted px-3 py-1 hover:border-hud-accent hover:text-hud-accent"
          >
            CLOSE
          </button>
        </div>

        <div className="p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 font-hud text-[10px] text-hud-muted flex-1 min-w-[200px]">
              SEARCH
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={mode === 'achievement' ? 'Search achievements...' : 'Search sponsors...'}
                className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none focus:border-hud-accent"
              />
            </label>
            {mode === 'achievement' && (
              <label className="flex flex-col gap-1 font-hud text-[10px] text-hud-muted">
                TIER
                <select
                  value={tierFilter}
                  onChange={(event) => setTierFilter(event.target.value as LootTier | 'all')}
                  className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none"
                >
                  <option value="all">ALL TIERS</option>
                  {LOOT_TIERS.map((value) => (
                    <option key={value} value={value}>{LOOT_TIER_LABELS[value]}</option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {mode === 'achievement' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {achievements.map((entry) => (
                <button
                  key={entry.name}
                  onClick={() => awardAchievement(buildAchievement(entry))}
                  className="text-left border border-hud-border/60 p-2 hover:border-hud-accent hover:bg-hud-panel transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-hud text-xs text-hud-text">{entry.name}</span>
                    <span className="font-hud text-[9px] text-yellow-500 uppercase flex-shrink-0">
                      {LOOT_TIER_LABELS[entry.tier]}
                    </span>
                  </div>
                  <div className="font-hud text-[10px] text-hud-muted mt-0.5">{entry.description}</div>
                  {entry.reward && (
                    <div className="font-hud text-[9px] text-hud-accent mt-1">Reward: {entry.reward}</div>
                  )}
                </button>
              ))}
              {achievements.length === 0 && (
                <div className="col-span-full font-hud text-xs text-hud-muted italic py-4">
                  No achievements match that search.
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[380px] overflow-y-auto pr-1">
              {sponsors.map((entry) => (
                <button
                  key={entry.name}
                  onClick={() => awardSponsor(buildSponsor(entry))}
                  className="text-left border border-hud-border/60 p-2 hover:border-cyan-500 hover:bg-hud-panel transition-colors"
                >
                  <div className="font-hud text-xs text-hud-text">{entry.name}</div>
                  <div className="font-hud text-[10px] text-hud-muted mt-0.5">{entry.description}</div>
                  <div className="font-hud text-[9px] text-cyan-400 mt-1">Benefit: {entry.benefit}</div>
                </button>
              ))}
              {sponsors.length === 0 && (
                <div className="col-span-full font-hud text-xs text-hud-muted italic py-4">
                  No sponsors match that search.
                </div>
              )}
            </div>
          )}

          <div className="border-t border-hud-border pt-3 flex flex-col gap-2">
            <div className="font-hud text-[10px] text-hud-muted tracking-widest">CUSTOM</div>
            <div className="flex flex-wrap gap-2">
              <input
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
                placeholder={mode === 'achievement' ? 'Achievement name' : 'Sponsor name'}
                className="flex-1 min-w-[180px] bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none focus:border-hud-accent"
              />
              {mode === 'achievement' && (
                <select
                  value={tier}
                  onChange={(event) => setTier(event.target.value as LootTier)}
                  className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none"
                >
                  {LOOT_TIERS.map((value) => (
                    <option key={value} value={value}>{LOOT_TIER_LABELS[value]}</option>
                  ))}
                </select>
              )}
            </div>
            <input
              value={customText}
              onChange={(event) => setCustomText(event.target.value)}
              placeholder={mode === 'achievement' ? 'Description (optional)' : 'Description (optional)'}
              className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none focus:border-hud-accent"
            />
            <button
              onClick={submitCustom}
              disabled={!customName.trim()}
              className="self-start font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg disabled:opacity-40"
            >
              {mode === 'achievement' ? 'AWARD CUSTOM' : 'ASSIGN CUSTOM'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
