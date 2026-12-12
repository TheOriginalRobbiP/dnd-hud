import type { BoxType, GearItem, GearSlot, LootTier, StatKey } from '../types'
import type { DamageType } from '../shared/types'
import { LOOT_TIERS, LOOT_TIER_LABELS } from '../shared/rules/loot'

export type LootCategory = 'weapon' | 'armor' | 'accessory' | 'consumable' | 'utility'

export interface CatalogueEntry {
  name: string
  description: string
  category: LootCategory
  slot: GearSlot | 'hotlist' | null
  tier: LootTier
  damageDice?: string
  damageType?: DamageType
  range?: string
  dr?: number
  healSlots?: number
  restoreMana?: number
  charges?: number
  quantity?: number
  statBonuses?: Partial<Record<StatKey, number>>
  skillBonuses?: Record<string, number>
  consumable?: boolean
  notes?: string
}

const TIER_POWER: Record<LootTier, { dice: string; dr: number; heal: number; mana: number; bonus: number }> = {
  bronze: { dice: '1d6', dr: 1, heal: 2, mana: 5, bonus: 1 },
  silver: { dice: '1d8', dr: 2, heal: 3, mana: 8, bonus: 1 },
  gold: { dice: '1d10', dr: 3, heal: 4, mana: 10, bonus: 2 },
  platinum: { dice: '1d12', dr: 4, heal: 5, mana: 12, bonus: 2 },
  legendary: { dice: '2d6', dr: 5, heal: 6, mana: 15, bonus: 3 },
  celestial: { dice: '2d8', dr: 6, heal: 8, mana: 20, bonus: 4 },
}

// ── Weapon templates ──────────────────────────────────────────
const WEAPONS: Record<LootTier, Array<{ name: string; damageType: DamageType; range: string }>> = {
  bronze: [
    { name: 'Bronze Gladius', damageType: 'Slashing', range: '5ft' },
    { name: 'Rusty Fire Axe', damageType: 'Slashing', range: '5ft' },
    { name: 'Scrap Pistol', damageType: 'Piercing', range: '50ft' },
    { name: 'Cracked Bat', damageType: 'Bludgeoning', range: '5ft' },
    { name: 'Kitchen Knife', damageType: 'Slashing', range: '5ft' },
  ],
  silver: [
    { name: 'Silvered Rapier', damageType: 'Piercing', range: '5ft' },
    { name: 'Trench Club', damageType: 'Bludgeoning', range: '5ft' },
    { name: 'Service Rifle', damageType: 'Piercing', range: '100ft' },
    { name: 'Machete', damageType: 'Slashing', range: '5ft' },
    { name: 'Stun Baton', damageType: 'Electric', range: '5ft' },
  ],
  gold: [
    { name: 'Gold-Plated Hand Cannon', damageType: 'Piercing', range: '80ft' },
    { name: 'Chainblade', damageType: 'Slashing', range: '5ft' },
    { name: 'Warhammer', damageType: 'Bludgeoning', range: '5ft' },
    { name: 'Arc Spear', damageType: 'Electric', range: '10ft' },
    { name: 'Chem Sprayer', damageType: 'Poison', range: '15ft' },
  ],
  platinum: [
    { name: 'Platinum Greatsword', damageType: 'Slashing', range: '5ft' },
    { name: 'Ripper Claw', damageType: 'Slashing', range: '5ft' },
    { name: 'Rail Pistol', damageType: 'Piercing', range: '120ft' },
    { name: 'Plasma Maul', damageType: 'Force', range: '5ft' },
    { name: 'Frost Axe', damageType: 'Ice', range: '5ft' },
  ],
  legendary: [
    { name: 'Vorpal Cleaver', damageType: 'Slashing', range: '5ft' },
    { name: 'Sunforged Lance', damageType: 'Holy', range: '10ft' },
    { name: 'Void Rifle', damageType: 'Force', range: '150ft' },
    { name: 'Thunderfist', damageType: 'Sonic', range: '5ft' },
    { name: "Serpent's Kiss", damageType: 'Poison', range: '5ft' },
  ],
  celestial: [
    { name: 'Starfall Lance', damageType: 'Holy', range: '10ft' },
    { name: 'Godsplitter', damageType: 'Slashing', range: '5ft' },
    { name: 'Event Horizon Rifle', damageType: 'Force', range: '200ft' },
    { name: 'Meteor Hammer', damageType: 'Fire', range: '10ft' },
    { name: 'Aurora Blade', damageType: 'Ice', range: '5ft' },
  ],
}

