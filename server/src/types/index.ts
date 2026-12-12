// ============================================================
// THE HUD — Official-only app types
// Built on the Royal Court shared rules model. No homebrew.
// ============================================================

import type {
  Achievement,
  Attack,
  BoxType,
  CheckResult,
  Condition,
  GearItem,
  GearSlot,
  HealthSlot,
  LootTier,
  MobStatBlock,
  RollLogEntry,
  Skill,
  Sponsor,
  StatKey,
  StatMods,
  Stats,
  CharacterSheet,
} from '../shared/types.js'

export type {
  Achievement,
  Attack,
  BoxType,
  CheckResult,
  Condition,
  GearItem,
  GearSlot,
  HealthSlot,
  LootTier,
  MobStatBlock,
  RollLogEntry,
  Skill,
  Sponsor,
  StatKey,
  StatMods,
  Stats,
}

export type UserRole = 'gm' | 'display' | `player:${string}`
export type LootBoxState = 'pending' | 'authorised' | 'opened'

/** A player-controlled crawler: the official sheet plus app-only fields. */
export interface Crawler extends CharacterSheet {
  isActive: boolean
  slot: number | null
  portrait: string | null
  playerNotes: string
  statPoints: number
}

export interface CampaignThemeConfig {
  primary?: string
  surface?: string
  canvas?: string
  border?: string
  accent?: string
  primaryColor?: string
  surfaceColor?: string
  canvasColor?: string
  borderColor?: string
  accentColor?: string
  textColor?: string
}

export interface CampaignRulesetConfig {
  preset?: 'dcc' | 'classic-fantasy'
  gameType?: string
  terminology?: Record<string, string>
  features?: {
    sponsorsEnabled?: boolean
    favourEnabled?: boolean
    lootBoxesEnabled?: boolean
    preTutorialWarningEnabled?: boolean
    spectatorMeterEnabled?: boolean
  }
}

export interface Campaign {
  id: string
  name: string
  slug: string
  roomCode: string
  themeConfig: CampaignThemeConfig
  rulesetConfig: CampaignRulesetConfig
  isActive?: boolean
  createdAt?: string | number
}

export interface FloorState {
  sessionActive: boolean
  floorNumber: number
  neighbourhoodName: string
  roomNumber: number
  roomTarget: number
  roomDescription: string
  collapseTimerSeconds: number | null
  collapseTimerActive: boolean
  collapseTimerStartedAt: number | null
  activeMobs: MobStatBlock[]
  dungeonDay: number
  dungeonHour: number
  floorDurationHours: number
  safeRoom: boolean
  encounter: Record<string, unknown>
}

export interface LootBox {
  id: string
  tier: LootTier
  boxType: BoxType
  contents: GearItem[]
  state: LootBoxState
  assignedTo: string
  assignedAt: number
}

export interface Combatant {
  id: string
  kind: 'crawler' | 'mob'
  name: string
  initiative: number
  actionsUsed: number
}

export interface CombatState {
  active: boolean
  round: number
  turnIndex: number
  combatants: Combatant[]
}

export interface CheckRequest {
  charId: string
  label: string
  stat: StatKey
  rank: number
  kind: 'stat' | 'unopposed' | 'opposed' | 'evade'
  difficulty: number
}

export interface AppState {
  crawlers: Crawler[]
  floor: FloorState
  lootQueue: LootBox[]
  gmLog: string[]
  campaign?: Campaign | null
  rolls: RollLogEntry[]
}

// ── WebSocket protocol ───────────────────────────────────────
export type WSMessage =
  // connection / presence
  | { type: 'register'; role: UserRole; token?: string }
  | { type: 'ping' }
  | { type: 'pong' }
  | { type: 'full_state_sync'; state: AppState }
  | { type: 'full_state_sync_request' }
  | { type: 'presence_sync'; activeCrawlerIds: string[] }
  | { type: 'announcement'; text: string; label: string }
  | { type: 'system_alert'; text: string }
  | {
      type: 'direct_message'
      toCharId: string | 'gm'
      fromCharId: string | 'gm'
      fromName: string
      text: string
      timestamp: number
    }
  // health bar
  | { type: 'hb_damage'; charId: string; damage: number; dr?: number; damageType?: string; bypassDR?: boolean }
  | { type: 'hb_heal'; charId: string; slots?: number; percent?: number }
  | { type: 'health_set'; charId: string; health: HealthSlot[]; dyingRoundsRemaining?: number | null }
  | { type: 'death'; charId: string }
  | { type: 'revive'; charId: string }
  // conditions / progression
  | { type: 'condition_add'; charId: string; condition: Condition }
  | { type: 'condition_remove'; charId: string; conditionId: string }
  | { type: 'mana_update'; charId: string; mana: number }
  | { type: 'level_up'; charId: string; levels?: number }
  | { type: 'spend_stat_point'; charId: string; stat: StatKey }
  | { type: 'two_hours_pass' }
  | { type: 'end_of_floor' }
  | { type: 'party_rest'; kind: 'short' | 'long' | 'fullDay' }
  | { type: 'skill_mark'; charId: string; skillId: string }
  | { type: 'skill_advance'; charId: string; skillId: string; roll: number }
  | { type: 'rest'; charId: string; kind: 'short' | 'long' | 'fullDay' | 'hour' }
  | { type: 'popularity_update'; charId: string; delta: number }
  // gear / inventory
  | { type: 'equip_item'; charId: string; itemId: string; slot: GearSlot }
  | { type: 'unequip_item'; charId: string; itemId: string }
  | { type: 'use_item'; charId: string; itemId: string }
  | { type: 'hotlist_set'; charId: string; itemId: string; index: number }
  | { type: 'notes_update'; charId: string; notes: string; playerNotes?: string }
  | { type: 'player_notes_update'; charId: string; playerNotes: string }
  // loot
  | { type: 'loot_assign'; lootBox: LootBox }
  | { type: 'loot_authorise'; lootBoxId: string }
  | { type: 'loot_opened'; lootBoxId: string; charId: string }
  | { type: 'grant_item'; charId: string; item: GearItem }
  // mobs
  | { type: 'mob_add'; mob: MobStatBlock }
  | { type: 'mobs_add'; mobs: MobStatBlock[] }
  | { type: 'mob_remove'; mobId: string }
  | { type: 'mob_damage'; mobId: string; damage: number; dr?: number }
  | { type: 'mob_heal'; mobId: string; slots: number }
  | { type: 'combat_update'; combat: CombatState | null }
  | { type: 'combat_end_round' }
  // clock / session
  | { type: 'clock_update'; dungeonDay?: number; dungeonHour?: number; floorDurationHours?: number; safeRoom?: boolean; roomTarget?: number; roomDescription?: string; neighbourhoodName?: string; floorNumber?: number; roomNumber?: number; encounter?: Record<string, unknown> }
  | { type: 'session_start' }
  | { type: 'session_stop' }
  | { type: 'session_reset' }
  | { type: 'session_snapshot_save'; name: string }
  | { type: 'session_snapshot_load'; snapshotId: string }
  // rolling / achievements / sponsors / audio
  | { type: 'check_roll'; result: RollLogEntry }
  | { type: 'check_request'; request: CheckRequest }
  | { type: 'achievement_unlock'; charId: string; achievement: Achievement }
  | { type: 'sponsor_set'; charId: string; sponsor: Sponsor }
  | { type: 'play_sound'; soundId: string }
