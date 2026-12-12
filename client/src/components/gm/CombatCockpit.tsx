import { useMemo, useState } from 'react'
import type { AppState, CombatState, Condition, MobStatBlock, WSMessage } from '../../types'
import { statMod } from '../../shared/rules/stats'
import { CONDITION_TEMPLATES, conditionTickDamage, conditionTickLabel } from '../../shared/data/conditions'
import { HealthSlots } from '../shared/HealthSlots'
import { AttackModal, type AttackTarget } from './AttackModal'

interface CombatCockpitProps {
  state: AppState
  send: (msg: WSMessage) => void
}

function d20() {
  return 1 + Math.floor(Math.random() * 20)
}

function mobHealth(mob: MobStatBlock) {
  const value = Math.max(1, mob.healthSlotValue)
  return Array.from({ length: Math.max(1, mob.healthSlots) }, (_, index) => ({
    value,
    marked: index < Math.max(0, mob.markedSlots),
  }))
}

export function CombatCockpit({ state, send }: CombatCockpitProps) {
  const combat = (state.floor.encounter ?? {}).combat as CombatState | undefined
  const [attackOpen, setAttackOpen] = useState(false)
  const [conditionName, setConditionName] = useState(CONDITION_TEMPLATES[0]?.name ?? '')
  const [conditionRounds, setConditionRounds] = useState(3)

  const activeCrawlers = state.crawlers.filter((crawler) => crawler.isActive !== false)
  const mobs = state.floor.activeMobs

  const currentCombatant = combat?.combatants[combat.turnIndex]
  const currentCrawler = currentCombatant?.kind === 'crawler'
    ? activeCrawlers.find((crawler) => crawler.id === currentCombatant.id)
    : undefined
  const currentMob = currentCombatant?.kind === 'mob'
    ? mobs.find((mob) => mob.id === currentCombatant.id)
    : undefined

  const targets: AttackTarget[] = useMemo(() => {
    if (!currentCombatant) return []
    if (currentCombatant.kind === 'crawler') {
      return mobs.map((mob) => ({
        id: mob.id,
        name: mob.name,
        evade: Number.parseInt(String(mob.evade), 10) || 10,
        dr: mob.dr,
        kind: 'mob' as const,
      }))
    }
    return activeCrawlers.map((crawler) => {
      const dexMod = statMod(crawler.enhancedStats?.DEX ?? crawler.stats.DEX)
      return {
        id: crawler.id,
        name: crawler.crawlerName,
        evade: 10 + dexMod + crawler.floor,
        dr: crawler.dr,
        kind: 'crawler' as const,
        dexMod,
      }
    })
  }, [currentCombatant, mobs, activeCrawlers])

  const startCombat = () => {
    const combatants = [
      ...activeCrawlers.map((crawler) => ({
        id: crawler.id,
        kind: 'crawler' as const,
        name: crawler.crawlerName,
        initiative: d20() + statMod(crawler.enhancedStats?.DEX ?? crawler.stats.DEX),
        actionsUsed: 0,
      })),
      ...mobs.map((mob) => ({
        id: mob.id,
        kind: 'mob' as const,
        name: mob.name,
        initiative: d20() + statMod(mob.statMods?.DEX ?? 4),
        actionsUsed: 0,
      })),
    ].sort((a, b) => b.initiative - a.initiative)

    if (combatants.length === 0) return
    send({
      type: 'combat_update',
      combat: { active: true, round: 1, turnIndex: 0, combatants },
    })
  }

  const updateCombat = (next: CombatState) => send({ type: 'combat_update', combat: next })

  const nextTurn = () => {
    if (!combat) return
    if (combat.turnIndex + 1 >= combat.combatants.length) {
      send({ type: 'combat_end_round' })
      return
    }
    updateCombat({ ...combat, turnIndex: combat.turnIndex + 1 })
  }

  const prevTurn = () => {
    if (!combat || combat.turnIndex === 0) return
    updateCombat({ ...combat, turnIndex: combat.turnIndex - 1 })
  }

  const useAction = () => {
    if (!combat || !currentCombatant) return
    updateCombat({
      ...combat,
      combatants: combat.combatants.map((combatant) =>
        combatant.id === currentCombatant.id
          ? { ...combatant, actionsUsed: Math.min(2, combatant.actionsUsed + 1) }
          : combatant,
      ),
    })
  }

  const resetActions = () => {
    if (!combat || !currentCombatant) return
    updateCombat({
      ...combat,
      combatants: combat.combatants.map((combatant) =>
        combatant.id === currentCombatant.id ? { ...combatant, actionsUsed: 0 } : combatant,
      ),
    })
  }

  const addCondition = () => {
    if (!currentCrawler) return
    const template = CONDITION_TEMPLATES.find((entry) => entry.name === conditionName)
    if (!template) return
    const condition: Condition = {
      id: crypto.randomUUID(),
      name: template.name,
      kind: template.kind,
      description: template.description,
      duration: template.duration,
      stackable: template.stackable,
      tickDamage: template.tickDamage,
      rounds: Math.max(1, conditionRounds),
    }
    send({ type: 'condition_add', charId: currentCrawler.id, condition })
  }

  const tickPreview = activeCrawlers
    .map((crawler) => ({
      crawler,
      ticks: crawler.conditions
        .map((condition) => ({
          condition,
          label: conditionTickLabel(condition, state.floor.floorNumber),
        }))
        .filter((entry): entry is { condition: Condition; label: string } => Boolean(entry.label)),
    }))
    .filter((entry) => entry.ticks.length > 0)

  if (!combat?.active) {
    return (
      <div className="flex flex-col gap-4 max-w-3xl">
        <div className="border border-hud-border bg-hud-panel p-4">
          <div className="font-hud text-xs text-hud-muted tracking-widest">COMBAT COCKPIT</div>
          <div className="font-hud text-2xl text-hud-accent mt-1">No combat active</div>
          <p className="font-hud text-xs text-hud-muted mt-2">
            Roll initiative for every active crawler and every mob currently on the floor.
            You can add or remove mobs from the LOCATION or CONTENT tabs first.
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <button onClick={startCombat} disabled={activeCrawlers.length + mobs.length === 0} className={primaryButton}>
              ROLL INITIATIVE &amp; START
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="border border-hud-border bg-hud-panel p-3">
            <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">CRAWLERS ({activeCrawlers.length})</div>
            {activeCrawlers.map((crawler) => (
              <div key={crawler.id} className="font-hud text-xs text-hud-text border-b border-hud-border/30 py-1">
                {crawler.crawlerName} <span className="text-hud-muted">· DEX {statMod(crawler.enhancedStats?.DEX ?? crawler.stats.DEX) >= 0 ? '+' : ''}{statMod(crawler.enhancedStats?.DEX ?? crawler.stats.DEX)}</span>
              </div>
            ))}
          </div>
          <div className="border border-hud-border bg-hud-panel p-3">
            <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">MOBS ({mobs.length})</div>
            {mobs.length === 0 && <div className="font-hud text-xs text-hud-muted italic">Spawn mobs from LOCATION or CONTENT first.</div>}
            {mobs.map((mob) => (
              <div key={mob.id} className="font-hud text-xs text-hud-text border-b border-hud-border/30 py-1">
                {mob.name} <span className="text-hud-muted">· Lvl {mob.level}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {attackOpen && (currentCrawler || currentMob) && (
        <AttackModal
          mode={currentCombatant?.kind === 'crawler' ? 'crawler' : 'mob'}
          crawler={currentCrawler}
          mob={currentMob}
          targets={targets}
          floor={state.floor.floorNumber}
          send={send}
          onClose={() => setAttackOpen(false)}
        />
      )}

      <div className="border border-hud-border bg-hud-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-hud text-xs text-hud-muted tracking-widest">ROUND</div>
          <div className="font-hud text-3xl text-hud-accent">{combat.round}</div>
        </div>
        <div className="min-w-0">
          <div className="font-hud text-xs text-hud-muted tracking-widest">CURRENT TURN</div>
          <div className="font-hud text-xl text-hud-text truncate">{currentCombatant?.name ?? '—'}</div>
          <div className="font-hud text-xs text-hud-muted">
            {currentCombatant?.kind === 'crawler' ? 'CRAWLER' : 'MOB'} · ACTIONS {currentCombatant?.actionsUsed ?? 0}/2
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={prevTurn} disabled={combat.turnIndex === 0} className={secondaryButton}>← PREV</button>
          <button onClick={useAction} disabled={(currentCombatant?.actionsUsed ?? 0) >= 2} className={secondaryButton}>USE ACTION</button>
          <button onClick={resetActions} className={secondaryButton}>RESET ACTIONS</button>
          <button onClick={nextTurn} className={primaryButton}>NEXT TURN →</button>
          <button onClick={() => send({ type: 'combat_end_round' })} className={secondaryButton}>END ROUND</button>
          <button onClick={() => send({ type: 'combat_update', combat: null })} className={dangerButton}>END COMBAT</button>
        </div>
      </div>

      {tickPreview.length > 0 && (
        <div className="border border-amber-900 bg-amber-950/10 p-3">
          <div className="font-hud text-xs text-amber-400 tracking-widest mb-1">
            END-OF-ROUND CONDITION DAMAGE
          </div>
          <div className="flex flex-col gap-1">
            {tickPreview.map(({ crawler, ticks }) => (
              <div key={crawler.id} className="font-hud text-xs text-hud-muted">
                <span className="text-hud-text">{crawler.crawlerName}</span>{' '}
                {ticks.map(({ condition, label }) => `${condition.name} ${label}`).join(' · ')}
              </div>
            ))}
          </div>
          <div className="font-hud text-[0.6875rem] text-hud-muted mt-1">
            Applied automatically when the round ends. DR applies unless the condition bypasses it.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[320px_1fr] gap-4">
        <div className="border border-hud-border bg-hud-panel p-3">
          <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">TURN ORDER</div>
          <div className="flex flex-col gap-1">
            {combat.combatants.map((combatant, index) => (
              <button
                key={combatant.id}
                onClick={() => updateCombat({ ...combat, turnIndex: index })}
                className={`text-left px-2 py-1 border transition-colors ${
                  index === combat.turnIndex
                    ? 'border-hud-accent bg-hud-bg text-hud-accent'
                    : 'border-hud-border/40 text-hud-muted hover:text-hud-text'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-hud text-xs truncate">{combatant.name}</span>
                  <span className="font-hud text-xs">{combatant.initiative}</span>
                </div>
                <div className="font-hud text-[0.6875rem] text-hud-muted">
                  {combatant.kind.toUpperCase()} · ACTIONS {combatant.actionsUsed}/2
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="border border-hud-border bg-hud-panel p-4 flex flex-col gap-3">
          {currentCrawler && (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-hud text-lg text-hud-accent">{currentCrawler.crawlerName}</div>
                  <div className="font-hud text-xs text-hud-muted">
                    LVL {currentCrawler.level} {currentCrawler.className} · DR {currentCrawler.dr} · MANA {currentCrawler.currentMana}/{currentCrawler.maxMana}
                  </div>
                </div>
                <button onClick={() => setAttackOpen(true)} disabled={targets.length === 0} className={primaryButton}>
                  ATTACK
                </button>
              </div>
              <HealthSlots health={currentCrawler.health} showValues />
              <div className="flex flex-wrap gap-1">
                {currentCrawler.attacks.map((attack) => (
                  <span key={attack.id} className="font-hud text-xs border border-hud-border px-2 py-1 text-hud-muted">
                    {attack.name} · {attack.baseDamageDice} · Rank {attack.rank}
                  </span>
                ))}
              </div>
              <div>
                <div className="font-hud text-xs text-hud-muted tracking-widest mb-1">CONDITIONS</div>
                <div className="flex flex-wrap gap-1 mb-2">
                  {currentCrawler.conditions.length === 0 && <span className="font-hud text-xs text-hud-muted italic">None</span>}
                  {currentCrawler.conditions.map((condition) => (
                    <button
                      key={condition.id}
                      onClick={() => send({ type: 'condition_remove', charId: currentCrawler.id, conditionId: condition.id })}
                      title={
                        conditionTickDamage(condition)
                          ? `Ticks at end of round: ${conditionTickLabel(condition, state.floor.floorNumber)}`
                          : 'Remove condition'
                      }
                      className={`font-hud text-xs border px-2 py-0.5 ${condition.kind === 'buff' ? 'border-green-800 text-green-400' : 'border-red-900 text-red-400'}`}
                    >
                      {condition.name}{condition.rounds != null ? ` (${condition.rounds}r)` : ''}{conditionTickDamage(condition) ? ' ↻' : ''} ✕
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  <select value={conditionName} onChange={(event) => setConditionName(event.target.value)} className={inputClass}>
                    {CONDITION_TEMPLATES.map((template) => <option key={template.name} value={template.name}>{template.name}</option>)}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={conditionRounds}
                    onChange={(event) => setConditionRounds(Number(event.target.value))}
                    className="w-16 bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-1 outline-none"
                    title="Rounds"
                  />
                  <button onClick={addCondition} className={secondaryButton}>ADD</button>
                </div>
              </div>
            </>
          )}

          {currentMob && (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-hud text-lg text-red-400">{currentMob.name}</div>
                  <div className="font-hud text-xs text-hud-muted">
                    {currentMob.kind} · LVL {currentMob.level} · DR {currentMob.dr} · EVADE {currentMob.evade}
                  </div>
                </div>
                <button onClick={() => setAttackOpen(true)} disabled={targets.length === 0} className={primaryButton}>
                  MOB ATTACK
                </button>
              </div>
              <HealthSlots health={mobHealth(currentMob)} showValues />
              <div className="font-hud text-xs text-hud-muted">
                {currentMob.markedSlots}/{currentMob.healthSlots} slots marked
              </div>
              <div className="flex flex-col gap-1">
                {currentMob.attacks.map((attack) => (
                  <div key={attack.name} className="font-hud text-xs text-hud-muted border border-hud-border/40 p-1">
                    <span className="text-hud-text">{attack.name}</span> · {attack.toHit} · {attack.damage} · {attack.range}
                  </div>
                ))}
              </div>
            </>
          )}

          {!currentCrawler && !currentMob && (
            <div className="font-hud text-xs text-hud-muted italic">
              This combatant is no longer on the floor. End combat or start a new encounter.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const inputClass = 'bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-1 focus:border-hud-accent outline-none'
const primaryButton = 'font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg disabled:opacity-40'
const secondaryButton = 'font-hud text-xs border border-hud-border text-hud-muted px-3 py-2 hover:border-hud-accent hover:text-hud-accent disabled:opacity-40'
const dangerButton = 'font-hud text-xs border border-red-800 text-red-400 px-3 py-2 hover:bg-red-950/30'
