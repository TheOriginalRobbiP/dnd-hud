import type { BoxType, GearItem, LootTier } from '../types'

const TIER_POWER: Record<LootTier, { dice: string; dr: number; heal: number; mana: number }> = {
  bronze: { dice: '1d6', dr: 1, heal: 2, mana: 5 },
  silver: { dice: '1d8', dr: 2, heal: 3, mana: 8 },
  gold: { dice: '1d10', dr: 3, heal: 4, mana: 10 },
  platinum: { dice: '1d12', dr: 4, heal: 5, mana: 12 },
  legendary: { dice: '2d6', dr: 5, heal: 6, mana: 15 },
  celestial: { dice: '2d8', dr: 6, heal: 8, mana: 20 },
}

const TIER_LABEL: Record<LootTier, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
  legendary: 'Legendary',
  celestial: 'Celestial',
}

/** Generic official-tier loot. GMs can rename/describe drops at the table. */
export function generateLoot(tier: LootTier, boxType: BoxType): GearItem[] {
  const power = TIER_POWER[tier]
  const label = TIER_LABEL[tier]
  const roll = Math.floor(Math.random() * 3)

  if (roll === 0) {
    return [{
      id: crypto.randomUUID(),
      name: `${label} Weapon`,
      description: `${label}-tier ${boxType} box weapon.`,
      slot: 'hands',
      tier,
      damageDice: power.dice,
      damageType: 'Slashing',
      range: '5ft',
    }]
  }

  if (roll === 1) {
    return [{
      id: crypto.randomUUID(),
      name: `${label} Armor`,
      description: `${label}-tier ${boxType} box armor. DR ${power.dr}.`,
      slot: 'torso',
      tier,
      dr: power.dr,
    }]
  }

  return [
    {
      id: crypto.randomUUID(),
      name: `${label} Healing Draught`,
      description: `Restores ${power.heal} Health Bar slots.`,
      slot: 'hotlist',
      tier,
      consumable: true,
      healSlots: power.heal,
      charges: 1,
      quantity: 1,
    },
    {
      id: crypto.randomUUID(),
      name: `${label} Mana Draught`,
      description: `Restores ${power.mana} Mana.`,
      slot: 'hotlist',
      tier,
      consumable: true,
      restoreMana: power.mana,
      charges: 1,
      quantity: 1,
    },
  ]
}
