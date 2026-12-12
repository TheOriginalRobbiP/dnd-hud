// ============================================================
// THE HUD — Core TypeScript Types
// Single source of truth for all data models
// ============================================================

export type EffortType = 'basic' | 'weapon' | 'magic' | 'ultimate'
export type StatKey = 'STR' | 'DEX' | 'CON' | 'INT' | 'CHA'
export type LootBoxTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'legendary' | 'celestial'
export type LootBoxType =
  | 'adventurer' | 'assassin' | 'lucky_bitch' | 'asshole' | 'goblin'
  | 'looter' | 'lucky_bastard' | 'mechanic' | 'pet' | 'quest'
  | 'savage' | 'survivor'
export type LootBoxState = 'pending' | 'authorised' | 'opened'
export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'celestial'
export type StatusEffectType = 'buff' | 'debuff' | 'mixed'
export type ItemTier = 'common' | 'uncommon' | 'rare' | 'legendary'
export type UserRole = 'gm' | 'display' | `player:${string}` // player:<charId>

// ── Stats ────────────────────────────────────────────────────
// 5 visible stats in DCC canon. WIS exists but is hidden from crawlers.
export interface CharacterStats {
  STR: number
  DEX: number
  CON: number
  INT: number
  CHA: number
  WIS: number // hidden — GM only, never render on player HUD
}

// ── Skill ────────────────────────────────────────────────────
export interface Skill {
  id: string
  name: string
  level: number          // 1–15 standard; 16–20 with racial unlock
  description: string
  effortType: EffortType
  isWeapon?: boolean
  isRanged?: boolean
  slot?: string
  isGranted?: boolean
  grantedBy?: string
  specialisation?: string | null
}

// ── Equipment ────────────────────────────────────────────────
// 13 canonical slots. Toes and Nipples are real. Do not remove.
export interface EquipmentItem {
  id: string
  name: string
  description: string
  tier: ItemTier
}

export interface EquipmentSlots {
  head: EquipmentItem | null
  face: EquipmentItem | null
  neck: EquipmentItem | null
  chest: EquipmentItem | null
  nipples: EquipmentItem | null   // canon. do not remove.
  arms: EquipmentItem | null
  hands: EquipmentItem | null
  fingers: EquipmentItem | null   // up to 10 rings
  legs: EquipmentItem | null
  feet: EquipmentItem | null
  toes: EquipmentItem | null      // canon. do not remove.
  mainHand: EquipmentItem | null
  offHand: EquipmentItem | null
}

// ── Inventory ────────────────────────────────────────────────
export interface InventoryItem {
  id: string
  name: string
  description: string
  tier: ItemTier
  isEquipped: boolean
  equippedSlot: keyof EquipmentSlots | null
  fromLootBox: boolean
  lootBoxTier: LootBoxTier | null
  isConsumable?: boolean
  charges?: number | null       // null = single use, number = remaining uses
  hpEffect?: number | null      // positive = heal, negative = damage
  mpEffect?: number | null
  range?: 'melee' | 'near' | 'far'
}

// ── Loot Box ─────────────────────────────────────────────────
// 6 tiers: bronze < silver < gold < platinum < legendary < celestial
// Unopened boxes cannot be sold, transferred, or looted from a dead body
export interface LootBox {
  id: string
  tier: LootBoxTier
  boxType?: LootBoxType
  contents: InventoryItem[]
  state: LootBoxState
  assignedTo: string   // character id
  assignedAt: number   // timestamp
}

// ── Achievement ──────────────────────────────────────────────
export interface Achievement {
  id: string
  name: string
  description: string
  tier: AchievementTier
  unlockedAt: number
  isNew: boolean
}

// ── Status Effect ────────────────────────────────────────────
export interface StatusEffect {
  id: string
  name: string
  type: StatusEffectType
  description: string
  duration: number | null  // rounds; null = permanent until removed
  isCustom: boolean
}

// ── Sponsor ──────────────────────────────────────────────────
// Locked until Floor 4 — include in model, lock in UI
export interface Sponsor {
  id: string
  name: string
  description: string
  benefit: string
  isActive: boolean
}

