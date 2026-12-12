// ============================================================
// DCC RPG — Shared Core Types
// Official Dungeon Crawler Carl RPG (Royal Court Edition)
// ============================================================

export type StatKey = 'STR' | 'DEX' | 'CON' | 'INT' | 'CHA'
export type Stats = Record<StatKey, number>
export type StatMods = Record<StatKey, number>

export type DamageType =
  | 'Acid'
  | 'Bludgeoning'
  | 'Electric'
  | 'Fire'
  | 'Force'
  | 'Holy'
  | 'Ice'
  | 'Necrotic'
  | 'Piercing'
  | 'Poison'
  | 'Psychic'
  | 'Slashing'
  | 'Sonic'

export type Degree =
  | 'critical'
  | 'amazing'
  | 'standard'
  | 'nearMiss'
  | 'fail'
  | 'majorFail'
  | 'criticalFail'

export type CheckType = 'unopposed' | 'opposed' | 'stat' | 'evade' | 'passive'
export type SkillCategory = 'attack' | 'spell' | 'utility' | 'passive'

export type LootTier =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'legendary'
  | 'celestial'

export type BoxType =
  | 'adventurer'
  | 'benefactor'
  | 'boss'
  | 'quest'
  | 'fan'
  | 'savage'
  | 'survivor'
  | 'looter'
  | 'goblin'
  | 'crafter'
  | 'mechanic'
  | 'pet'
  | 'assassin'
  | 'asshole'
  | 'luckyBastard'
  | 'luckyBitch'
  | 'venison'
  | 'bounty'
  | 'earth'
  | 'savage'

export type GearSlot =
  | 'head'
  | 'torso'
  | 'arms'
  | 'legs'
  | 'feet'
  | 'hands'
  | 'accessories'

export type ConditionKind = 'buff' | 'debuff' | 'injury'

export interface Skill {
  id: string
  name: string
  rank: number
  stat: StatKey | null
  category: SkillCategory
  checkType: CheckType
  description?: string
  /** Advancement box marked this session. */
  marked?: boolean
  /** Accumulated grinding hours toward the next rank. */
  grindHours?: number
  /** Race/class may raise this above the normal 15 cap. */
  maxRank?: number
}

export interface Attack {
  id: string
  name: string
  /** The Skill used for the attack; normally the weapon/spell name. */
  skillName: string
  stat: StatKey
  rank: number
  baseDamageDice: string
  damageType: DamageType
  range: string
  notes?: string
  manaCost?: number
  /** Whether the Skill's Rank damage die is added to damage. */
  rankDamageDie?: boolean
  /** Additional base damage dice gained at Rank 5/10/15. */
  upgradeDice?: Partial<Record<5 | 10 | 15, string>>
}

export interface HealthSlot {
  /** Damage required to mark this slot (normally the Con Mod). */
  value: number
  marked: boolean
}

export interface ConditionTickDamage {
  /** Dice rolled at the end of each round, e.g. 1d6. */
  dice: string
  type?: DamageType
  /** Add the dungeon floor number to the roll, as in 1d6+F. */
  addFloor?: boolean
  /** Ignore the crawler's DR for this tick. */
  bypassDR?: boolean
}

export interface Condition {
  id: string
  name: string
  kind: ConditionKind
  description: string
  /** Rounds, minutes, hours, or a narrative condition. */
  duration: string
  stackable?: boolean
  source?: string
  /** Optional numeric duration for automatic end-of-round ticking. */
  rounds?: number
  /** Structured end-of-round damage, applied automatically in combat. */
  tickDamage?: ConditionTickDamage
}

export interface GearItem {
  id: string
  name: string
  description: string
  slot: GearSlot | 'hotlist' | null
  tier: LootTier
  dr?: number
  statBonuses?: Partial<Stats>
  skillBonuses?: Record<string, number>
  damageDice?: string
  damageType?: DamageType
  range?: string
  manaCost?: number
  consumable?: boolean
  /** Health Bar slots restored when used (official healing). */
  healSlots?: number
  /** Mana restored when used. */
  restoreMana?: number
  charges?: number | null
  quantity?: number
  weight?: number
  notes?: string
}

export interface CharacterSheet {
  id: string
  crawlerName: string
  playerName: string
  crawlerNumber: number
  pronouns?: string
  level: number
  floor: number

  race: string
  className: string
  size: number
  sizeName: string

  stats: Stats
  /** Enhanced scores; equal to stats unless gear/buffs change them. */
  enhancedStats: Stats
  statMods: StatMods

  /** Ten slots, left (10%) to right (100%). */
  health: HealthSlot[]
  maxMana: number
  currentMana: number
  aiFavor: number
  /** DR from sources other than equipped gear (background, size, GM). */
  baseDr?: number
  dr: number
  move: number
  step: number
  popularity: number

  skills: Skill[]
  attacks: Attack[]
  gear: Partial<Record<GearSlot, GearItem | null>>
  hotlist: Array<GearItem | null>
  inventory: GearItem[]
  conditions: Condition[]
  achievements: Achievement[]
  sponsors: Sponsor[]

  notes: string
  pastTrauma?: string
  looseEnds?: string
  regrets?: string

  isAlive: boolean
  dyingRoundsRemaining: number | null

  createdAt: number
  updatedAt: number
}

export interface Achievement {
  id: string
  name: string
  description: string
  tier: LootTier
  unlockedAt: number
  reward?: string
  isNew?: boolean
}

export interface Sponsor {
  id: string
  name: string
  description: string
  benefit: string
  isActive: boolean
}

export interface MobAttack {
  name: string
  toHit: string
  damage: string
  damageType: DamageType | 'None'
  range: string
  notes?: string
}

/** A saved encounter entry: a stat block name plus how many to spawn. */
export interface EncounterMob {
  sectionName: string
  name: string
  count: number
}

export interface MobStatBlock {
  id: string
  name: string
  kind: 'Mob' | 'Elite' | 'Boss' | 'NPC'
  type: string
  size: number
  sizeName: string
  level: number
  floor: number

  healthSlots: number
  healthSlotValue: number
  /** Current marked slots, for the live tracker. */
  markedSlots: number

  surprise: string
  evade: string
  move: string
  dr: number
  stats: Stats
  statMods: StatMods
  attacks: MobAttack[]
  notes: string
  tags: string[]
}

export interface CheckResult {
  natural: number
  total: number
  difficulty: number
  degree: Degree
  success: boolean
  margin: number
}

export interface RollLogEntry {
  id: string
  at: number
  actor: string
  label: string
  formula: string
  natural: number
  total: number
  difficulty: number
  degree: Degree
  notes?: string
}
