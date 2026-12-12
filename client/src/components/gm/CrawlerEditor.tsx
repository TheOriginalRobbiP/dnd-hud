import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Attack, Crawler, GearItem, GearSlot, Skill, StatKey, WSMessage } from '../../types'
import { HealthSlots } from '../shared/HealthSlots'
import { createHealthBar } from '../../shared/rules/health'
import { statMod, statMods } from '../../shared/rules/stats'
import { equippedDr } from '../../shared/rules/gear'

type Tab = 'identity' | 'combat' | 'skills' | 'attacks' | 'gear' | 'notes'

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'identity', label: 'IDENTITY' },
  { id: 'combat', label: 'COMBAT' },
  { id: 'skills', label: 'SKILLS' },
  { id: 'attacks', label: 'ATTACKS' },
  { id: 'gear', label: 'GEAR' },
  { id: 'notes', label: 'NOTES' },
]

const STAT_KEYS: StatKey[] = ['STR', 'DEX', 'CON', 'INT', 'CHA']
const GEAR_SLOTS: GearSlot[] = ['head', 'torso', 'arms', 'legs', 'feet', 'hands', 'accessories']
const DAMAGE_TYPES = [
  'Acid', 'Bludgeoning', 'Electric', 'Fire', 'Force', 'Holy', 'Ice',
  'Necrotic', 'Piercing', 'Poison', 'Psychic', 'Slashing', 'Sonic',
] as const

interface CrawlerEditorProps {
  crawler: Crawler
  onClose: () => void
  onSaved: () => void
  send: (msg: WSMessage) => void
}

