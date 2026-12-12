import type { CheckResult, Degree } from '../types.js'

export type CheckKind = 'stat' | 'unopposed' | 'opposed' | 'evade'

export interface DifficultyInput {
  kind: CheckKind
  floor: number
  /** Antagonist's relevant Stat Mod, Spell Rank, size class, etc. */
  antagonistMod?: number
}

/**
 * p. 59:
 *  Stat Check:        10 + Floor
 *  Unopposed Check:   10 + (Floor × 2)
 *  Opposed Check:     10 + antagonist's relevant Stat Mod + Floor
 *  Evade (Mob):       10 + Dex Mod + Floor
 */
export function difficulty({ kind, floor, antagonistMod = 0 }: DifficultyInput): number {
  switch (kind) {
    case 'stat':
      return 10 + floor
    case 'unopposed':
      return 10 + floor * 2
    case 'opposed':
      return 10 + antagonistMod + floor
    case 'evade':
      return 10 + antagonistMod + floor
  }
}

export type RollMode = 'normal' | 'advantage' | 'disadvantage'

export function pickRoll(first: number, second: number, mode: RollMode): number {
  if (mode === 'advantage') return Math.max(first, second)
  if (mode === 'disadvantage') return Math.min(first, second)
  return first
}

/**
 * p. 60: degrees of success and failure.
 * Natural 20 is always a Critical Hit; Natural 1 is always a Critical Fail.
 * A total that meets or beats the Difficulty is a Success.
 */
export function degreeOfSuccess(natural: number, total: number, difficultyValue: number): Degree {
  if (natural === 20) return 'critical'
  if (natural === 1) return 'criticalFail'
  if (total >= difficultyValue + 10) return 'amazing'
  if (total >= difficultyValue) return 'standard'

  const miss = difficultyValue - total
  if (miss <= 2) return 'nearMiss'
  if (miss <= 9) return 'fail'
  return 'majorFail'
}

export function isSuccess(degree: Degree): boolean {
  return degree === 'critical' || degree === 'amazing' || degree === 'standard'
}

export interface CheckInput {
  natural: number
  statMod: number
  rank?: number
  situational?: number
  difficulty: number
  /** For display only; the caller usually adds it into statMod/rank. */
  label?: string
}

export function resolveCheck({
  natural,
  statMod,
  rank = 0,
  situational = 0,
  difficulty: difficultyValue,
}: CheckInput): CheckResult {
  const total = natural + statMod + rank + situational
  const degree = degreeOfSuccess(natural, total, difficultyValue)
  return {
    natural,
    total,
    difficulty: difficultyValue,
    degree,
    success: isSuccess(degree),
    margin: total - difficultyValue,
  }
}

/** Party Skill Check: half or more of the party must succeed (p. 59). */
export function partyCheckSucceeds(successes: number, partySize: number): boolean {
  if (partySize <= 0) return false
  return successes >= Math.ceil(partySize / 2)
}

/**
 * Mob Advantage/Disadvantage: add or subtract 5 from the Difficulty of the
 * Mob's Action, Evade, or other relevant quality (p. 60).
 */
export function mobDifficultyModifier(mode: RollMode): number {
  if (mode === 'advantage') return 5
  if (mode === 'disadvantage') return -5
  return 0
}

export const DEGREE_LABELS: Record<Degree, string> = {
  critical: 'Critical Hit',
  amazing: 'Amazing Success',
  standard: 'Standard Success',
  nearMiss: 'Near Miss',
  fail: 'Standard Fail',
  majorFail: 'Major Fail',
  criticalFail: 'Critical Fail',
}

export const DEGREE_COLOURS: Record<Degree, string> = {
  critical: '#fbbf24',
  amazing: '#22c55e',
  standard: '#22d3ee',
  nearMiss: '#f59e0b',
  fail: '#f97316',
  majorFail: '#ef4444',
  criticalFail: '#a855f7',
}
