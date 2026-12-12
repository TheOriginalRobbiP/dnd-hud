import type { Attack, CheckResult, Degree } from '../types.js'
import { degreeOfSuccess, resolveCheck } from './checks.js'

/**
 * Table 37: Rank Damage Dice Scaling (p. 176).
 * Rank 1 simply grants +1 damage.
 */
export function rankDamageDie(rank: number): string {
  if (rank <= 1) return '+1'
  if (rank <= 3) return '+1d2'
  if (rank <= 5) return '+1d4'
  if (rank <= 7) return '+1d6'
  if (rank <= 9) return '+1d8'
  if (rank <= 11) return '+1d10'
  if (rank <= 13) return '+1d12'
  if (rank <= 15) return '+1d8+1d6'
  if (rank <= 17) return '+2d8'
  if (rank <= 19) return '+1d10+1d8'
  return '+2d10'
}

export interface DiceTerm {
  sign: 1 | -1
  count: number
  sides: number
  modifier: number
  raw: string
}

/** Parse a formula like "1d8+Str", "2d6+3", or "1d8+1d6". */
export function parseDice(formula: string): DiceTerm[] {
  const cleaned = formula.replace(/\s+/g, '')
  if (!cleaned) return []

  const terms: DiceTerm[] = []
  const regex = /([+-]?)(\d*)d(\d+)|([+-]?)(\d+)/gi
  let match: RegExpExecArray | null

  while ((match = regex.exec(cleaned)) !== null) {
    if (match[3]) {
      const sign: 1 | -1 = match[1] === '-' ? -1 : 1
      const count = match[2] ? Number(match[2]) : 1
      terms.push({ sign, count, sides: Number(match[3]), modifier: 0, raw: match[0] })
    } else if (match[5]) {
      const sign: 1 | -1 = match[4] === '-' ? -1 : 1
      terms.push({ sign, count: 0, sides: 0, modifier: Number(match[5]), raw: match[0] })
    }
  }

  return terms
}

/** Double the number of base damage dice for a Critical Hit (p. 79). */
export function doubleDice(formula: string): string {
  const terms = parseDice(formula)
  if (terms.length === 0) return formula

  return terms
    .map((term) => {
      if (term.sides === 0) return `${term.sign === -1 ? '-' : '+'}${term.modifier}`
      const count = term.count * 2
      return `${term.sign === -1 ? '-' : '+'}${count}d${term.sides}`
    })
    .join('')
    .replace(/^\+/, '')
}

/** Combine base damage, stat mod, rank die, and rank upgrades into a formula. */
export function attackDamageFormula(attack: Attack, rank: number, statMod: number): string {
  let formula = attack.baseDamageDice

  if (attack.upgradeDice) {
    for (const threshold of [5, 10, 15] as const) {
      if (rank >= threshold && attack.upgradeDice[threshold]) {
        formula += `+${attack.upgradeDice[threshold]}`
      }
    }
  }

  if (attack.rankDamageDie) {
    const rankDie = rankDamageDie(rank)
    if (rankDie.startsWith('+')) formula += rankDie
    else formula += `+${rankDie}`
  }

  if (statMod !== 0) formula += `${statMod >= 0 ? '+' : ''}${statMod}`

  return formula
}

export interface AttackResolution extends CheckResult {
  critical: boolean
  amazing: boolean
  nearMiss: boolean
}

/** Resolve an Attack Skill Check against a target's Evade value. */
export function resolveAttack(
  natural: number,
  rank: number,
  statMod: number,
  targetEvade: number,
  situational = 0
): AttackResolution {
  const result = resolveCheck({ natural, statMod, rank, situational, difficulty: targetEvade })
  return {
    ...result,
    critical: result.degree === 'critical',
    amazing: result.degree === 'amazing',
    nearMiss: result.degree === 'nearMiss',
  }
}

export interface EvadeResolution extends CheckResult {
  /** Extra damage equal to the Floor on a Major Fail. */
  majorFailExtraDamage: number
  /** Damage is doubled on a Critical Fail. */
  damageMultiplier: number
  minorInjury: boolean
  majorInjury: boolean
}

/**
 * Resolve an Evade Check (d20 + Dex Mod) against a Mob Attack's to-hit value.
 * p. 79: Major Fail = extra damage equal to Floor + Minor Injury;
 * Critical Fail = double damage + Major Injury.
 */
export function resolveEvade(
  natural: number,
  dexMod: number,
  attackToHit: number,
  floor: number,
  situational = 0
): EvadeResolution {
  const result = resolveCheck({ natural, statMod: dexMod, situational, difficulty: attackToHit })
  const majorFail = result.degree === 'majorFail'
  const criticalFail = result.degree === 'criticalFail'
  return {
    ...result,
    majorFailExtraDamage: majorFail ? floor : 0,
    damageMultiplier: criticalFail ? 2 : 1,
    minorInjury: majorFail,
    majorInjury: criticalFail,
  }
}

/** Mob Advantage/Disadvantage modifies the Difficulty by ±5 (p. 60). */
export function mobToHit(baseToHit: number, floor: number, advantage: 'none' | 'advantage' | 'disadvantage' = 'none'): number {
  const base = baseToHit + floor
  if (advantage === 'advantage') return base + 5
  if (advantage === 'disadvantage') return base - 5
  return base
}

/** Intervene adds 1d6 after the roll (p. 81). */
export function interveneBonus(d6: number): number {
  return Math.max(1, Math.min(6, d6))
}

/** Call a Play: roll 2d6 and keep the higher result (p. 86). */
export function callPlayBonus(first: number, second: number): number {
  return Math.max(first, second)
}

export function isAttackHit(degree: Degree): boolean {
  return degree === 'critical' || degree === 'amazing' || degree === 'standard'
}

export function degreeOfAttack(natural: number, total: number, evade: number): Degree {
  return degreeOfSuccess(natural, total, evade)
}
