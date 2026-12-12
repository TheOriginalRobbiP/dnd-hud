import type { HealthSlot } from '../types.js'

export const HEALTH_SLOTS = 10

/**
 * p. 94: A crawler has 10 Health Bar slots, each worth their Con Mod.
 * The bar runs left (10%) to right (100%); damage marks from right to left.
 */
export function createHealthBar(conMod: number): HealthSlot[] {
  const value = Math.max(1, conMod)
  return Array.from({ length: HEALTH_SLOTS }, () => ({ value, marked: false }))
}

export function totalHealth(slots: HealthSlot[]): number {
  return slots.reduce((sum, slot) => sum + slot.value, 0)
}

export function remainingHealth(slots: HealthSlot[]): number {
  return slots.reduce((sum, slot) => (slot.marked ? sum : sum + slot.value), 0)
}

export function slotsRemaining(slots: HealthSlot[]): number {
  return slots.filter((slot) => !slot.marked).length
}

export function isDying(slots: HealthSlot[]): boolean {
  return slots.length > 0 && slots.every((slot) => slot.marked)
}

/** p. 94: A Dying crawler lasts a number of rounds equal to their Con Mod. */
export function dyingRounds(conMod: number): number {
  return Math.max(1, conMod)
}

export interface DamageResult {
  slots: HealthSlot[]
  slotsLost: number
  /** Total value of the slots that were marked. */
  damageApplied: number
  /** Damage left over after all available slots were marked. */
  overflow: number
  /** Damage after DR/elemental resistance, before slot thresholds. */
  effectiveDamage: number
}

/**
 * p. 94: Apply damage to the Health Bar.
 * If the remaining damage is less than one slot's value, no damage is taken.
 * Mark slots from right to left; excess damage is lost.
 */
export function applyDamage(slots: HealthSlot[], damage: number, dr = 0): DamageResult {
  const effectiveDamage = Math.max(0, damage - Math.max(0, dr))
  let incoming = effectiveDamage
  let slotsLost = 0
  let damageApplied = 0

  const next = slots.map((slot) => ({ ...slot }))

  for (let i = next.length - 1; i >= 0; i--) {
    if (next[i].marked) continue
    if (incoming < next[i].value) break
    next[i].marked = true
    incoming -= next[i].value
    damageApplied += next[i].value
    slotsLost++
  }

  return {
    slots: next,
    slotsLost,
    damageApplied,
    overflow: incoming,
    effectiveDamage,
  }
}

/**
 * p. 94: Healing is always done by slots. Erase lost bars from red to green,
 * so the leftmost marked slot is restored first.
 */
export function healSlots(slots: HealthSlot[], count: number): { slots: HealthSlot[]; healed: number } {
  let remaining = Math.max(0, count)
  let healed = 0
  const next = slots.map((slot) => ({ ...slot }))

  for (let i = 0; i < next.length; i++) {
    if (!next[i].marked) continue
    if (remaining <= 0) break
    next[i].marked = false
    remaining--
    healed++
  }

  return { slots: next, healed }
}

/** Healing expressed as a percentage of the Health Bar (e.g. Heal = 20%). */
export function healPercent(slots: HealthSlot[], percent: number): { slots: HealthSlot[]; healed: number } {
  const count = Math.floor((slots.length * Math.max(0, percent)) / 100)
  return healSlots(slots, count)
}

export function reviveAtPercent(slots: HealthSlot[], percent = 10): HealthSlot[] {
  const healed = healPercent(slots, percent)
  return healed.slots
}

export interface RestResult {
  health: HealthSlot[]
  mana: number
  removesFatigued: boolean
  recoversLongTermInjuries: boolean
}

/** p. 94: Short Rest (2 hours) — heal 5 HB slots, regain half Mana (rounded down). */
export function shortRest(slots: HealthSlot[], mana: number, maxMana: number): RestResult {
  const healed = healSlots(slots, 5)
  return {
    health: healed.slots,
    mana: Math.min(maxMana, mana + Math.floor(maxMana / 2)),
    removesFatigued: false,
    recoversLongTermInjuries: false,
  }
}

/** p. 94: Long Rest (8 hours) — full Health Bar and Mana; removes Fatigued. */
export function longRest(slots: HealthSlot[], maxMana: number): RestResult {
  return {
    health: slots.map((slot) => ({ ...slot, marked: false })),
    mana: maxMana,
    removesFatigued: true,
    recoversLongTermInjuries: false,
  }
}

/** p. 94: Full Day's Rest (30 hours) — full recovery and long-term injuries. */
export function fullDayRest(slots: HealthSlot[], maxMana: number): RestResult {
  return {
    health: slots.map((slot) => ({ ...slot, marked: false })),
    mana: maxMana,
    removesFatigued: true,
    recoversLongTermInjuries: true,
  }
}

/** p. 95: Each full hour outside combat recovers 1 HB slot and 5 Mana. */
export function restHour(slots: HealthSlot[], mana: number, maxMana: number): { health: HealthSlot[]; mana: number } {
  const healed = healSlots(slots, 1)
  return { health: healed.slots, mana: Math.min(maxMana, mana + 5) }
}

export interface DefenseInput {
  dr?: number
  /** Elemental resistance halves damage of the matching type. */
  resistant?: boolean
  /** Vulnerability doubles damage of the matching type. */
  vulnerable?: boolean
  immune?: boolean
  /** Some effects (notably debuffs) bypass DR. */
  bypassDR?: boolean
}

/** p. 93: DR first, then elemental resistance, then vulnerability, then immunity. */
export function damageAfterDefenses(damage: number, defenses: DefenseInput = {}): number {
  if (defenses.immune) return 0
  let result = Math.max(0, damage)
  if (!defenses.bypassDR) result = Math.max(0, result - (defenses.dr ?? 0))
  if (defenses.resistant) result = Math.floor(result / 2)
  if (defenses.vulnerable) result = result * 2
  return result
}

export function markSlot(slots: HealthSlot[], index: number): HealthSlot[] {
  if (index < 0 || index >= slots.length) return slots
  return slots.map((slot, i) => (i === index ? { ...slot, marked: true } : slot))
}

export function unmarkSlot(slots: HealthSlot[], index: number): HealthSlot[] {
  if (index < 0 || index >= slots.length) return slots
  return slots.map((slot, i) => (i === index ? { ...slot, marked: false } : slot))
}
