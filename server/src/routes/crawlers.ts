import { Hono } from 'hono'
import { db } from '../db/client.js'
import { campaigns, crawlers } from '../db/schema.js'
import { eq } from 'drizzle-orm'
import { createHealthBar } from '../shared/rules/health.js'
import { statMod, statMods } from '../shared/rules/stats.js'
import { enhancedStatsFromGear, totalDr } from '../shared/rules/gear.js'
import { authenticateGM } from '../utils/auth.js'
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

async function campaignForCrawler(id: string) {
  const [row] = await db
    .select({ campaignId: crawlers.campaignId })
    .from(crawlers)
    .where(eq(crawlers.id, id))
    .limit(1)
  if (!row?.campaignId) return null
  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, row.campaignId)).limit(1)
  return campaign ?? null
}

function campaignPin(c: any): string | null {
  return c.req.header('X-Campaign-Pin')?.trim() || null
}

// GET /api/crawlers?campaignId=... — GM only
crawlersRouter.get('/', async (c) => {
  const gmId = await authenticateGM(c)
  if (!gmId) return c.json({ error: 'Unauthorized' }, 401)

  const campaignId = c.req.query('campaignId')
  if (!campaignId) return c.json({ error: 'campaignId is required' }, 400)

  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId)).limit(1)
  if (!campaign || campaign.gmId !== gmId) return c.json({ error: 'Forbidden' }, 403)

  const rows = await db.select().from(crawlers).where(eq(crawlers.campaignId, campaignId))
  return c.json(rows)
})

// GET /api/crawlers/:id — GM only
crawlersRouter.get('/:id', async (c) => {
  const gmId = await authenticateGM(c)
  if (!gmId) return c.json({ error: 'Unauthorized' }, 401)

  const id = c.req.param('id')
  const campaign = await campaignForCrawler(id)
  if (!campaign) return c.json({ error: 'Not found' }, 404)
  if (campaign.gmId !== gmId) return c.json({ error: 'Forbidden' }, 403)

  const [row] = await db.select().from(crawlers).where(eq(crawlers.id, id))
  if (!row) return c.json({ error: 'Not found' }, 404)
  return c.json(row)
})

// POST /api/crawlers — GM token or the campaign PIN
crawlersRouter.post('/', async (c) => {
  const body = await c.req.json()
  const campaignId = body.campaignId ?? null
  if (!campaignId) return c.json({ error: 'campaignId is required' }, 400)

  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId)).limit(1)
  if (!campaign) return c.json({ error: 'Campaign not found' }, 404)

  const gmId = await authenticateGM(c)
  const pin = campaignPin(c)
  const isOwner = Boolean(gmId && campaign.gmId === gmId)
  const pinOk = Boolean(pin && campaign.roomCode === pin)
  if (!isOwner && !pinOk) return c.json({ error: 'Forbidden' }, 403)

  const stats = coerceStats(body.stats)
  const gear = (body.gear ?? {}) as any
  const enhancedStats = enhancedStatsFromGear(stats, gear)
  const conMod = statMod(enhancedStats.CON)
  const baseDr = Math.max(0, Number(body.baseDr ?? body.dr ?? 0) || 0)
  const dr = totalDr(baseDr, gear)

  // Auto-assign the next free player slot (1-4) when none is supplied.
  let slot = body.slot ?? null
  if (slot == null) {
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
      baseDr,
      dr,
      move: body.move ?? 20,
      step: body.step ?? 10,
      popularity: body.popularity ?? 0,
      statPoints: body.statPoints ?? 0,
      skills: body.skills ?? [],
      attacks: body.attacks ?? [],
      gear,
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

// PATCH /api/crawlers/:id
// - GM token: full sheet edit
// - Campaign PIN: only slot / isActive (claim, retire, hide)
crawlersRouter.patch('/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()
  const campaign = await campaignForCrawler(id)
  if (!campaign) return c.json({ error: 'Not found' }, 404)

  const gmId = await authenticateGM(c)
  const pin = campaignPin(c)
  const isOwner = Boolean(gmId && campaign.gmId === gmId)
  const pinOk = Boolean(pin && campaign.roomCode === pin)
  const keys = Object.keys(body)
  const playerFields = keys.length > 0 && keys.every((key) => key === 'slot' || key === 'isActive')

  if (!isOwner && !(pinOk && playerFields)) {
    return c.json({ error: 'Forbidden' }, 403)
  }

  // Whitelist mutable columns. The client sends the full sheet (including
  // createdAt/updatedAt), and Drizzle would otherwise try to write those
  // read-only timestamps back as numbers.
  const [existing] = await db.select().from(crawlers).where(eq(crawlers.id, id)).limit(1)
  if (!existing) return c.json({ error: 'Not found' }, 404)

  const allowed = new Set([
    'crawlerName', 'playerName', 'crawlerNumber', 'pronouns', 'level', 'floor',
    'race', 'className', 'size', 'sizeName', 'stats', 'enhancedStats', 'statMods',
    'health', 'maxMana', 'currentMana', 'aiFavor', 'baseDr', 'dr', 'move', 'step', 'popularity',
    'statPoints',
    'skills', 'attacks', 'gear', 'hotlist', 'inventory', 'conditions', 'achievements',
    'sponsors', 'notes', 'playerNotes', 'pastTrauma', 'looseEnds', 'regrets',
    'isAlive', 'dyingRoundsRemaining', 'isActive', 'slot', 'portrait',
  ])
  const values: Record<string, unknown> = { updatedAt: new Date() }
  for (const [key, value] of Object.entries(body)) {
    if (allowed.has(key)) values[key] = value
  }
  if (body.stats) values.stats = coerceStats(body.stats)
  if (body.stats || body.gear) {
    const baseStats = coerceStats(body.stats ?? existing.stats)
    const gear = (body.gear ?? existing.gear ?? {}) as any
    const enhancedStats = enhancedStatsFromGear(baseStats, gear)
    values.enhancedStats = enhancedStats
    values.statMods = statMods(enhancedStats)
  } else if (body.enhancedStats) {
    values.enhancedStats = coerceStats(body.enhancedStats)
    values.statMods = statMods(values.enhancedStats as Stats)
  }
  if (body.baseDr != null || body.dr != null || body.gear) {
    const baseDr = Math.max(0, Number(body.baseDr ?? body.dr ?? existing.baseDr ?? existing.dr ?? 0) || 0)
    const gear = (body.gear ?? existing.gear ?? {}) as any
    values.baseDr = baseDr
    values.dr = totalDr(baseDr, gear)
  }

  const [updated] = await db.update(crawlers).set(values).where(eq(crawlers.id, id)).returning()
  if (!updated) return c.json({ error: 'Not found' }, 404)
  return c.json(updated)
})

// DELETE /api/crawlers/:id — GM token or the campaign PIN (player vaporize)
crawlersRouter.delete('/:id', async (c) => {
  const id = c.req.param('id')
  const campaign = await campaignForCrawler(id)
  if (!campaign) return c.json({ error: 'Not found' }, 404)

  const gmId = await authenticateGM(c)
  const pin = campaignPin(c)
  const isOwner = Boolean(gmId && campaign.gmId === gmId)
  const pinOk = Boolean(pin && campaign.roomCode === pin)
  if (!isOwner && !pinOk) return c.json({ error: 'Forbidden' }, 403)

  await db.delete(crawlers).where(eq(crawlers.id, id))
  return c.json({ ok: true })
})
