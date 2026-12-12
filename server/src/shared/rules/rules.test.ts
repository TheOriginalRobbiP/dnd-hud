import { describe, expect, it } from 'vitest'
import { statMod, statMods, maxMana, startingPopularity } from './stats.js'
import { difficulty, degreeOfSuccess, resolveCheck, partyCheckSucceeds } from './checks.js'
import {
  applyDamage,
  createHealthBar,
  healSlots,
  healPercent,
  isDying,
  dyingRounds,
  shortRest,
  longRest,
  restHour,
  damageAfterDefenses,
  totalHealth,
} from './health.js'
import { rankDamageDie, doubleDice, resolveAttack, resolveEvade, attackDamageFormula } from './combat.js'
import { skillAdvancementCheck, grindLevelProgress, crawlerKillLevels } from './advancement.js'
import { cameraPlayOutcome } from './popularity.js'
import { parseBenefitBonuses } from './creation.js'
import { equippedDr, equippedStatBonuses, enhancedStatsFromGear, healthAtConMod, totalDr } from './gear.js'
import { rollDice } from './dice.js'
import { conditionTickDamage, conditionTickLabel } from '../data/conditions.js'
import { orderBoxesForOpening } from './loot.js'
import {
  CHILDHOOD_BACKGROUNDS,
  ADOLESCENCE_BACKGROUNDS,
  CAREER_BACKGROUNDS,
  HOBBY_BACKGROUNDS,
  EXPERIENCE_TABLES,
  EXPERIENCE_TABLE_KEYS,
  PAST_TRAUMAS,
  LOOSE_ENDS,
  REGRETS,
  STARTING_LOOT,
} from '../data/creation.js'

describe('stat mods', () => {
  it('matches Table 2', () => {
    expect(statMod(1)).toBe(1)
    expect(statMod(2)).toBe(1)
    expect(statMod(3)).toBe(2)
    expect(statMod(5)).toBe(2)
    expect(statMod(6)).toBe(3)
    expect(statMod(9)).toBe(3)
    expect(statMod(10)).toBe(4)
    expect(statMod(19)).toBe(4)
    expect(statMod(20)).toBe(5)
    expect(statMod(49)).toBe(5)
    expect(statMod(50)).toBe(6)
    expect(statMod(99)).toBe(6)
    expect(statMod(100)).toBe(7)
    expect(statMod(300)).toBe(10)
  })

  it('derives Mana and starting Popularity', () => {
    const stats = { STR: 4, DEX: 5, CON: 6, INT: 8, CHA: 7 }
    expect(maxMana(stats)).toBe(8)
    expect(startingPopularity(stats)).toBe(6)
    expect(statMods(stats)).toEqual({ STR: 2, DEX: 2, CON: 3, INT: 3, CHA: 3 })
  })
})

describe('difficulty and degrees', () => {
  it('uses the three formulas', () => {
    expect(difficulty({ kind: 'stat', floor: 3 })).toBe(13)
    expect(difficulty({ kind: 'unopposed', floor: 3 })).toBe(16)
    expect(difficulty({ kind: 'opposed', floor: 3, antagonistMod: 2 })).toBe(15)
    expect(difficulty({ kind: 'evade', floor: 3, antagonistMod: 3 })).toBe(16)
  })

  it('classifies degrees', () => {
    expect(degreeOfSuccess(20, 10, 30)).toBe('critical')
    expect(degreeOfSuccess(1, 40, 10)).toBe('criticalFail')
    expect(degreeOfSuccess(15, 25, 15)).toBe('amazing')
    expect(degreeOfSuccess(15, 15, 15)).toBe('standard')
    expect(degreeOfSuccess(10, 13, 15)).toBe('nearMiss')
    expect(degreeOfSuccess(10, 10, 15)).toBe('fail')
    expect(degreeOfSuccess(10, 5, 15)).toBe('majorFail')
  })

  it('resolves a check', () => {
    const result = resolveCheck({ natural: 12, statMod: 3, rank: 5, difficulty: 16 })
    expect(result.total).toBe(20)
    expect(result.degree).toBe('standard')
    expect(result.success).toBe(true)
  })

  it('uses majority for party checks', () => {
    expect(partyCheckSucceeds(2, 4)).toBe(true)
    expect(partyCheckSucceeds(1, 4)).toBe(false)
  })
})