// ── Armor templates ───────────────────────────────────────────
const ARMOR: Record<LootTier, Array<{ name: string; slot: GearSlot }>> = {
  bronze: [
    { name: 'Bronze Breastplate', slot: 'torso' },
    { name: 'Scrap Pauldrons', slot: 'arms' },
    { name: 'Hard Hat', slot: 'head' },
    { name: 'Work Boots', slot: 'feet' },
    { name: 'Padded Gloves', slot: 'hands' },
  ],
  silver: [
    { name: 'Kevlar Vest', slot: 'torso' },
    { name: 'Riot Helm', slot: 'head' },
    { name: 'Plated Greaves', slot: 'legs' },
    { name: 'Tactical Boots', slot: 'feet' },
    { name: 'Chain Gauntlets', slot: 'hands' },
  ],
  gold: [
    { name: 'Gold Lamellar', slot: 'torso' },
    { name: 'Crown Guard', slot: 'head' },
    { name: 'Reinforced Bracers', slot: 'arms' },
    { name: 'Dragonhide Leggings', slot: 'legs' },
    { name: 'Sabatons', slot: 'feet' },
  ],
  platinum: [
    { name: 'Platinum Riot Plate', slot: 'torso' },
    { name: 'Aegis Helm', slot: 'head' },
    { name: 'Grav-Bracers', slot: 'arms' },
    { name: 'Nanoweave Greaves', slot: 'legs' },
    { name: 'Mag-Lock Boots', slot: 'feet' },
  ],
  legendary: [
    { name: 'Aegis of the Fallen', slot: 'torso' },
    { name: 'Crown of the Audience', slot: 'head' },
    { name: "Titan's Grip", slot: 'hands' },
    { name: 'Comet Greaves', slot: 'legs' },
    { name: 'Seven-League Boots', slot: 'feet' },
  ],
  celestial: [
    { name: 'Sunplate', slot: 'torso' },
    { name: 'Halo of the Chosen', slot: 'head' },
    { name: 'Starforged Gauntlets', slot: 'hands' },
    { name: 'Celestial Cuisses', slot: 'legs' },
    { name: 'Moonstep Boots', slot: 'feet' },
  ],
}