// ── Character ────────────────────────────────────────────────
export interface Character {
  id: string
  crawlerName: string
  playerName: string
  crawlerNumber?: number
  pronouns?: string
  class: string | null      // null until Floor 3 unlock
  race: string | null       // null until Floor 3 unlock
  level?: number
  floor?: number
  hp: number
  maxHp: number
  mp: number
  maxMp: number
  stats: CharacterStats
  enhancedStats?: CharacterStats
  health?: HealthSlot[]
  dr?: number
  move?: number
  step?: number
  size?: number
  sizeName?: string
  popularity?: number
  statPointsBanked?: number
  skills: Skill[]
  attacks?: Attack[]
  equipment: EquipmentSlots
  gear?: Partial<Record<GearSlot, InventoryItem | null>>
  hotlist?: Array<InventoryItem | null>
  inventory: InventoryItem[]
  achievements: Achievement[]
  viewerCount: number
  sponsors: Sponsor[]
  statusEffects: StatusEffect[]
  conditions?: StatusEffect[]
  notes: string
  pastTrauma?: string
  looseEnds?: string
  regrets?: string
  isAlive: boolean
  isActive: boolean
  playerNotes: string
  slot: number | null
  aiFavour: number        // AI Favour tokens — shown as ⚡
  portrait: string | null // path to portrait image
  tokenPosX: number
  tokenPosY: number
  dyingRoundsRemaining?: number | null
}

// ── Official sheet types (shared) ────────────────────────────
export interface HealthSlot {
  value: number
  marked: boolean
}

export type GearSlot = 'head' | 'torso' | 'arms' | 'legs' | 'feet' | 'hands' | 'accessories'

export interface Attack {
  id: string
  name: string
  skillName: string
  stat: 'STR' | 'DEX' | 'CON' | 'INT' | 'CHA'
  rank: number
  baseDamageDice: string
  damageType: string
  range: string
  notes?: string
  manaCost?: number
  rankDamageDie?: boolean
  upgradeDice?: Partial<Record<5 | 10 | 15, string>>
}

// ── Mob ──────────────────────────────────────────────────────
export interface Mob {
  id: string
  name: string
  hp: number
  maxHp: number
  effortType: 'basic' | 'weapon' | 'magic'
  notes: string
  posX?: number
  posY?: number
  kind?: 'Mob' | 'Elite' | 'Boss' | 'NPC'
  type?: string
  size?: number
  sizeName?: string
  level?: number
  healthSlots?: number
  healthSlotValue?: number
  markedSlots?: number
  surprise?: string
  evade?: string
  move?: string
  dr?: number
  stats?: CharacterStats
  statMods?: Record<string, number>
  attacks?: Array<{ name: string; toHit: string; damage: string; damageType: string; range: string; notes?: string }>
  tags?: string[]
}

// ── Floor State ──────────────────────────────────────────────
export interface FloorState {
  sessionActive: boolean
  floorNumber: number
  neighbourhoodName: string
  roomNumber: number
  roomTarget: number           // public — shown to all players
  roomDescription: string      // GM only — never sync to players
  collapseTimerSeconds: number | null  // null = inactive
  collapseTimerActive: boolean
  collapseTimerStartedAt: number | null  // timestamp for client-side countdown
  activeMobs: Mob[]
  showRoomTarget: boolean
  currentRoomData?: any | null
  displayViewMode: 'scene' | 'battlemap'
  bonePile: string[]
  preTutorialActive: boolean
  dungeonDay?: number
  dungeonHour?: number
  floorDurationHours?: number
  safeRoom?: boolean
  encounter?: Record<string, unknown>
}

export interface Campaign {
  id: string
  name: string
  slug: string
  roomCode: string
  themeConfig: {
    primary?: string
    surface?: string
    canvas?: string
    border?: string
    accent?: string
  }
  rulesetConfig: {
    engine?: string
    allowSponsors?: boolean
    safeRoomLocks?: boolean
    unboxingGMLockout?: boolean
    tutorialActive?: boolean
  }
}

// ── App State (full sync payload on connect) ─────────────────
export interface AppState {
  characters: Character[]
  floor: FloorState
  lootQueue: LootBox[]         // all pending/authorised boxes across all chars
  gmLog: string[]              // last 20 GM event strings
  campaign?: Campaign | null
}