describe('health bar', () => {
  it('creates ten slots worth the Con Mod', () => {
    const bar = createHealthBar(4)
    expect(bar).toHaveLength(10)
    expect(totalHealth(bar)).toBe(40)
  })

  it('applies the book example: 22 damage vs 4-point slots = 5 slots lost', () => {
    const bar = createHealthBar(4)
    const result = applyDamage(bar, 22)
    expect(result.slotsLost).toBe(5)
    expect(result.overflow).toBe(2)
    expect(result.slots.filter((slot) => slot.marked)).toHaveLength(5)
  })

  it('ignores damage below one slot', () => {
    const bar = createHealthBar(4)
    const result = applyDamage(bar, 3)
    expect(result.slotsLost).toBe(0)
  })

  it('applies DR before slots', () => {
    const bar = createHealthBar(4)
    const result = applyDamage(bar, 22, 2)
    expect(result.effectiveDamage).toBe(20)
    expect(result.slotsLost).toBe(5)
  })

  it('heals by slots and percentage', () => {
    const damaged = applyDamage(createHealthBar(4), 22).slots
    const healed = healSlots(damaged, 2)
    expect(healed.healed).toBe(2)
    expect(healed.slots.filter((slot) => slot.marked)).toHaveLength(3)

    const healedPercent = healPercent(damaged, 20)
    expect(healedPercent.healed).toBe(2)
  })

  it('handles Dying and rest', () => {
    const bar = applyDamage(createHealthBar(4), 1000).slots
    expect(isDying(bar)).toBe(true)
    expect(dyingRounds(4)).toBe(4)

    const short = shortRest(bar, 0, 20)
    expect(short.health.filter((slot) => slot.marked)).toHaveLength(5)
    expect(short.mana).toBe(10)

    const long = longRest(bar, 20)
    expect(long.health.every((slot) => !slot.marked)).toBe(true)
    expect(long.mana).toBe(20)

    const hour = restHour(bar, 0, 20)
    expect(hour.health.filter((slot) => slot.marked)).toHaveLength(9)
    expect(hour.mana).toBe(5)
  })

  it('applies defenses in order', () => {
    expect(damageAfterDefenses(20, { dr: 5, resistant: true })).toBe(7)
    expect(damageAfterDefenses(20, { dr: 5, vulnerable: true })).toBe(30)
    expect(damageAfterDefenses(20, { immune: true })).toBe(0)
    expect(damageAfterDefenses(10, { dr: 5, bypassDR: true })).toBe(10)
  })
})

describe('combat', () => {
  it('maps rank damage dice', () => {
    expect(rankDamageDie(1)).toBe('+1')
    expect(rankDamageDie(3)).toBe('+1d2')
    expect(rankDamageDie(7)).toBe('+1d6')
    expect(rankDamageDie(14)).toBe('+1d8+1d6')
    expect(rankDamageDie(20)).toBe('+2d10')
  })

  it('doubles base dice on a critical', () => {
    expect(doubleDice('1d8')).toBe('2d8')
    expect(doubleDice('2d6')).toBe('4d6')
  })

  it('resolves attacks and evades', () => {
    const attack = resolveAttack(15, 5, 3, 16)
    expect(attack.total).toBe(23)
    expect(attack.degree).toBe('standard')

    const evade = resolveEvade(1, 2, 15, 3)
    expect(evade.degree).toBe('criticalFail')
    expect(evade.damageMultiplier).toBe(2)
    expect(evade.majorInjury).toBe(true)
  })

  it('builds damage formulas', () => {
    const formula = attackDamageFormula(
      {
        id: 'a',
        name: 'Longsword',
        skillName: 'Longsword',
        stat: 'STR',
        rank: 5,
        baseDamageDice: '1d8',
        damageType: 'Slashing',
        range: '5ft',
        rankDamageDie: true,
        upgradeDice: { 5: '1d8' },
      },
      5,
      3
    )
    expect(formula).toBe('1d8+1d8+1d4+3')
  })
})

describe('advancement', () => {
  it('checks skill advancement against rank', () => {
    expect(skillAdvancementCheck(7, 7).gained).toBe(true)
    expect(skillAdvancementCheck(6, 7).gained).toBe(false)
    expect(skillAdvancementCheck(15, 15).gained).toBe(false)
  })

  it('grinds levels', () => {
    expect(grindLevelProgress(6, 6)).toEqual({ level: 7, remainingHours: 0 })
    expect(grindLevelProgress(6, 13)).toEqual({ level: 8, remainingHours: 0 })
  })

  it('handles crawler kills', () => {
    expect(crawlerKillLevels(3, 10, 12)).toBe(5)
    expect(crawlerKillLevels(3, 12, 10)).toBe(1)
    expect(crawlerKillLevels(6, 1, 100)).toBe(15)
  })
})

describe('popularity and loot', () => {
  it('applies the camera table', () => {
    expect(cameraPlayOutcome('amazing', 'audience').popularity).toBe(2)
    expect(cameraPlayOutcome('fail', 'ai').aiFavor).toBe(-1)
    expect(cameraPlayOutcome('standard', 'sponsors').sponsor).toContain('Bronze or Silver')
  })

  it('opens boxes in tier order', () => {
    const boxes = [
      { id: 'gold', tier: 'gold' as const, type: 'adventurer' as const, assignedAt: 3 },
      { id: 'bronze', tier: 'bronze' as const, type: 'adventurer' as const, assignedAt: 1 },
      { id: 'silver', tier: 'silver' as const, type: 'adventurer' as const, assignedAt: 2 },
    ]
    expect(orderBoxesForOpening(boxes).map((box) => box.id)).toEqual(['bronze', 'silver', 'gold'])
  })
})

