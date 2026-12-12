import type { BoxType, LootTier } from '../types.js'

export const LOOT_TIERS: LootTier[] = [
  'bronze',
  'silver',
  'gold',
  'platinum',
  'legendary',
  'celestial',
]

export const LOOT_TIER_LABELS: Record<LootTier, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
  legendary: 'Legendary',
  celestial: 'Celestial',
}

export const LOOT_TIER_COLOURS: Record<LootTier, string> = {
  bronze: '#CD7F32',
  silver: '#9CA3AF',
  gold: '#F59E0B',
  platinum: '#60A5FA',
  legendary: '#F97316',
  celestial: '#A855F7',
}

export const BOX_TYPE_LABELS: Record<BoxType, string> = {
  adventurer: 'Adventurer Box',
  benefactor: 'Benefactor Box',
  boss: 'Boss Box',
  quest: 'Quest Box',
  fan: 'Fan Box',
  savage: 'Savage Box',
  survivor: "Survivor's Box",
  looter: 'Looter Box',
  goblin: 'Goblin Box',
  crafter: "Crafter's Box",
  mechanic: "Mechanic's Box",
  pet: 'Pet Box',
  assassin: "Assassin's Box",
  asshole: "Asshole's Box",
  luckyBastard: 'Lucky Bastard Box',
  luckyBitch: 'Lucky Bitch Box',
  venison: 'Venison Box',
  bounty: 'Bounty Box',
  earth: 'Earth Box',
}

/** p. 22: Boss Box tier by Boss tier. */
export function bossBoxTier(bossTier: string): LootTier {
  switch (bossTier.toLowerCase()) {
    case 'neighborhood':
      return 'bronze'
    case 'borough':
      return 'silver'
    case 'city':
      return 'gold'
    case 'province':
      return 'platinum'
    case 'country':
      return 'legendary'
    case 'floor':
      return 'celestial'
    default:
      return 'bronze'
  }
}

export interface OpenableBox {
  id: string
  tier: LootTier
  type: BoxType
  assignedAt: number
}

/**
 * p. 21: Boxes open in safe rooms, all at once, in tier order
 * (Bronze → Silver → Gold → Platinum → Legendary → Celestial).
 */
export function orderBoxesForOpening<T extends OpenableBox>(boxes: T[]): T[] {
  return [...boxes].sort((a, b) => {
    const tierDifference = LOOT_TIERS.indexOf(a.tier) - LOOT_TIERS.indexOf(b.tier)
    if (tierDifference !== 0) return tierDifference
    return a.assignedAt - b.assignedAt
  })
}

export function canOpenBoxes(inSafeRoom: boolean): boolean {
  return inSafeRoom
}

/** Unopened boxes are bound to the crawler and cannot be transferred or looted. */
export function isBoxBoundToCrawler(): boolean {
  return true
}

/** p. 281: Fan boxes are standard colour categories, but high tiers are rare. */
export const FAN_BOX_RARITY: Record<LootTier, string> = {
  bronze: 'Common',
  silver: 'Common',
  gold: 'Uncommon',
  platinum: 'Exceptionally rare',
  legendary: 'Exceptionally rare',
  celestial: 'Exceptionally rare',
}

/** p. 284: A Bronze Benefactor Box outvalues a Gold Adventurer Box. */
export const BENEFACTOR_VALUE_NOTE =
  'Benefactor boxes are sponsor-made and register as more valuable than the equivalent Adventurer tier.'