// ── Accessory templates ───────────────────────────────────────
const ACCESSORIES: Record<LootTier, Array<{ name: string; stat: StatKey; description: string }>> = {
  bronze: [
    { name: 'Lucky Charm', stat: 'CHA', description: 'A cracked rabbit foot on a bootlace.' },
    { name: 'Cracked Signet', stat: 'CON', description: "A tarnished ring with someone else's initials." },
    { name: 'Copper Ring', stat: 'DEX', description: 'Cheap, green, and oddly warm.' },
    { name: "Rabbit's Foot", stat: 'INT', description: 'It twitches when danger is close.' },
  ],
  silver: [
    { name: 'Silver Locket', stat: 'CHA', description: 'A portrait inside has been scratched out.' },
    { name: 'Guild Pin', stat: 'CON', description: 'Proof of membership in something.' },
    { name: 'Polished Monocle', stat: 'INT', description: 'Makes the world sharper, and slightly worse.' },
    { name: "Thief's Ring", stat: 'DEX', description: 'Leaves no fingerprints. Possibly because it has none.' },
  ],
  gold: [
    { name: 'Gold Cufflinks', stat: 'CHA', description: 'Absolutely ridiculous in a dungeon. They work anyway.' },
    { name: 'Compass of Wanting', stat: 'INT', description: 'Points at whatever you want most. Usually trouble.' },
    { name: 'Mask of Confidence', stat: 'CHA', description: 'Wearing it feels like winning an argument you were not in.' },
    { name: 'Signet of the House', stat: 'CON', description: 'A noble house that no longer exists owes you a favour.' },
  ],
  platinum: [
    { name: 'Platinum Halo', stat: 'CHA', description: 'Floats just above the head. The audience loves it.' },
    { name: 'Eye of the Audience', stat: 'INT', description: 'You can feel when the cameras are on you.' },
    { name: 'Ring of Holding', stat: 'CON', description: 'Your hand is always warm. Nothing gets past it.' },
    { name: 'Cloak Pin of the Void', stat: 'DEX', description: 'The pin is cold. The space behind you is colder.' },
  ],
  legendary: [
    { name: 'Crown of Popularity', stat: 'CHA', description: 'It is not gold. It is better.' },
    { name: 'Heart of the Dungeon', stat: 'CON', description: 'Beats once for every crawler still alive.' },
    { name: 'Ring of Nine Lives', stat: 'DEX', description: 'Eight of the stones are dull. One is not.' },
    { name: 'Mantle of the Sponsor', stat: 'INT', description: 'Someone powerful is very interested in your survival.' },
  ],
  celestial: [
    { name: 'Halo of the Syndicate', stat: 'CHA', description: 'The audience sees your best self. So do you.' },
    { name: 'Godstone Pendant', stat: 'CON', description: 'A shard of something that was never meant to be mined.' },
    { name: 'Ring of the Audience', stat: 'DEX', description: 'Every eye in the dungeon blinks when you do.' },
    { name: 'Crown of the Crawl', stat: 'INT', description: 'You understand the show better than the show does.' },
  ],
}

// ── Consumables ───────────────────────────────────────────────
const CONSUMABLES: Record<LootTier, { heal: string; mana: string; purge: string }> = {
  bronze: { heal: 'Bronze Healing Draught', mana: 'Bronze Mana Tonic', purge: 'Bronze Antidote' },
  silver: { heal: 'Silver Medkit', mana: 'Silver Ether Flask', purge: 'Silver Purge Tablet' },
  gold: { heal: 'Gold Nanite Injector', mana: 'Gold Mana Cell', purge: 'Gold Cleansing Nanites' },
  platinum: { heal: 'Platinum Regeneration Pod', mana: 'Platinum Aether Pod', purge: 'Platinum Panacea' },
  legendary: { heal: 'Legendary Phoenix Tear', mana: 'Legendary Starwell', purge: 'Legendary Cure-All' },
  celestial: { heal: 'Celestial Resurrection Vial', mana: 'Celestial Infinite Font', purge: 'Celestial Purge' },
}

