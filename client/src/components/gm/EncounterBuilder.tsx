import { useEffect, useMemo, useState } from 'react'
import type { AppState, EncounterMob, MobStatBlock, WSMessage } from '../../types'
import { OVERCITY_SECTIONS, statBlockToMob } from '../../shared/data/overcity'
import { MISSION_BRIEFS, type MissionBrief } from '../../data/missionBriefs'
import type { EncounterSeed } from '../../data/missionDossiers'

interface EncounterBuilderProps {
  state: AppState
  send: (msg: WSMessage) => void
  seed?: EncounterSeed | null
  onSeedConsumed?: () => void
}

interface SavedEncounter {
  id: string
  name: string
  notes: string
  mobs: EncounterMob[]
  createdAt: string
  updatedAt: string
}

interface Status {
  kind: 'ok' | 'error'
  text: string
}

const inputClass = 'w-full bg-hud-bg border border-hud-border text-hud-text font-hud text-sm p-2 outline-none focus:border-hud-accent'
const secondaryButton = 'font-hud text-xs border border-hud-border text-hud-muted px-3 py-2 hover:border-hud-accent hover:text-hud-accent disabled:opacity-40'
const primaryButton = 'font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg disabled:opacity-40'

function sectionFor(name: string) {
  return OVERCITY_SECTIONS.find((section) => section.name === name)
}

function blockFor(entry: EncounterMob) {
  return sectionFor(entry.sectionName)?.statBlocks.find((block) => block.name === entry.name)
}

function totalMobs(entries: EncounterMob[]) {
  return entries.reduce((sum, entry) => sum + entry.count, 0)
}