// ── WebSocket Messages ───────────────────────────────────────
export type WSMessage =
  | { type: 'hp_update'; charId: string; hp: number }
  | { type: 'mp_update'; charId: string; mp: number }
  | { type: 'viewer_update'; charId: string; viewerCount: number }
  | { type: 'death'; charId: string }
  | { type: 'revive'; charId: string; hp: number }
  | { type: 'room_target_update'; target: number }
  | { type: 'floor_update'; floor: Partial<FloorState> }
  | { type: 'collapse_timer_start'; seconds: number }
  | { type: 'collapse_timer_stop' }
  | { type: 'loot_assign'; lootBox: LootBox }
  | { type: 'loot_authorise'; lootBoxId: string }
  | { type: 'loot_opened'; lootBoxId: string; charId: string }
  | { type: 'announcement'; text: string; label: string }
  | { type: 'achievement_unlock'; charId: string; achievement: Achievement }
  | { type: 'status_effect_add'; charId: string; effect: StatusEffect }
  | { type: 'status_effect_remove'; charId: string; effectId: string }
  | { type: 'mob_hp_update'; mobId: string; hp: number }
  | { type: 'mob_add'; mob: Mob }
  | { type: 'mob_remove'; mobId: string }
  | { type: 'full_state_sync'; state: AppState }  // sent on client connect
  | { type: 'use_item'; charId: string; itemId: string; itemName: string; hpEffect?: number | null; mpEffect?: number | null }
  | { type: 'ping' }
  | { type: 'pong' }
  | { type: 'register'; role: UserRole }
  | { type: 'direct_message'; toCharId: string | 'gm'; fromCharId: string | 'gm'; fromName: string; text: string; timestamp: number }
  | { type: 'full_state_sync_request' }
  | { type: 'ai_favour_update'; charId: string; delta: number }   // +N grant, -N spend
  | { type: 'player_notes_update'; charId: string; notes: string }
  | { type: 'session_reset' }                                     // GM: reset HP/status/mobs/loot
  | { type: 'session_start' }                                     // GM: open session — crawlers can join, display activates
  | { type: 'session_stop' }                                      // GM: close session — kick all crawlers, blank display
  | { type: 'session_snapshot_save'; name: string }               // GM: save named snapshot
  | { type: 'session_snapshot_load'; snapshotId: string }         // GM: restore snapshot
  | { type: 'display_room_enter'; roomId: string; roomName: string; flavourArt: string | null; sceneArt: string | null; battlemapArt: string | null; roomTarget: number; theme: string; themeColour: string; tags: string }
  | { type: 'display_clear' }
  | { type: 'presence_sync'; activeCharIds: string[] }
  | { type: 'play_sound'; soundId: string }
  | { type: 'play_bgm'; soundId: string | null }
  | { type: 'token_move'; charId?: string; mobId?: string; posX: number; posY: number }
  | { type: 'display_view_mode_update'; mode: string }
  | { type: 'bone_harvest_trigger' }
  | { type: 'system_alert'; text: string }
  // ── Official Royal Court rules ─────────────────────────────
  | { type: 'hb_damage'; charId: string; damage: number; dr?: number; damageType?: string; bypassDR?: boolean }
  | { type: 'hb_heal'; charId: string; slots?: number; percent?: number }
  | { type: 'health_set'; charId: string; health: HealthSlot[]; dyingRoundsRemaining?: number | null }
  | { type: 'condition_add'; charId: string; condition: StatusEffect }
  | { type: 'condition_remove'; charId: string; conditionId: string }
  | { type: 'level_up'; charId: string; levels?: number }
  | { type: 'skill_mark'; charId: string; skillId: string }
  | { type: 'skill_advance'; charId: string; skillId: string; roll: number }
  | { type: 'rest'; charId: string; kind: 'short' | 'long' | 'fullDay' | 'hour' }
  | { type: 'check_roll'; result: Record<string, unknown> }
  | { type: 'encounter_update'; encounter: Record<string, unknown> }
  | { type: 'mob_damage'; mobId: string; damage: number; dr?: number }
  | { type: 'mob_heal'; mobId: string; slots: number }
  | { type: 'clock_update'; dungeonDay?: number; dungeonHour?: number; floorDurationHours?: number; safeRoom?: boolean }