// ── Utility items ─────────────────────────────────────────────
const UTILITY: Record<LootTier, Array<{ name: string; description: string }>> = {
  bronze: [
    { name: '50ft Rope', description: 'Hemp, frayed, and probably strong enough. Probably.' },
    { name: 'Lockpick Set', description: 'A roll of picks and tension wrenches. +1 to lockpicking (GM adjudicates).' },
    { name: 'Crowbar', description: 'Opens doors, crates, and awkward conversations.' },
    { name: 'First Aid Kit', description: 'Bandages, antiseptic, and one very old lollipop.' },
  ],
  silver: [
    { name: 'Grappling Hook', description: 'A hooked launcher with 50ft of cable. Reaches high places.' },
    { name: 'Demolition Kit', description: 'Enough shaped charges to make a door, or a problem.' },
    { name: 'Signal Flare', description: 'Visible for miles. Also visible to things that hunt by sight.' },
    { name: 'Tool Roll', description: 'Wrenches, drivers, and a hammer that has seen better days.' },
  ],
  gold: [
    { name: 'Drone Scout', description: 'A palm-sized drone. Scout ahead without risking your neck.' },
    { name: 'Portable Shelter', description: 'A pop-up safe room. Not safe. Private.' },
    { name: 'Hacking Deck', description: 'A cracked terminal full of backdoors. +2 to tech checks (GM adjudicates).' },
    { name: 'Medical Drone', description: 'Follows you around and complains about your vitals.' },
  ],
  platinum: [
    { name: 'Portable Safe Room', description: 'A one-use fold-out safe room. The System will pretend it did not see you.' },
    { name: 'Nanite Repair Kit', description: 'Repairs gear, wounds, and the occasional bad decision.' },
    { name: 'Reality Anchor', description: 'Keeps one small area exactly where it is. Useful when the floor disagrees.' },
    { name: 'Cloak Field', description: 'A shimmering field that makes you hard to look at. +2 to Stealth (GM adjudicates).' },
  ],
  legendary: [
    { name: 'Bag of Holding', description: 'Bigger on the inside. Smells faintly of another dungeon.' },
    { name: 'Portable Door', description: 'Put it on a wall. Open it. Be somewhere else.' },
    { name: 'Resurrection Kit', description: 'One use. Brings someone back. They will remember.' },
    { name: "Sponsor's Favor", description: 'A single-use favor from someone who can change the rules.' },
  ],
  celestial: [
    { name: 'Pocket Dimension', description: 'A room-sized space that follows you around. The audience cannot see inside.' },
    { name: 'Wish Chip', description: 'One carefully worded wish. The System is listening.' },
    { name: 'System Override Key', description: 'Opens one door, bypasses one rule, or causes one very bad day.' },
    { name: 'Audience Pass', description: 'For one scene, the audience is on your side.' },
  ],
}

// ── Box-type category weighting ───────────────────────────────
const BOX_WEIGHTS: Record<BoxType, Partial<Record<LootCategory, number>>> = {
  adventurer: { weapon: 30, armor: 25, consumable: 25, utility: 10, accessory: 10 },
  benefactor: { consumable: 30, utility: 25, accessory: 20, armor: 15, weapon: 10 },
  boss: { weapon: 35, armor: 30, accessory: 20, consumable: 10, utility: 5 },
  quest: { utility: 35, accessory: 25, consumable: 20, armor: 10, weapon: 10 },
  fan: { consumable: 35, accessory: 30, utility: 20, armor: 10, weapon: 5 },
  savage: { weapon: 45, armor: 25, consumable: 15, utility: 10, accessory: 5 },
  survivor: { consumable: 40, utility: 30, armor: 15, weapon: 10, accessory: 5 },
  looter: { accessory: 35, utility: 25, weapon: 20, armor: 15, consumable: 5 },
  goblin: { utility: 35, weapon: 25, consumable: 20, armor: 15, accessory: 5 },
  crafter: { utility: 40, armor: 25, weapon: 20, accessory: 10, consumable: 5 },
  mechanic: { utility: 35, weapon: 25, armor: 20, accessory: 15, consumable: 5 },
  pet: { consumable: 35, accessory: 30, utility: 20, armor: 10, weapon: 5 },
  assassin: { weapon: 45, accessory: 25, utility: 15, consumable: 10, armor: 5 },
  asshole: { weapon: 30, utility: 30, accessory: 20, consumable: 10, armor: 10 },
  luckyBastard: { accessory: 30, weapon: 25, consumable: 20, utility: 15, armor: 10 },
  luckyBitch: { accessory: 30, consumable: 25, utility: 20, weapon: 15, armor: 10 },
  venison: { consumable: 50, utility: 25, armor: 15, weapon: 10 },
  bounty: { weapon: 35, armor: 25, consumable: 20, utility: 15, accessory: 5 },
  earth: { utility: 40, consumable: 30, armor: 15, weapon: 10, accessory: 5 },
}

// ── Build the catalogue ───────────────────────────────────────
export const CATALOGUE: CatalogueEntry[] = []