export function EncounterBuilder({ state, send, seed, onSeedConsumed }: EncounterBuilderProps) {
  const campaignId = state.campaign?.id
  const [entries, setEntries] = useState<EncounterMob[]>([])
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saved, setSaved] = useState<SavedEncounter[]>([])
  const [savedError, setSavedError] = useState<string | null>(null)
  const [status, setStatus] = useState<Status | null>(null)
  const [sectionName, setSectionName] = useState(OVERCITY_SECTIONS[0]?.name ?? '')
  const [mobSearch, setMobSearch] = useState('')

  const loadSaved = async () => {
    if (!campaignId) return
    const token = localStorage.getItem('hud:gm_token')
    if (!token) {
      setSavedError('GM login required to list saved encounters.')
      return
    }
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/encounters`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error(`Could not load encounters (${res.status}).`)
      setSaved(await res.json())
      setSavedError(null)
    } catch (error) {
      setSavedError(error instanceof Error ? error.message : 'Could not load encounters.')
    }
  }

  useEffect(() => {
    void loadSaved()
  }, [campaignId])

  useEffect(() => {
    if (!seed) return
    setEntries(seed.mobs)
    setName(seed.name)
    setNotes(seed.notes)
    setEditingId(null)
    setSectionName(seed.mobs[0]?.sectionName ?? sectionName)
    setStatus({ kind: 'ok', text: `Loaded “${seed.name}” from the mission dossier.` })
    onSeedConsumed?.()
  }, [seed])

  const section = sectionFor(sectionName)
  const needle = mobSearch.trim().toLowerCase()
  const visibleBlocks = (section?.statBlocks ?? []).filter((block) =>
    !needle ||
    block.name.toLowerCase().includes(needle) ||
    block.kind.toLowerCase().includes(needle) ||
    block.type.toLowerCase().includes(needle),
  )

  const resolved = useMemo(
    () =>
      entries
        .map((entry) => ({ entry, block: blockFor(entry) }))
        .filter((row): row is { entry: EncounterMob; block: NonNullable<ReturnType<typeof blockFor>> } => Boolean(row.block)),
    [entries],
  )

  const totals = useMemo(() => {
    let slots = 0
    let hp = 0
    let dr = 0
    for (const { entry, block } of resolved) {
      slots += block.healthSlots * entry.count
      hp += block.healthSlots * block.healthSlotValue * entry.count
      dr = Math.max(dr, block.dr)
    }
    return { count: totalMobs(entries), slots, hp, dr }
  }, [resolved, entries])

  const addMob = (blockName: string) => {
    const block = section?.statBlocks.find((entry) => entry.name === blockName)
    if (!block || !section) return
    setEntries((current) => {
      const existing = current.find(
        (entry) => entry.sectionName === section.name && entry.name === block.name,
      )
      if (existing) {
        return current.map((entry) =>
          entry === existing ? { ...entry, count: Math.min(50, entry.count + 1) } : entry,
        )
      }
      return [...current, { sectionName: section.name, name: block.name, count: 1 }]
    })
    setStatus(null)
  }

  const changeCount = (target: EncounterMob, delta: number) => {
    setEntries((current) =>
      current
        .map((entry) =>
          entry.sectionName === target.sectionName && entry.name === target.name
            ? { ...entry, count: Math.max(0, Math.min(50, entry.count + delta)) }
            : entry,
        )
        .filter((entry) => entry.count > 0),
    )
  }

  const removeMob = (target: EncounterMob) => {
    setEntries((current) =>
      current.filter(
        (entry) => !(entry.sectionName === target.sectionName && entry.name === target.name),
      ),
    )
  }

  const clear = () => {
    setEntries([])
    setName('')
    setNotes('')
    setEditingId(null)
    setStatus(null)
  }

  const loadSeed = (brief: MissionBrief) => {
    const seedSection = sectionFor(brief.name)
    if (!seedSection) {
      setStatus({ kind: 'error', text: `No stat blocks found for ${brief.name}.` })
      return
    }
    const seedEntries: EncounterMob[] = brief.recommendedMobs
      .filter((mobName) => seedSection.statBlocks.some((block) => block.name === mobName))
      .map((mobName) => ({ sectionName: brief.name, name: mobName, count: 1 }))

    if (seedEntries.length === 0) {
      setStatus({ kind: 'error', text: `No recommended mobs found for ${brief.name}.` })
      return
    }

    setEntries(seedEntries)
    setName(`${brief.name} — Suggested Encounter`)
    setNotes(`Story seed from ${brief.name}. Adjust the mobs and counts to fit your table. The full brief is in MISSION.`)
    setEditingId(null)
    setSectionName(brief.name)
    setStatus({ kind: 'ok', text: `Loaded ${seedEntries.length} suggested mob types from ${brief.name}.` })
  }

  const spawn = () => {
    const mobs: MobStatBlock[] = []
    for (const { entry, block } of resolved) {
      for (let index = 0; index < entry.count; index++) {
        mobs.push(statBlockToMob(block, state.floor.floorNumber))
      }
    }
    if (mobs.length === 0) {
      setStatus({ kind: 'error', text: 'Add at least one mob before spawning.' })
      return
    }
    send({ type: 'mobs_add', mobs })
    setStatus({ kind: 'ok', text: `Spawned ${mobs.length} mob${mobs.length === 1 ? '' : 's'}. Open COMBAT to roll initiative.` })
  }

  const clearTracker = () => {
    const active = state.floor.activeMobs ?? []
    if (active.length === 0) return
    if (!confirm(`Remove all ${active.length} active mobs from the tracker?`)) return
    for (const mob of active) {
      send({ type: 'mob_remove', mobId: mob.id })
    }
    setStatus({ kind: 'ok', text: `Cleared ${active.length} active mob${active.length === 1 ? '' : 's'}.` })
  }

  const save = async () => {
    if (!campaignId) return
    const token = localStorage.getItem('hud:gm_token')
    if (!token) {
      setStatus({ kind: 'error', text: 'GM login required to save encounters.' })
      return
    }
    if (resolved.length === 0) {
      setStatus({ kind: 'error', text: 'Add at least one mob before saving.' })
      return
    }
    const payload = {
      name: name.trim() || 'Untitled Encounter',
      notes,
      mobs: entries,
    }
    try {
      const res = await fetch(
        editingId
          ? `/api/campaigns/${campaignId}/encounters/${editingId}`
          : `/api/campaigns/${campaignId}/encounters`,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload),
        },
      )
      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error ?? `Could not save encounter (${res.status}).`)
      }
      const savedEncounter = await res.json()
      setEditingId(savedEncounter.id)
      setName(payload.name)
      await loadSaved()
      setStatus({ kind: 'ok', text: `Saved “${payload.name}”.` })
    } catch (error) {
      setStatus({ kind: 'error', text: error instanceof Error ? error.message : 'Could not save encounter.' })
    }
  }

  const loadEncounter = (encounter: SavedEncounter) => {
    setEntries(Array.isArray(encounter.mobs) ? encounter.mobs : [])
    setName(encounter.name)
    setNotes(encounter.notes ?? '')
    setEditingId(encounter.id)
    setStatus({ kind: 'ok', text: `Loaded “${encounter.name}”.` })
  }

  const deleteEncounter = async (encounter: SavedEncounter) => {
    if (!campaignId) return
    if (!confirm(`Delete saved encounter “${encounter.name}”?`)) return
    const token = localStorage.getItem('hud:gm_token')
    if (!token) return
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/encounters/${encounter.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error(`Could not delete encounter (${res.status}).`)
      if (editingId === encounter.id) {
        setEditingId(null)
      }
      await loadSaved()
      setStatus({ kind: 'ok', text: `Deleted “${encounter.name}”.` })
    } catch (error) {
      setStatus({ kind: 'error', text: error instanceof Error ? error.message : 'Could not delete encounter.' })
    }
  }

  const neighborhoods = MISSION_BRIEFS.filter((brief) => brief.kind === 'neighborhood')
  const quests = MISSION_BRIEFS.filter((brief) => brief.kind === 'quest')

  return (
    <div className="flex flex-col gap-4 max-w-6xl">
      <div className="border border-hud-border bg-hud-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-hud text-xs text-hud-muted tracking-widest">ENCOUNTER BUILDER</div>
          <div className="font-sans text-sm text-hud-muted mt-1">
            Build a fight, save it, and spawn it into the live mob tracker.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={spawn} className={primaryButton} disabled={entries.length === 0}>
            SPAWN ENCOUNTER
          </button>
          <button onClick={() => void save()} className={secondaryButton} disabled={entries.length === 0}>
            {editingId ? 'UPDATE SAVED' : 'SAVE'}
          </button>
          <button
            onClick={clearTracker}
            className={secondaryButton}
            disabled={(state.floor.activeMobs ?? []).length === 0}
          >
            CLEAR TRACKER ({(state.floor.activeMobs ?? []).length})
          </button>
          <button onClick={clear} className={secondaryButton}>NEW</button>
        </div>
      </div>

      {status && (
        <div
          className={`border px-3 py-2 font-sans text-sm ${
            status.kind === 'ok'
              ? 'border-green-900 bg-green-950/20 text-green-400'
              : 'border-red-900 bg-red-950/20 text-red-400'
          }`}
        >
          {status.text}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.1fr] gap-4">
        <div className="flex flex-col gap-4">
          <section className="border border-hud-border bg-hud-panel p-4">
            <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">ADD MOBS</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-2">
              <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
                SECTION
                <select
                  value={sectionName}
                  onChange={(event) => {
                    setSectionName(event.target.value)
                    setMobSearch('')
                  }}
                  className={inputClass}
                >
                  {OVERCITY_SECTIONS.map((entry) => (
                    <option key={entry.name} value={entry.name}>{entry.name}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
                SEARCH
                <input
                  value={mobSearch}
                  onChange={(event) => setMobSearch(event.target.value)}
                  placeholder="Filter mobs..."
                  className={inputClass}
                />
              </label>
            </div>

            <div className="flex flex-col gap-1 max-h-80 overflow-y-auto pr-1">
              {visibleBlocks.length === 0 && (
                <div className="font-sans text-sm text-hud-muted italic py-3">No mobs match that filter.</div>
              )}
              {visibleBlocks.map((block) => {
                const added = entries.find(
                  (entry) => entry.sectionName === sectionName && entry.name === block.name,
                )?.count ?? 0
                return (
                  <div key={block.name} className="border border-hud-border/60 p-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-hud text-sm text-hud-text truncate">
                        {block.name}
                        {added > 0 && <span className="text-hud-accent ml-2">×{added}</span>}
                      </div>
                      <div className="font-sans text-xs text-hud-muted">
                        {block.kind} · Lvl {block.level} · HB {block.healthSlots}×{block.healthSlotValue} · DR {block.dr} · Evade {10 + (block.statMods?.DEX ?? 2) + state.floor.floorNumber}
                      </div>
                    </div>
                    <button
                      onClick={() => addMob(block.name)}
                      className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent flex-shrink-0"
                    >
                      + ADD
                    </button>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="border border-hud-border bg-hud-panel p-4">
            <div className="font-hud text-xs text-hud-muted tracking-widest">STORY SEEDS</div>
            <p className="font-sans text-sm text-hud-muted mt-1 mb-3 leading-relaxed">
              Preload the recommended mobs from a story, then change anything you want. Story briefs stay in MISSION.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {[...neighborhoods, ...quests].map((brief) => (
                <button
                  key={brief.name}
                  onClick={() => loadSeed(brief)}
                  className="text-left border border-hud-border/60 p-2 hover:border-hud-accent hover:bg-hud-bg/40 transition-colors"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-hud text-sm text-hud-text">{brief.name}</span>
                    <span className="font-hud text-xs text-hud-muted uppercase">{brief.kind}</span>
                  </div>
                  <div className="font-sans text-xs text-hud-muted mt-1 line-clamp-2">{brief.theme}</div>
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <section className="border border-hud-border bg-hud-panel p-4">
            <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">CURRENT ENCOUNTER</div>
            <div className="flex flex-col gap-2">
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Encounter name"
                className={inputClass}
              />
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Notes for this encounter (optional)"
                rows={2}
                className={`${inputClass} resize-none`}
              />
            </div>

            <div className="mt-3 border-t border-hud-border pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="font-hud text-xs text-hud-muted tracking-widest">
                  MOBS · {totals.count}
                </div>
                <div className="font-hud text-xs text-hud-muted">
                  {totals.slots} HB slots · {totals.hp} HP{totals.dr > 0 ? ` · max DR ${totals.dr}` : ''}
                </div>
              </div>

              {entries.length === 0 ? (
                <div className="font-sans text-sm text-hud-muted italic py-3">
                  No mobs yet. Add from the left, or load a story seed.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {entries.map((entry) => {
                    const block = blockFor(entry)
                    return (
                      <div
                        key={`${entry.sectionName}-${entry.name}`}
                        className="border border-hud-border/60 p-2 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-hud text-sm text-hud-text truncate">
                            {block?.name ?? entry.name}
                          </div>
                          <div className="font-sans text-xs text-hud-muted">
                            {block
                              ? `${entry.sectionName} · HB ${block.healthSlots}×${block.healthSlotValue} · DR ${block.dr} · Evade ${10 + (block.statMods?.DEX ?? 2) + state.floor.floorNumber}`
                              : `${entry.sectionName} · stat block not found`}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <button
                            onClick={() => changeCount(entry, -1)}
                            className="font-hud text-sm border border-hud-border text-hud-muted w-8 h-8 hover:border-hud-accent hover:text-hud-accent"
                            aria-label={`Remove one ${entry.name}`}
                          >
                            −
                          </button>
                          <span className="font-hud text-sm text-hud-text w-8 text-center">{entry.count}</span>
                          <button
                            onClick={() => changeCount(entry, 1)}
                            className="font-hud text-sm border border-hud-border text-hud-muted w-8 h-8 hover:border-hud-accent hover:text-hud-accent"
                            aria-label={`Add one ${entry.name}`}
                          >
                            +
                          </button>
                          <button
                            onClick={() => removeMob(entry)}
                            className="font-hud text-xs border border-red-900 text-red-400 px-2 h-8 hover:bg-red-950/30"
                          >
                            REMOVE
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </section>

          <section className="border border-hud-border bg-hud-panel p-4">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="font-hud text-xs text-hud-muted tracking-widest">
                SAVED ENCOUNTERS · {saved.length}
              </div>
              <button
                onClick={() => void loadSaved()}
                className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
              >
                REFRESH
              </button>
            </div>

            {savedError && (
              <div className="font-sans text-xs text-red-400 border border-red-900 px-2 py-1 mb-2">{savedError}</div>
            )}

            {saved.length === 0 ? (
              <div className="font-sans text-sm text-hud-muted italic">
                No saved encounters yet. Build one and press SAVE.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {saved.map((encounter) => (
                  <div
                    key={encounter.id}
                    className="border border-hud-border/60 p-2 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-hud text-sm text-hud-text truncate">{encounter.name}</div>
                      <div className="font-sans text-xs text-hud-muted">
                        {totalMobs(encounter.mobs)} mobs · {new Date(encounter.updatedAt).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex gap-1 flex-shrink-0">
                      <button
                        onClick={() => loadEncounter(encounter)}
                        className="font-hud text-xs border border-hud-accent text-hud-accent px-2 py-1 hover:bg-hud-accent hover:text-hud-bg"
                      >
                        LOAD
                      </button>
                      <button
                        onClick={() => void deleteEncounter(encounter)}
                        className="font-hud text-xs border border-red-900 text-red-400 px-2 py-1 hover:bg-red-950/30"
                      >
                        DELETE
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
