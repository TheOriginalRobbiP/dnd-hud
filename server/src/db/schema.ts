import { pgTable, text, integer, boolean, jsonb, timestamp, uuid, unique } from 'drizzle-orm/pg-core'

// ── Users (GMs) ───────────────────────────────────────────────
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
}, (t) => ({
  emailUnique: unique().on(t.email),
}))

// ── Campaigns ─────────────────────────────────────────────────
export const campaigns = pgTable('campaigns', {
  id: uuid('id').primaryKey().defaultRandom(),
  gmId: uuid('gm_id').references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  roomCode: text('room_code').notNull(),
  themeConfig: jsonb('theme_config').notNull().default({}),
  rulesetConfig: jsonb('ruleset_config').notNull().default({}),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
}, (t) => ({
  slugUnique: unique().on(t.slug),
  roomCodeUnique: unique().on(t.roomCode),
}))

// ── Crawlers (official Royal Court sheet) ─────────────────────
export const crawlers = pgTable('crawlers', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  crawlerName: text('crawler_name').notNull(),
  playerName: text('player_name').notNull(),
  crawlerNumber: integer('crawler_number').notNull().default(0),
  pronouns: text('pronouns').notNull().default(''),
  level: integer('level').notNull().default(10),
  floor: integer('floor').notNull().default(3),

  race: text('race').notNull().default(''),
  className: text('class_name').notNull().default(''),
  size: integer('size').notNull().default(4),
  sizeName: text('size_name').notNull().default('Medium'),

  stats: jsonb('stats').notNull().default({}),
  enhancedStats: jsonb('enhanced_stats').notNull().default({}),
  statMods: jsonb('stat_mods').notNull().default({}),

  health: jsonb('health').notNull().default([]),
  maxMana: integer('max_mana').notNull().default(0),
  currentMana: integer('current_mana').notNull().default(0),
  aiFavor: integer('ai_favor').notNull().default(0),
  baseDr: integer('base_dr'),
  dr: integer('dr').notNull().default(0),
  move: integer('move').notNull().default(20),
  step: integer('step').notNull().default(10),
  popularity: integer('popularity').notNull().default(0),
  statPoints: integer('stat_points').notNull().default(0),

  skills: jsonb('skills').notNull().default([]),
  attacks: jsonb('attacks').notNull().default([]),
  gear: jsonb('gear').notNull().default({}),
  hotlist: jsonb('hotlist').notNull().default([]),
  inventory: jsonb('inventory').notNull().default([]),
  conditions: jsonb('conditions').notNull().default([]),
  achievements: jsonb('achievements').notNull().default([]),
  sponsors: jsonb('sponsors').notNull().default([]),

  notes: text('notes').notNull().default(''),
  playerNotes: text('player_notes').notNull().default(''),
  pastTrauma: text('past_trauma').notNull().default(''),
  looseEnds: text('loose_ends').notNull().default(''),
  regrets: text('regrets').notNull().default(''),

  isAlive: boolean('is_alive').notNull().default(true),
  dyingRoundsRemaining: integer('dying_rounds_remaining'),
  isActive: boolean('is_active').notNull().default(true),
  slot: integer('slot'),
  portrait: text('portrait'),

  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
})

// ── Floor / clock state ───────────────────────────────────────
export const floorState = pgTable('floor_state', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  sessionActive: boolean('session_active').notNull().default(false),
  floorNumber: integer('floor_number').notNull().default(3),
  neighbourhoodName: text('neighbourhood_name').notNull().default('The Over City'),
  roomNumber: integer('room_number').notNull().default(1),
  roomTarget: integer('room_target').notNull().default(12),
  roomDescription: text('room_description').notNull().default(''),
  collapseTimerSeconds: integer('collapse_timer_seconds'),
  collapseTimerActive: boolean('collapse_timer_active').notNull().default(false),
  collapseTimerStartedAt: timestamp('collapse_timer_started_at'),
  activeMobs: jsonb('active_mobs').notNull().default([]),
  dungeonDay: integer('dungeon_day').notNull().default(1),
  dungeonHour: integer('dungeon_hour').notNull().default(0),
  floorDurationHours: integer('floor_duration_hours').notNull().default(240),
  safeRoom: boolean('safe_room').notNull().default(false),
  encounter: jsonb('encounter').notNull().default({}),
  rolls: jsonb('rolls').notNull().default([]),
  updatedAt: timestamp('updated_at').defaultNow(),
})

// ── Loot boxes ────────────────────────────────────────────────
export const lootBoxes = pgTable('loot_boxes', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  tier: text('tier').notNull(),
  boxType: text('box_type').notNull().default('adventurer'),
  contents: jsonb('contents').notNull().default([]),
  state: text('state').notNull().default('pending'),
  assignedTo: text('assigned_to').notNull(),
  assignedAt: timestamp('assigned_at').defaultNow(),
  openedAt: timestamp('opened_at'),
})

// ── GM log ────────────────────────────────────────────────────
export const gmLog = pgTable('gm_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

// ── Session snapshots ─────────────────────────────────────────
export const sessionSnapshots = pgTable('session_snapshots', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  snapshotData: jsonb('snapshot_data').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
})

// ── Saved encounter templates ─────────────────────────────────
export const encounterTemplates = pgTable('encounter_templates', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  notes: text('notes').notNull().default(''),
  mobs: jsonb('mobs').notNull().default([]),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
})
