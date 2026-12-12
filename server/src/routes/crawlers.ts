import { Hono } from 'hono'
import { db } from '../db/client.js'
import { crawlers } from '../db/schema.js'
import { eq } from 'drizzle-orm'
import { createHealthBar } from '../shared/rules/health.js'
import { statMod, statMods } from '../shared/rules/stats.js'
import type { Stats } from '../shared/types.js'

export const crawlersRouter = new Hono()

const STAT_KEYS = ['STR', 'DEX', 'CON', 'INT', 'CHA'] as const

function coerceStats(value: unknown): Stats {
  const raw = (value ?? {}) as Record<string, unknown>
  return STAT_KEYS.reduce((acc, key) => {
    acc[key] = Number(raw[key] ?? 4)
    return acc
  }, {} as Stats)
}

// GET /api/crawlers — list all, optionally scoped to a campaign
crawlersRouter.get('/', async (c) => {
  const campaignId = c.req.query('campaignId')
  const query = db.select().from(crawlers)
  const rows = campaignId
    ? await query.where(eq(crawlers.campaignId, campaignId))
    : await query
  return c.json(rows)
})

// GET /api/crawlers/:id
crawlersRouter.get('/:id', async (c) => {
  const id = c.req.param('id')
  const [row] = await db.select().from(crawlers).where(eq(crawlers.id, id))
  if (!row) return c.json({ error: 'Not found' }, 404)
  return c.json(row)
})

// POST /api/crawlers — create an official crawler
crawlersRouter.post('/', async (c) => {
  const body = await c.req.json()
  const campaignId = body.campaignId ?? null
  const stats = coerceStats(body.stats)
  const enhancedStats = coerceStats(body.enhancedStats ?? body.stats)
  const conMod = statMod(enhancedStats.CON)

  // Auto-assign the next free player slot (1-4) when none is supplied.
  let slot = body.slot ?? null
  if (slot == null && campaignId) {
    const existing = await db
      .select({ slot: crawlers.slot })
      .from(crawlers)
      .where(eq(crawlers.campaignId, campaignId))
    const used = new Set(existing.map((row) => row.slot).filter((value): value is number => typeof value === 'number'))
    for (let i = 1; i <= 4; i++) {
      if (!used.has(i)) {
        slot = i
        break
      }
    }
  }

  const health = Array.isArray(body.health) && body.health.length > 0
    ? body.health
    : createHealthBar(conMod)

  const [created] = await db
    .insert(crawlers)
    .values({
      campaignId,
      crawlerName: String(body.crawlerName ?? 'UNNAMED').trim().toUpperCase(),
      playerName: String(body.playerName ?? 'Player').trim(),
      crawlerNumber: body.crawlerNumber ?? Math.floor(500_000 + Math.random() * 12_400_000),
      pronouns: body.pronouns ?? '',
      level: body.level ?? 10,
      floor: body.floor ?? 3,
      race: body.race ?? '',
      className: body.className ?? body.class ?? '',
      size: body.size ?? 4,
      sizeName: body.sizeName ?? 'Medium',
      stats,
      enhancedStats,
      statMods: statMods(enhancedStats),
      health,
      maxMana: body.maxMana ?? body.maxMp ?? enhancedStats.INT,
      currentMana: body.currentMana ?? body.mp ?? enhancedStats.INT,
      aiFavor: body.aiFavor ?? body.aiFavour ?? 0,
      dr: body.dr ?? 0,
      move: body.move ?? 20,
      step: body.step ?? 10,
      popularity: body.popularity ?? 0,
      skills: body.skills ?? [],
      attacks: body.attacks ?? [],
      gear: body.gear ?? {},
      hotlist: body.hotlist ?? [],
      inventory: body.inventory ?? [],
      conditions: body.conditions ?? [],
      achievements: body.achievements ?? [],
      sponsors: body.sponsors ?? [],
      notes: body.notes ?? '',
      playerNotes: body.playerNotes ?? '',
      pastTrauma: body.pastTrauma ?? '',
      looseEnds: body.looseEnds ?? '',
      regrets: body.regrets ?? '',
      portrait: body.portrait ?? null,
      slot,
    })
    .returning()

  return c.json(created, 201)
})

// PATCH /api/crawlers/:id — update crawler data
crawlersRouter.patch('/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()

  // Whitelist mutable columns. The client sends the full sheet (including
  // createdAt/updatedAt), and Drizzle would otherwise try to write those
  // read-only timestamps back as numbers.
  const allowed = new Set([
    'crawlerName', 'playerName', 'crawlerNumber', 'pronouns', 'level', 'floor',
    'race', 'className', 'size', 'sizeName', 'stats', 'enhancedStats', 'statMods',
    'health', 'maxMana', 'currentMana', 'aiFavor', 'dr', 'move', 'step', 'popularity',
    'skills', 'attacks', 'gear', 'hotlist', 'inventory', 'conditions', 'achievements',
    'sponsors', 'notes', 'playerNotes', 'pastTrauma', 'looseEnds', 'regrets',
    'isAlive', 'dyingRoundsRemaining', 'isActive', 'slot', 'portrait',
  ])
  const values: Record<string, unknown> = { updatedAt: new Date() }
  for (const [key, value] of Object.entries(body)) {
    if (allowed.has(key)) values[key] = value
  }
  if (body.stats) values.stats = coerceStats(body.stats)
  if (body.enhancedStats) {
    values.enhancedStats = coerceStats(body.enhancedStats)
    values.statMods = statMods(values.enhancedStats as Stats)
  } else if (body.stats) {
    values.statMods = statMods(values.stats as Stats)
  }

  const [updated] = await db.update(crawlers).set(values).where(eq(crawlers.id, id)).returning()
  if (!updated) return c.json({ error: 'Not found' }, 404)
  return c.json(updated)
})

// DELETE /api/crawlers/:id
crawlersRouter.delete('/:id', async (c) => {
  const id = c.req.param('id')
  await db.delete(crawlers).where(eq(crawlers.id, id))
  return c.json({ ok: true })
})