describe('creation data', () => {
  it('parses multi-stat and named skill bonuses', () => {
    const parsed = parseBenefitBonuses([
      '+3 Strength, Constitution, and Charisma',
      '+2 Bow, Endurance, and Pugilism Skills',
      'Size: Medium (4)',
      '+2 DR',
    ])
    expect(parsed.stats).toEqual({ STR: 3, CON: 3, CHA: 3 })
    expect(parsed.skills).toEqual({ Bow: 2, Endurance: 2, Pugilism: 2 })
    expect(parsed.dr).toBe(2)
    expect(parsed.size).toBe(4)
  })

  it('has the four background tables', () => {
    expect(CHILDHOOD_BACKGROUNDS).toHaveLength(12)
    expect(ADOLESCENCE_BACKGROUNDS).toHaveLength(12)
    expect(CAREER_BACKGROUNDS).toHaveLength(12)
    expect(HOBBY_BACKGROUNDS).toHaveLength(12)
  })

  it('has six tutorial experience tables with twelve rows each', () => {
    expect(EXPERIENCE_TABLE_KEYS).toHaveLength(6)
    for (const key of EXPERIENCE_TABLE_KEYS) {
      expect(EXPERIENCE_TABLES[key].rows).toHaveLength(12)
    }
  })

  it('has flaws and starting loot', () => {
    expect(PAST_TRAUMAS).toHaveLength(12)
    expect(LOOSE_ENDS).toHaveLength(12)
    expect(REGRETS).toHaveLength(12)
    expect(STARTING_LOOT).toHaveLength(4)
  })
})

describe('equipped gear bonuses', () => {
  const ring = {
    id: 'ring',
    name: 'Test Ring',
    description: '',
    slot: 'accessories' as const,
    tier: 'gold' as const,
    statBonuses: { CON: 1, INT: 4, CHA: 2 },
  }

  it('sums equipped bonuses and derives Enhanced Stats', () => {
    const base = { STR: 9, DEX: 9, CON: 9, INT: 9, CHA: 9 }
    const enhanced = enhancedStatsFromGear(base, { accessories: ring })
    expect(enhanced).toEqual({ STR: 9, DEX: 9, CON: 10, INT: 13, CHA: 11 })
    expect(equippedStatBonuses({ accessories: ring })).toEqual({ CON: 1, INT: 4, CHA: 2 })
  })

  it('does not double-count the same physical item in two slots', () => {
    const bonuses = equippedStatBonuses({ accessories: ring, head: ring })
    expect(bonuses).toEqual({ CON: 1, INT: 4, CHA: 2 })
  })

  it('ignores empty slots and items without bonuses', () => {
    expect(equippedStatBonuses({})).toEqual({})
    expect(equippedStatBonuses({ head: null })).toEqual({})
  })

  it('rebuilds Health Bar values while preserving marked slots', () => {
    const health = Array.from({ length: 10 }, (_, index) => ({ value: 3, marked: index < 2 }))
    const next = healthAtConMod(health, 4)
    expect(next.every((slot) => slot.value === 4)).toBe(true)
    expect(next.filter((slot) => slot.marked)).toHaveLength(2)
  })

  it('sums equipped DR without double-counting an item', () => {
    const torso = { ...ring, id: 'torso', dr: 3 }
    const helm = { ...ring, id: 'helm', dr: 2 }
    expect(equippedDr({ torso, head: helm })).toBe(5)
    expect(equippedDr({ torso, head: torso })).toBe(3)
    expect(totalDr(4, { torso, head: helm })).toBe(9)
    expect(totalDr(4, {})).toBe(4)
  })
})

describe('condition ticks', () => {
  it('rolls dice with a flat bonus', () => {
    const roll = rollDice('1d6', 3)
    expect(roll.rolls).toHaveLength(1)
    expect(roll.rolls[0]).toBeGreaterThanOrEqual(1)
    expect(roll.rolls[0]).toBeLessThanOrEqual(6)
    expect(roll.total).toBe(roll.rolls[0] + 3)
    expect(roll.modifier).toBe(3)
  })

  it('parses multi-dice formulas', () => {
    const roll = rollDice('2d4+1')
    expect(roll.rolls).toHaveLength(2)
    expect(roll.total).toBe(roll.rolls[0] + roll.rolls[1] + 1)
  })

  it('finds tick metadata by template name and honours overrides', () => {
    expect(conditionTickDamage({ name: 'Blood Trail' })).toEqual({ dice: '1d6', addFloor: true })
    expect(conditionTickDamage({ name: 'Burned' })?.type).toBe('Fire')
    expect(conditionTickDamage({ name: 'Blinded' })).toBeUndefined()
    expect(conditionTickDamage({ name: 'Custom', tickDamage: { dice: '2d4' } })).toEqual({ dice: '2d4' })
  })

  it('labels the tick formula with the floor bonus', () => {
    expect(conditionTickLabel({ name: 'Burned' }, 3)).toBe('1d10+3 Fire')
    expect(conditionTickLabel({ name: 'Blood Trail' }, 3)).toBe('1d6+3')
    expect(conditionTickLabel({ name: 'Blinded' }, 3)).toBeNull()
  })
})
