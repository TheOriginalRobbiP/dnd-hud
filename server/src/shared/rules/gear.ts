import type { GearItem, GearSlot, HealthSlot, Stats } from '../types.js'
import { applyStatBonuses } from './creation.js'
import { STAT_KEYS, statMod, statMods } from './stats.js'
import { createHealthBar } from './health.js'

/** Sum the stat bonuses of every equipped item. */
export function equippedStatBonuses(
  gear: Partial<Record<GearSlot, GearItem | null | undefined>>,
): Partial<Stats> {
  const total: Partial<Stats> = {}
  const seen = new Set<string>()
  for (const item of Object.values(gear ?? {})) {
    if (!item?.statBonuses || seen.has(item.id)) continue
    seen.add(item.id)
    for (const key of STAT_KEYS) {
      const amount = item.statBonuses[key]
      if (!amount) continue
      total[key] = (total[key] ?? 0) + amount
    }
  }
  return total
}

/** True when the crawler has at least one equipped item granting a stat bonus. */
export function hasEquippedStatBonuses(
  gear: Partial<Record<GearSlot, GearItem | null | undefined>>,
): boolean {
  return STAT_KEYS.some((key) => (equippedStatBonuses(gear)[key] ?? 0) !== 0)
}

/** Sum the DR of every equipped item, counting each physical item once. */
export function equippedDr(
  gear: Partial<Record<GearSlot, GearItem | null | undefined>>,
): number {
  const seen = new Set<string>()
  let total = 0
  for (const item of Object.values(gear ?? {})) {
    if (!item?.dr || seen.has(item.id)) continue
    seen.add(item.id)
    total += item.dr
  }
  return total
}

/** Base DR plus equipped gear DR. */
export function totalDr(
  baseDr: number,
  gear: Partial<Record<GearSlot, GearItem | null | undefined>>,
): number {
  return Math.max(0, Number(baseDr) || 0) + equippedDr(gear)
}

/** Base stats plus equipped gear. This is the authoritative Enhanced Stats source. */
export function enhancedStatsFromGear(
  baseStats: Stats,
  gear: Partial<Record<GearSlot, GearItem | null | undefined>>,
): Stats {
  return applyStatBonuses(baseStats, equippedStatBonuses(gear))
}

/**
 * Rebuild the Health Bar at a new Con Mod while preserving which slots are
 * marked. Empty bars are rebuilt from scratch.
 */
export function healthAtConMod(health: HealthSlot[], conMod: number): HealthSlot[] {
  const value = Math.max(1, conMod)
  if (!Array.isArray(health) || health.length === 0) return createHealthBar(value)
  return health.map((slot) => ({ ...slot, value }))
}

/** Derived values that follow from Enhanced Stats. */
export function deriveEquippedStats(
  baseStats: Stats,
  gear: Partial<Record<GearSlot, GearItem | null | undefined>>,
): {
  enhancedStats: Stats
  statMods: ReturnType<typeof statMods>
  conMod: number
} {
  const enhancedStats = enhancedStatsFromGear(baseStats, gear)
  return {
    enhancedStats,
    statMods: statMods(enhancedStats),
    conMod: statMod(enhancedStats.CON),
  }
}
