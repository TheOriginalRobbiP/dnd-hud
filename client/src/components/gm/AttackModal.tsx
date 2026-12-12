import { useMemo, useState } from 'react'
import type { Crawler, MobStatBlock, StatKey, WSMessage } from '../../types'
import { statMod } from '../../shared/rules/stats'
import { DEGREE_COLOURS, DEGREE_LABELS } from '../../shared/rules/checks'
import { attackDamageFormula, doubleDice, parseDice, resolveAttack, resolveEvade } from '../../shared/rules/combat'
import type { Degree } from '../../types'

export interface AttackTarget {
  id: string
  name: string
  evade: number
  dr: number
  kind: 'crawler' | 'mob'
  dexMod?: number
}

interface AttackModalProps {
  mode: 'crawler' | 'mob'
  crawler?: Crawler
  mob?: MobStatBlock
  targets: AttackTarget[]
  floor: number
  send: (msg: WSMessage) => void
  onClose: () => void
}

interface AttackResult {
  natural: number
  total: number
  difficulty: number
  degree: Degree
  hit: boolean
  damageFormula: string
  damage: number
  damageRolls: string[]
  applied: boolean
}

function d20() {
  return 1 + Math.floor(Math.random() * 20)
}

function evalFlat(value: string, floor: number): number {
  const replaced = value.replace(/F/gi, String(floor))
  const matches = replaced.match(/[+-]?\d+/g) ?? []
  return matches.reduce((sum, token) => sum + Number(token), 0)
}

function rollFormula(formula: string, floor: number): { total: number; rolls: string[] } {
  if (!formula || /no damage/i.test(formula)) return { total: 0, rolls: [] }
  const cleaned = formula.replace(/F/gi, String(floor))
  const terms = parseDice(cleaned)
  let total = 0
  const rolls: string[] = []
  for (const term of terms) {
    if (term.sides === 0) {
      total += term.sign * term.modifier
      continue
    }
    let sum = 0
    for (let index = 0; index < term.count; index++) {
      const roll = 1 + Math.floor(Math.random() * term.sides)
      sum += roll
      rolls.push(`d${term.sides}:${roll}`)
    }
    total += term.sign * sum
  }
  return { total: Math.max(0, total), rolls }
}