for (const tier of LOOT_TIERS) {
  const power = TIER_POWER[tier]
  const label = LOOT_TIER_LABELS[tier]

  for (const weapon of WEAPONS[tier]) {
    CATALOGUE.push({
      name: weapon.name,
      description: `${label}-tier weapon. ${power.dice} ${weapon.damageType}, ${weapon.range}.`,
      category: 'weapon',
      slot: 'hands',
      tier,
      damageDice: power.dice,
      damageType: weapon.damageType,
      range: weapon.range,
    })
  }

  for (const armor of ARMOR[tier]) {
    CATALOGUE.push({
      name: armor.name,
      description: `${label}-tier armor. DR ${power.dr}.`,
      category: 'armor',
      slot: armor.slot,
      tier,
      dr: power.dr,
    })
  }

  for (const accessory of ACCESSORIES[tier]) {
    CATALOGUE.push({
      name: accessory.name,
      description: `${accessory.description} (+${power.bonus} ${accessory.stat} while worn — applies automatically to Enhanced ${accessory.stat}.)`,
      category: 'accessory',
      slot: 'accessories',
      tier,
      statBonuses: { [accessory.stat]: power.bonus },
    })
  }

  const consumables = CONSUMABLES[tier]
  CATALOGUE.push({
    name: consumables.heal,
    description: `Heals ${power.heal} Health Bar slots.`,
    category: 'consumable',
    slot: 'hotlist',
    tier,
    consumable: true,
    healSlots: power.heal,
    charges: 1,
    quantity: 1,
  })
  CATALOGUE.push({
    name: consumables.mana,
    description: `Restores ${power.mana} Mana.`,
    category: 'consumable',
    slot: 'hotlist',
    tier,
    consumable: true,
    restoreMana: power.mana,
    charges: 1,
    quantity: 1,
  })
  CATALOGUE.push({
    name: consumables.purge,
    description: 'Removes one condition when used (GM adjudicates).',
    category: 'consumable',
    slot: 'hotlist',
    tier,
    consumable: true,
    charges: 1,
    quantity: 1,
  })

  for (const utility of UTILITY[tier]) {
    CATALOGUE.push({
      name: utility.name,
      description: utility.description,
      category: 'utility',
      slot: null,
      tier,
    })
  }
}

function weightedCategory(boxType: BoxType): LootCategory {
  const weights = BOX_WEIGHTS[boxType] ?? BOX_WEIGHTS.adventurer
  const entries = Object.entries(weights) as Array<[LootCategory, number]>
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0)
  let roll = Math.random() * total
  for (const [category, weight] of entries) {
    roll -= weight
    if (roll <= 0) return category
  }
  return entries[0]?.[0] ?? 'weapon'
}

export function toGearItem(entry: CatalogueEntry): GearItem {
  return {
    id: crypto.randomUUID(),
    name: entry.name,
    description: entry.description,
    slot: entry.slot,
    tier: entry.tier,
    damageDice: entry.damageDice,
    damageType: entry.damageType,
    range: entry.range,
    dr: entry.dr,
    healSlots: entry.healSlots,
    restoreMana: entry.restoreMana,
    charges: entry.charges,
    quantity: entry.quantity,
    statBonuses: entry.statBonuses,
    skillBonuses: entry.skillBonuses,
    consumable: entry.consumable,
    notes: entry.notes,
  }
}

export function generateLoot(tier: LootTier, boxType: BoxType): GearItem[] {
  const count = tier === 'legendary' || tier === 'celestial' ? 2 : Math.random() < 0.3 ? 2 : 1
  const picks: GearItem[] = []
  const seen = new Set<string>()
  let guard = 0

  while (picks.length < count && guard++ < 24) {
    const category = weightedCategory(boxType)
    const pool = CATALOGUE.filter(
      (entry) => entry.tier === tier && entry.category === category && !seen.has(entry.name),
    )
    const fallback = CATALOGUE.filter((entry) => entry.tier === tier && !seen.has(entry.name))
    const source = pool.length > 0 ? pool : fallback
    if (source.length === 0) break
    const entry = source[Math.floor(Math.random() * source.length)]
    seen.add(entry.name)
    picks.push(toGearItem(entry))
  }

  return picks
}

export function catalogueForTier(tier: LootTier): CatalogueEntry[] {
  return CATALOGUE.filter((entry) => entry.tier === tier)
}