export function CrawlerEditor({ crawler, onClose, onSaved, send }: CrawlerEditorProps) {
  const [draft, setDraft] = useState<Crawler>(() => ({
    ...crawler,
    stats: { ...crawler.stats },
    enhancedStats: { ...crawler.enhancedStats },
    health: crawler.health.map((slot) => ({ ...slot })),
    skills: crawler.skills.map((skill) => ({ ...skill })),
    attacks: crawler.attacks.map((attack) => ({ ...attack })),
    gear: { ...crawler.gear },
    hotlist: [...crawler.hotlist],
    inventory: crawler.inventory.map((item) => ({ ...item })),
    conditions: crawler.conditions.map((condition) => ({ ...condition })),
  }))
  const [tab, setTab] = useState<Tab>('identity')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const baseDr = Math.max(0, Number(draft.baseDr ?? draft.dr ?? 0) || 0)
  const gearDr = equippedDr(draft.gear)

  const patch = (values: Partial<Crawler>) => setDraft((current) => ({ ...current, ...values }))

  const setStat = (key: StatKey, value: number) => {
    setDraft((current) => ({
      ...current,
      stats: { ...current.stats, [key]: value },
      enhancedStats: { ...current.enhancedStats, [key]: value },
    }))
  }

  const setSkill = (id: string, values: Partial<Skill>) => {
    setDraft((current) => ({
      ...current,
      skills: current.skills.map((skill) => (skill.id === id ? { ...skill, ...values } : skill)),
    }))
  }

  const setAttack = (id: string, values: Partial<Attack>) => {
    setDraft((current) => ({
      ...current,
      attacks: current.attacks.map((attack) => (attack.id === id ? { ...attack, ...values } : attack)),
    }))
  }

  const setGear = (slot: GearSlot, item: GearItem | null) => {
    setDraft((current) => {
      const previous = current.gear[slot] ?? null
      const inventory =
        previous && !current.inventory.some((entry) => entry.id === previous.id)
          ? [...current.inventory, previous]
          : current.inventory
      return { ...current, inventory, gear: { ...current.gear, [slot]: item } }
    })
  }

  const setHotlist = (index: number, item: GearItem | null) => {
    setDraft((current) => {
      const previous = current.hotlist[index] ?? null
      const inventory =
        previous && !current.inventory.some((entry) => entry.id === previous.id)
          ? [...current.inventory, previous]
          : current.inventory
      const hotlist = [...current.hotlist]
      while (hotlist.length < 6) hotlist.push(null)
      hotlist[index] = item
      return { ...current, inventory, hotlist }
    })
  }

  const setItem = (id: string, values: Partial<GearItem>) => {
    setDraft((current) => {
      const updatedInventory = current.inventory.map((item) =>
        item.id === id ? { ...item, ...values } : item,
      )
      const updatedGear = Object.fromEntries(
        Object.entries(current.gear).map(([slot, item]) => [
          slot,
          item?.id === id ? { ...item, ...values } : item,
        ]),
      ) as Crawler['gear']
      const updatedHotlist = current.hotlist.map((item) =>
        item?.id === id ? { ...item, ...values } : item,
      )
      return { ...current, inventory: updatedInventory, gear: updatedGear, hotlist: updatedHotlist }
    })
  }

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const payload = {
        ...draft,
        crawlerName: draft.crawlerName.trim().toUpperCase() || 'UNNAMED',
        playerName: draft.playerName.trim() || 'Player',
        statMods: statMods(draft.enhancedStats),
      }
      const token = localStorage.getItem('hud:gm_token')
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (token) headers.Authorization = `Bearer ${token}`
      const res = await fetch(`/api/crawlers/${crawler.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error(await res.text())
      send({ type: 'full_state_sync_request' })
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save crawler.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-hud-bg/95 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[92vh] bg-hud-panel border border-hud-border flex flex-col">
        <div className="flex items-center justify-between border-b border-hud-border px-4 py-3">
          <div>
            <div className="font-hud text-hud-accent tracking-widest text-sm">CRAWLER EDITOR</div>
            <div className="font-hud text-xs text-hud-muted">{draft.crawlerName} · {draft.playerName}</div>
          </div>
          <button onClick={onClose} className="font-hud text-hud-muted hover:text-red-400 px-2">✕</button>
        </div>

        <div className="flex gap-1 px-4 pt-3 overflow-x-auto">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              onClick={() => setTab(entry.id)}
              className={`font-hud text-[10px] py-1 px-3 border transition-colors whitespace-nowrap ${
                tab === entry.id ? 'border-hud-accent text-hud-accent' : 'border-hud-border text-hud-muted'
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          {tab === 'identity' && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Field label="CRAWLER NAME"><input value={draft.crawlerName} onChange={(e) => patch({ crawlerName: e.target.value })} className={inputClass} /></Field>
                <Field label="PLAYER NAME"><input value={draft.playerName} onChange={(e) => patch({ playerName: e.target.value })} className={inputClass} /></Field>
                <Field label="PRONOUNS"><input value={draft.pronouns ?? ''} onChange={(e) => patch({ pronouns: e.target.value })} className={inputClass} /></Field>
                <Field label="CRAWLER NUMBER"><input type="number" value={draft.crawlerNumber} onChange={(e) => patch({ crawlerNumber: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="RACE"><input value={draft.race} onChange={(e) => patch({ race: e.target.value })} className={inputClass} /></Field>
                <Field label="CLASS"><input value={draft.className} onChange={(e) => patch({ className: e.target.value })} className={inputClass} /></Field>
                <Field label="LEVEL"><input type="number" value={draft.level} onChange={(e) => patch({ level: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="FLOOR"><input type="number" value={draft.floor} onChange={(e) => patch({ floor: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="PLAYER SLOT">
                  <select value={draft.slot ?? 0} onChange={(e) => patch({ slot: Number(e.target.value) || null })} className={inputClass}>
                    <option value={0}>Unassigned</option>
                    <option value={1}>Player 1</option>
                    <option value={2}>Player 2</option>
                    <option value={3}>Player 3</option>
                    <option value={4}>Player 4</option>
                  </select>
                </Field>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {STAT_KEYS.map((key) => (
                  <Field key={key} label={key}>
                    <input type="number" value={draft.stats[key]} onChange={(e) => setStat(key, Number(e.target.value))} className={inputClass} />
                    <div className="font-hud text-[9px] text-hud-muted text-center mt-0.5">mod {statMod(draft.stats[key]) >= 0 ? '+' : ''}{statMod(draft.stats[key])}</div>
                  </Field>
                ))}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="font-hud text-xs text-hud-muted tracking-widest">HEALTH BAR</div>
                  <button
                    onClick={() => patch({ health: createHealthBar(statMod(draft.enhancedStats.CON ?? draft.stats.CON)) })}
                    className="font-hud text-[10px] border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
                  >
                    REBUILD FROM CON
                  </button>
                </div>
                <HealthSlots
                  health={draft.health}
                  showValues
                  onSlotClick={(index) => patch({
                    health: draft.health.map((slot, i) => (i === index ? { ...slot, marked: !slot.marked } : slot)),
                  })}
                />
                <div className="font-hud text-[10px] text-hud-muted mt-1">Click a slot to mark/unmark it.</div>
              </div>
            </>
          )}

          {tab === 'combat' && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Field label="BASE DR"><input type="number" value={baseDr} onChange={(e) => patch({ baseDr: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="MOVE"><input type="number" value={draft.move} onChange={(e) => patch({ move: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="STEP"><input type="number" value={draft.step} onChange={(e) => patch({ step: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="SIZE"><input type="number" value={draft.size} onChange={(e) => patch({ size: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="SIZE NAME"><input value={draft.sizeName} onChange={(e) => patch({ sizeName: e.target.value })} className={inputClass} /></Field>
                <Field label="MAX MANA"><input type="number" value={draft.maxMana} onChange={(e) => patch({ maxMana: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="CURRENT MANA"><input type="number" value={draft.currentMana} onChange={(e) => patch({ currentMana: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="AI FAVOR"><input type="number" value={draft.aiFavor} onChange={(e) => patch({ aiFavor: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="POPULARITY"><input type="number" value={draft.popularity} onChange={(e) => patch({ popularity: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="STAT POINTS"><input type="number" value={draft.statPoints} onChange={(e) => patch({ statPoints: Number(e.target.value) })} className={inputClass} /></Field>
                <Field label="DYING ROUNDS"><input type="number" value={draft.dyingRoundsRemaining ?? 0} onChange={(e) => patch({ dyingRoundsRemaining: Number(e.target.value) || null })} className={inputClass} /></Field>
              </div>
              <div className="font-hud text-[10px] text-hud-muted">
                Gear DR <span className="text-cyan-400">{gearDr}</span> · Total DR{' '}
                <span className="text-hud-text">{baseDr + gearDr}</span> (base {baseDr} + equipped gear)
              </div>
              <label className="flex items-center gap-2 font-hud text-xs text-hud-muted">
                <input type="checkbox" checked={draft.isAlive} onChange={(e) => patch({ isAlive: e.target.checked })} />
                ALIVE
              </label>
            </>
          )}

          {tab === 'skills' && (
            <>
              <div className="flex justify-between items-center">
                <div className="font-hud text-xs text-hud-muted tracking-widest">SKILLS ({draft.skills.length})</div>
                <button onClick={() => patch({ skills: [...draft.skills, newSkill()] })} className={addButton}>+ ADD SKILL</button>
              </div>
              {draft.skills.map((skill) => (
                <div key={skill.id} className="border border-hud-border p-2 grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
                  <Field label="NAME"><input value={skill.name} onChange={(e) => setSkill(skill.id, { name: e.target.value })} className={inputClass} /></Field>
                  <Field label="RANK"><input type="number" value={skill.rank} onChange={(e) => setSkill(skill.id, { rank: Number(e.target.value) })} className={inputClass} /></Field>
                  <Field label="STAT">
                    <select value={skill.stat ?? 'INT'} onChange={(e) => setSkill(skill.id, { stat: e.target.value as StatKey })} className={inputClass}>
                      {STAT_KEYS.map((key) => <option key={key} value={key}>{key}</option>)}
                    </select>
                  </Field>
                  <Field label="CATEGORY">
                    <select value={skill.category} onChange={(e) => setSkill(skill.id, { category: e.target.value as Skill['category'] })} className={inputClass}>
                      {['attack', 'spell', 'utility', 'passive'].map((value) => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </Field>
                  <Field label="CHECK">
                    <select value={skill.checkType} onChange={(e) => setSkill(skill.id, { checkType: e.target.value as Skill['checkType'] })} className={inputClass}>
                      {['unopposed', 'opposed', 'stat', 'evade', 'passive'].map((value) => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </Field>
                  <button onClick={() => patch({ skills: draft.skills.filter((entry) => entry.id !== skill.id) })} className={removeButton}>REMOVE</button>
                  <div className="md:col-span-6">
                    <Field label="DESCRIPTION"><input value={skill.description ?? ''} onChange={(e) => setSkill(skill.id, { description: e.target.value })} className={inputClass} /></Field>
                  </div>
                </div>
              ))}
            </>
          )}

          {tab === 'attacks' && (
            <>
              <div className="flex justify-between items-center">
                <div className="font-hud text-xs text-hud-muted tracking-widest">ATTACKS ({draft.attacks.length})</div>
                <button onClick={() => patch({ attacks: [...draft.attacks, newAttack()] })} className={addButton}>+ ADD ATTACK</button>
              </div>
              {draft.attacks.map((attack) => (
                <div key={attack.id} className="border border-hud-border p-2 grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
                  <Field label="NAME"><input value={attack.name} onChange={(e) => setAttack(attack.id, { name: e.target.value })} className={inputClass} /></Field>
                  <Field label="SKILL"><input value={attack.skillName} onChange={(e) => setAttack(attack.id, { skillName: e.target.value })} className={inputClass} /></Field>
                  <Field label="STAT">
                    <select value={attack.stat} onChange={(e) => setAttack(attack.id, { stat: e.target.value as StatKey })} className={inputClass}>
                      {STAT_KEYS.map((key) => <option key={key} value={key}>{key}</option>)}
                    </select>
                  </Field>
                  <Field label="RANK"><input type="number" value={attack.rank} onChange={(e) => setAttack(attack.id, { rank: Number(e.target.value) })} className={inputClass} /></Field>
                  <Field label="DAMAGE"><input value={attack.baseDamageDice} onChange={(e) => setAttack(attack.id, { baseDamageDice: e.target.value })} className={inputClass} /></Field>
                  <Field label="TYPE">
                    <select value={attack.damageType} onChange={(e) => setAttack(attack.id, { damageType: e.target.value as Attack['damageType'] })} className={inputClass}>
                      {DAMAGE_TYPES.map((value) => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </Field>
                  <Field label="RANGE"><input value={attack.range} onChange={(e) => setAttack(attack.id, { range: e.target.value })} className={inputClass} /></Field>
                  <Field label="MANA COST"><input type="number" value={attack.manaCost ?? 0} onChange={(e) => setAttack(attack.id, { manaCost: Number(e.target.value) || undefined })} className={inputClass} /></Field>
                  <div className="md:col-span-3">
                    <Field label="NOTES"><input value={attack.notes ?? ''} onChange={(e) => setAttack(attack.id, { notes: e.target.value })} className={inputClass} /></Field>
                  </div>
                  <button onClick={() => patch({ attacks: draft.attacks.filter((entry) => entry.id !== attack.id) })} className={removeButton}>REMOVE</button>
                </div>
              ))}
            </>
          )}

          {tab === 'gear' && (
            <>
              <div className="font-hud text-xs text-hud-muted tracking-widest">EQUIPPED GEAR</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {GEAR_SLOTS.map((slot) => (
                  <div key={slot} className="border border-hud-border p-2 flex flex-col gap-1">
                    <div className="font-hud text-[10px] text-hud-muted uppercase">{slot}</div>
                    <select
                      value={draft.gear[slot]?.id ?? ''}
                      onChange={(e) => {
                        const item = draft.inventory.find((entry) => entry.id === e.target.value) ?? null
                        setGear(slot, item)
                      }}
                      className={inputClass}
                    >
                      <option value="">— empty —</option>
                      {draft.inventory.map((item) => (
                        <option key={item.id} value={item.id}>{item.name}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center mt-2">
                <div className="font-hud text-xs text-hud-muted tracking-widest">INVENTORY ({draft.inventory.length})</div>
                <button onClick={() => patch({ inventory: [...draft.inventory, newItem()] })} className={addButton}>+ ADD ITEM</button>
              </div>
              {draft.inventory.map((item) => (
                <div key={item.id} className="border border-hud-border p-2 grid grid-cols-2 md:grid-cols-6 gap-2 items-end">
                  <Field label="NAME"><input value={item.name} onChange={(e) => setItem(item.id, { name: e.target.value })} className={inputClass} /></Field>
                  <Field label="TIER">
                    <select value={item.tier} onChange={(e) => setItem(item.id, { tier: e.target.value as GearItem['tier'] })} className={inputClass}>
                      {['bronze', 'silver', 'gold', 'platinum', 'legendary', 'celestial'].map((value) => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </Field>
                  <Field label="SLOT">
                    <select value={item.slot ?? ''} onChange={(e) => setItem(item.id, { slot: (e.target.value || null) as GearItem['slot'] })} className={inputClass}>
                      <option value="">utility</option>
                      <option value="hotlist">hotlist</option>
                      {GEAR_SLOTS.map((value) => <option key={value} value={value}>{value}</option>)}
                    </select>
                  </Field>
                  <Field label="DR"><input type="number" value={item.dr ?? 0} onChange={(e) => setItem(item.id, { dr: Number(e.target.value) || undefined })} className={inputClass} /></Field>
                  <Field label="DAMAGE"><input value={item.damageDice ?? ''} onChange={(e) => setItem(item.id, { damageDice: e.target.value || undefined })} className={inputClass} /></Field>
                  <Field label="HEAL HB"><input type="number" value={item.healSlots ?? 0} onChange={(e) => setItem(item.id, { healSlots: Number(e.target.value) || undefined })} className={inputClass} /></Field>
                  <Field label="MANA"><input type="number" value={item.restoreMana ?? 0} onChange={(e) => setItem(item.id, { restoreMana: Number(e.target.value) || undefined })} className={inputClass} /></Field>
                  <Field label="CHARGES"><input type="number" value={item.charges ?? 0} onChange={(e) => setItem(item.id, { charges: Number(e.target.value) || null })} className={inputClass} /></Field>
                  <div className="md:col-span-3">
                    <Field label="DESCRIPTION"><input value={item.description} onChange={(e) => setItem(item.id, { description: e.target.value })} className={inputClass} /></Field>
                  </div>
                  <button onClick={() => patch({ inventory: draft.inventory.filter((entry) => entry.id !== item.id) })} className={removeButton}>REMOVE</button>
                </div>
              ))}

              <div className="font-hud text-xs text-hud-muted tracking-widest mt-2">HOTLIST</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="border border-hud-border p-2">
                    <div className="font-hud text-[10px] text-hud-muted uppercase mb-1">Slot {index + 1}</div>
                    <select
                      value={draft.hotlist[index]?.id ?? ''}
                      onChange={(e) => {
                        const item = draft.inventory.find((entry) => entry.id === e.target.value) ?? null
                        setHotlist(index, item)
                      }}
                      className={inputClass}
                    >
                      <option value="">— empty —</option>
                      {draft.inventory.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === 'notes' && (
            <>
              <Field label="GM NOTES">
                <textarea value={draft.notes} onChange={(e) => patch({ notes: e.target.value })} rows={4} className={inputClass} />
              </Field>
              <Field label="PLAYER NOTES">
                <textarea value={draft.playerNotes} onChange={(e) => patch({ playerNotes: e.target.value })} rows={4} className={inputClass} />
              </Field>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Field label="PAST TRAUMA"><textarea value={draft.pastTrauma ?? ''} onChange={(e) => patch({ pastTrauma: e.target.value })} rows={3} className={inputClass} /></Field>
                <Field label="LOOSE ENDS"><textarea value={draft.looseEnds ?? ''} onChange={(e) => patch({ looseEnds: e.target.value })} rows={3} className={inputClass} /></Field>
                <Field label="REGRETS"><textarea value={draft.regrets ?? ''} onChange={(e) => patch({ regrets: e.target.value })} rows={3} className={inputClass} /></Field>
              </div>
            </>
          )}
        </div>

        {error && (
          <div className="mx-4 mb-2 font-hud text-xs text-red-400 border border-red-950 bg-red-950/20 p-2">{error}</div>
        )}

        <div className="border-t border-hud-border p-3 flex justify-end gap-2">
          <button onClick={onClose} className="font-hud text-xs border border-hud-border text-hud-muted px-3 py-2 hover:border-hud-accent hover:text-hud-accent">
            CANCEL
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="font-hud text-xs border border-hud-accent text-hud-accent px-4 py-2 hover:bg-hud-accent hover:text-hud-bg disabled:opacity-40"
          >
            {saving ? 'SAVING...' : 'SAVE CRAWLER'}
          </button>
        </div>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 min-w-0">
      <span className="font-hud text-[10px] text-hud-muted tracking-wider">{label}</span>
      {children}
    </label>
  )
}

function newSkill(): Skill {
  return {
    id: crypto.randomUUID(),
    name: 'New Skill',
    rank: 1,
    stat: 'INT',
    category: 'utility',
    checkType: 'unopposed',
    description: '',
  }
}

function newAttack(): Attack {
  return {
    id: crypto.randomUUID(),
    name: 'New Attack',
    skillName: 'New Attack',
    stat: 'STR',
    rank: 1,
    baseDamageDice: '1d6',
    damageType: 'Bludgeoning',
    range: '5ft',
  }
}

function newItem(): GearItem {
  return {
    id: crypto.randomUUID(),
    name: 'New Item',
    description: '',
    slot: null,
    tier: 'bronze',
  }
}

const inputClass = 'w-full bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 focus:border-hud-accent outline-none'
const addButton = 'font-hud text-[10px] border border-hud-accent text-hud-accent px-2 py-1 hover:bg-hud-accent hover:text-hud-bg'
const removeButton = 'font-hud text-[10px] border border-red-950 text-red-500 px-2 py-1 hover:bg-red-950/20'