export function AttackModal({ mode, crawler, mob, targets, floor, send, onClose }: AttackModalProps) {
  const attacks = useMemo(
    () => (mode === 'crawler' ? (crawler?.attacks ?? []) : (mob?.attacks ?? [])),
    [mode, crawler, mob],
  )
  const [attackIndex, setAttackIndex] = useState(0)
  const [targetId, setTargetId] = useState(targets[0]?.id ?? '')
  const [result, setResult] = useState<AttackResult | null>(null)

  const target = targets.find((entry) => entry.id === targetId)
  const attack = attacks[attackIndex]
  const attackerName = mode === 'crawler' ? crawler?.crawlerName : mob?.name

  const manaCost = mode === 'crawler' ? (crawler?.attacks[attackIndex]?.manaCost ?? 0) : 0
  const insufficientMana = mode === 'crawler' && manaCost > (crawler?.currentMana ?? 0)

  const roll = () => {
    if (!target || !attack) return
    setResult(null)

    if (mode === 'crawler' && crawler) {
      const attackEntry = crawler.attacks[attackIndex]
      const stat = attackEntry.stat as StatKey
      const modifier = statMod(crawler.enhancedStats?.[stat] ?? crawler.stats[stat])
      const natural = d20()
      const resolution = resolveAttack(natural, attackEntry.rank, modifier, target.evade)
      let formula = attackDamageFormula(attackEntry, attackEntry.rank, modifier)
      if (resolution.critical) formula = doubleDice(formula)
      if (resolution.amazing) formula += `+${floor}`
      const damage = rollFormula(formula, floor)
      setResult({
        natural,
        total: resolution.total,
        difficulty: resolution.difficulty,
        degree: resolution.degree,
        hit: resolution.success,
        damageFormula: formula,
        damage: damage.total,
        damageRolls: damage.rolls,
        applied: false,
      })
      return
    }

    if (mode === 'mob' && mob) {
      const attackEntry = mob.attacks[attackIndex]
      const natural = d20()
      const dexMod = target.dexMod ?? 0
      const toHit = evalFlat(attackEntry.toHit, floor)
      const resolution = resolveEvade(natural, dexMod, toHit, floor)
      const hit = !resolution.success
      if (!hit) {
        setResult({
          natural,
          total: resolution.total,
          difficulty: resolution.difficulty,
          degree: resolution.degree,
          hit: false,
          damageFormula: '',
          damage: 0,
          damageRolls: [],
          applied: false,
        })
        return
      }
      const base = rollFormula(attackEntry.damage, floor)
      const damage = (base.total + resolution.majorFailExtraDamage) * resolution.damageMultiplier
      setResult({
        natural,
        total: resolution.total,
        difficulty: resolution.difficulty,
        degree: resolution.degree,
        hit: true,
        damageFormula: attackEntry.damage,
        damage,
        damageRolls: base.rolls,
        applied: false,
      })
    }
  }

  const apply = () => {
    if (!result?.hit || result.applied || !target) return
    if (mode === 'crawler' && crawler) {
      send({ type: 'mob_damage', mobId: target.id, damage: result.damage })
      if (manaCost > 0) {
        send({ type: 'mana_update', charId: crawler.id, mana: Math.max(0, crawler.currentMana - manaCost) })
      }
    } else {
      send({ type: 'hb_damage', charId: target.id, damage: result.damage })
    }
    setResult({ ...result, applied: true })
  }

  return (
    <div className="fixed inset-0 bg-hud-bg/90 z-[60] flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-lg bg-hud-panel border border-hud-border p-4 flex flex-col gap-3" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <div className="font-hud text-hud-accent tracking-widest text-sm">
              {mode === 'crawler' ? 'CRAWLER ATTACK' : 'MOB ATTACK'}
            </div>
            <div className="font-hud text-xs text-hud-muted">{attackerName}</div>
          </div>
          <button onClick={onClose} className="font-hud text-hud-muted hover:text-red-400">✕</button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 font-hud text-[10px] text-hud-muted">
            ATTACK
            <select
              value={attackIndex}
              onChange={(event) => { setAttackIndex(Number(event.target.value)); setResult(null) }}
              className={inputClass}
            >
              {attacks.map((entry, index) => (
                <option key={`${entry.name}-${index}`} value={index}>
                  {entry.name} {mode === 'crawler' ? `(Rank ${(entry as any).rank})` : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 font-hud text-[10px] text-hud-muted">
            TARGET
            <select value={targetId} onChange={(event) => { setTargetId(event.target.value); setResult(null) }} className={inputClass}>
              {targets.map((entry) => (
                <option key={entry.id} value={entry.id}>{entry.name}</option>
              ))}
            </select>
          </label>
        </div>

        {target && (
          <div className="font-hud text-[10px] text-hud-muted">
            {mode === 'crawler'
              ? `Target Evade ${target.evade} · DR ${target.dr}`
              : `Crawler Evade d20 ${target.dexMod != null && target.dexMod >= 0 ? '+' : ''}${target.dexMod ?? 0} vs ${attack ? evalFlat((attack as any).toHit ?? '0', floor) : '—'} · DR ${target.dr}`}
          </div>
        )}

        {insufficientMana && (
          <div className="font-hud text-xs text-red-400 border border-red-950 bg-red-950/20 p-2">
            Not enough Mana ({crawler?.currentMana}/{manaCost}).
          </div>
        )}

        <button
          onClick={roll}
          disabled={!target || !attack || insufficientMana}
          className="font-hud text-sm border border-hud-accent text-hud-accent py-2 hover:bg-hud-accent hover:text-hud-bg disabled:opacity-40"
        >
          {mode === 'crawler' ? 'ROLL ATTACK' : 'ROLL EVADE'}
        </button>

        {result && (
          <div className="border p-3 flex flex-col gap-2" style={{ borderColor: DEGREE_COLOURS[result.degree] }}>
            <div className="flex items-center justify-between">
              <div className="font-hud text-lg" style={{ color: DEGREE_COLOURS[result.degree] }}>
                {DEGREE_LABELS[result.degree]}
              </div>
              <div className="font-hud text-2xl text-hud-text">{result.total}</div>
            </div>
            <div className="font-hud text-xs text-hud-muted">
              d20 {result.natural} vs {result.difficulty} · {result.hit ? 'HIT' : 'MISS'}
            </div>
            {result.hit && (
              <div className="font-hud text-xs text-hud-text">
                Damage: <span className="text-hud-accent font-bold">{result.damage}</span>
                <span className="text-hud-muted"> ({result.damageFormula})</span>
                {result.damageRolls.length > 0 && <span className="text-hud-muted text-[10px]"> [{result.damageRolls.join(', ')}]</span>}
              </div>
            )}
            <button
              onClick={apply}
              disabled={!result.hit || result.applied}
              className="font-hud text-sm border border-hud-border text-hud-text py-2 hover:border-hud-accent hover:text-hud-accent disabled:opacity-40"
            >
              {result.applied ? 'APPLIED' : 'APPLY DAMAGE'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

const inputClass = 'w-full bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 focus:border-hud-accent outline-none'
