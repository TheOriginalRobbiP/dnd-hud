import type { Stats, StatKey, StatMods } from '../types.js'

export const STAT_KEYS: StatKey[] = ['STR', 'DEX', 'CON', 'INT', 'CHA']

/**
 * Table 2 / Table 20: Stat Mods.
 * 1–2 +1, 3–5 +2, 6–9 +3, 10–19 +4, 20–49 +5, 50–99 +6,
 * 100–149 +7, 150–199 +8, 200–299 +9, 300+ +10.
 */
export function statMod(score: number): number {
  if (score <= 2) return 1
  if (score <= 5) return 2
  if (score <= 9) return 3
  if (score <= 19) return 4
  if (score <= 49) return 5
  if (score <= 99) return 6
  if (score <= 149) return 7
  if (score <= 199) return 8
  if (score <= 299) return 9
  return 10
}

export function statMods(stats: Stats): StatMods {
  return {
    STR: statMod(stats.STR),
    DEX: statMod(stats.DEX),
    CON: statMod(stats.CON),
    INT: statMod(stats.INT),
    CHA: statMod(stats.CHA),
  }
}

export function totalStatPoints(stats: Stats): number {
  return STAT_KEYS.reduce((sum, key) => sum + stats[key], 0)
}

/** Standard array from p. 109. */
export const STANDARD_ARRAY: number[] = [2, 3, 4, 5, 6]

/** 27 points for a fresh Level 10 Third Floor crawler (p. 128). */
export function statPointsForLevel(level: number): number {
  return Math.max(0, level - 1) * 3
}

export function applyStatPoints(stats: Stats, points: Partial<Stats>): Stats {
  return {
    STR: stats.STR + (points.STR ?? 0),
    DEX: stats.DEX + (points.DEX ?? 0),
    CON: stats.CON + (points.CON ?? 0),
    INT: stats.INT + (points.INT ?? 0),
    CHA: stats.CHA + (points.CHA ?? 0),
  }
}

/** Max Mana equals the Enhanced Intelligence score (p. 111). */
export function maxMana(stats: Stats): number {
  return stats.INT
}

/** Evade is d20 + Dex Mod; the score itself is not a Skill (p. 110). */
export function evadeBonus(stats: Stats): number {
  return statMod(stats.DEX)
}

/** Base Move is 20 ft; Step is 10 ft (p. 112). */
export const BASE_MOVE = 20
export const BASE_STEP = 10

/** Starting Popularity = Cha Mod × 2 (p. 116). */
export function startingPopularity(stats: Stats): number {
  return statMod(stats.CHA) * 2
}

/** AI Favor for a Human crawler starts at 1 (p. 112). */
export const STARTING_AI_FAVOR = 1
