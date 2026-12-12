import { statPointsForLevel } from './stats.js'

export type SkillAdvancementCadence = 'every2Hours' | 'endOfFloor'

/** p. 171: Rank 4 or lower checks every 2 hours; Rank 5+ checks at end of floor. */
export function skillAdvancementCadence(rank: number): SkillAdvancementCadence {
  return rank <= 4 ? 'every2Hours' : 'endOfFloor'
}

export interface SkillAdvancementResult {
  gained: boolean
  newRank: number
  roll: number
  difficulty: number
}

/**
 * p. 171: Roll 1d20 against the current Rank. Equal or higher gains 1 Rank,
 * up to the maximum (normally 15).
 */
export function skillAdvancementCheck(d20: number, rank: number, maxRank = 15): SkillAdvancementResult {
  const gained = d20 >= rank && rank < maxRank
  return {
    gained,
    newRank: gained ? rank + 1 : rank,
    roll: d20,
    difficulty: rank,
  }
}

/** p. 170: Grinding hours needed to attempt a Skill Advancement Check. */
export function grindHoursNeeded(rank: number): number {
  return Math.max(1, rank)
}

/** Grinding uses the same check as advancement. */
export function grindSkillCheck(d20: number, rank: number, maxRank = 15): SkillAdvancementResult {
  return skillAdvancementCheck(d20, rank, maxRank)
}

/** p. 170: Gain a Level after grinding hours equal to your current Level. */
export function grindLevelProgress(currentLevel: number, hours: number): { level: number; remainingHours: number } {
  let level = currentLevel
  let remaining = Math.max(0, hours)
  while (remaining >= level && level < 250) {
    remaining -= level
    level++
  }
  return { level, remainingHours: remaining }
}

/** p. 169: At the end of every 2 hours of play, each party member gains 1 Level. */
export function twoHourLevelUp(level: number): { level: number; statPointsGained: number } {
  return { level: level + 1, statPointsGained: 3 }
}

/** p. 169: A Third Floor or lower crawler gains 3 Stat points per Level. */
export function statPointsAtLevel(level: number): number {
  return statPointsForLevel(level)
}

export type BossTier =
  | 'neighborhood'
  | 'borough'
  | 'city'
  | 'province'
  | 'country'
  | 'floor'

/** p. 170: Levels gained for defeating a Boss. */
export const BOSS_LEVELS: Record<BossTier, number> = {
  neighborhood: 1,
  borough: 2,
  city: 3,
  province: 4,
  country: 5,
  floor: 6,
}

/**
 * p. 170: Killing another crawler grants 1d6 Levels, modified by the Level
 * difference. Maximum 15 Levels from one kill.
 */
export function crawlerKillLevels(d6: number, killerLevel: number, victimLevel: number): number {
  const difference = victimLevel - killerLevel
  const result = d6 + difference
  return Math.max(1, Math.min(15, result))
}

/** Quests grant at least 1 Level, more at GM discretion. */
export function questLevels(levels = 1): number {
  return Math.max(1, levels)
}

/** Skill Rank limits: 10 during Race/Class selection, 15 normally, 20 with unlocks. */
export const SKILL_RANK_LIMIT_CREATION = 10
export const SKILL_RANK_LIMIT_DEFAULT = 15
export const SKILL_RANK_LIMIT_UNLOCKED = 20
