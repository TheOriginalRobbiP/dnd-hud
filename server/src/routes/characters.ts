import { Hono } from 'hono'
import { db } from '../db/client.js'
import { characters } from '../db/schema.js'
import { eq } from 'drizzle-orm'

export const charactersRouter = new Hono()

// GET /api/characters — list all
charactersRouter.get('/', async (c) => {
  const all = await db.select().from(characters)
  return c.json(all)
})

// GET /api/characters/:id
charactersRouter.get('/:id', async (c) => {
  const id = c.req.param('id')
  const [char] = await db.select().from(characters).where(eq(characters.id, id))
  if (!char) return c.json({ error: 'Not found' }, 404)
  return c.json(char)
})

// POST /api/characters — create (GM only)
charactersRouter.post('/', async (c) => {
  const body = await c.req.json()

  const inventory = body.inventory ?? []
  let equipment = body.equipment ?? {}

  // If no slot was supplied, auto-assign the next free player slot (1-4)
  // so a GM-created crawler is immediately selectable in the player lobby.
  let slot = body.slot ?? null
  if (slot == null && body.campaignId) {
    const existing = await db
      .select({ slot: characters.slot })
      .from(characters)
      .where(eq(characters.campaignId, body.campaignId))
    const used = new Set(existing.map((c) => c.slot).filter((s): s is number => typeof s === 'number'))
    for (let i = 1; i <= 4; i++) {
      if (!used.has(i)) {
        slot = i
        break
      }
    }
  }

  // If equipment is empty or not provided, but starting inventory exists,
  // dynamically build the equipment slots to auto-wear equipped starting gear
  if (Object.keys(equipment).length === 0 && inventory.length > 0) {
    const slots = ['head', 'face', 'neck', 'chest', 'arms', 'hands', 'fingers', 'legs', 'feet', 'toes', 'nipples', 'mainHand', 'offHand']
    for (const slot of slots) {
      equipment[slot] = null
    }
    for (const item of inventory) {
      if (item.isEquipped && item.equippedSlot && slots.includes(item.equippedSlot)) {
        equipment[item.equippedSlot] = item
      }
    }
  }

  const [created] = await db.insert(characters).values({
    campaignId: body.campaignId ?? null,
    crawlerName: body.crawlerName,
    playerName: body.playerName,
    crawlerNumber: body.crawlerNumber ?? Math.floor(500_000 + Math.random() * 12_400_000),
    pronouns: body.pronouns ?? '',
    class: body.class ?? null,
    race: body.race ?? null,
    level: body.level ?? 10,
    floor: body.floor ?? 3,
    hp: body.hp ?? 10,
    maxHp: body.maxHp ?? 10,
    mp: body.mp ?? 0,
    maxMp: body.maxMp ?? 0,
    stats: body.stats ?? { STR: 4, DEX: 4, CON: 4, INT: 4, CHA: 4, WIS: 4 },
    enhancedStats: body.enhancedStats ?? body.stats ?? { STR: 4, DEX: 4, CON: 4, INT: 4, CHA: 4, WIS: 4 },
    health: body.health ?? [],
    dr: body.dr ?? 0,
    move: body.move ?? 20,
    step: body.step ?? 10,
    size: body.size ?? 4,
    sizeName: body.sizeName ?? 'Medium',
    popularity: body.popularity ?? 0,
    statPointsBanked: body.statPointsBanked ?? 0,
    skills: body.skills ?? [],
    attacks: body.attacks ?? [],
    equipment,
    gear: body.gear ?? {},
    hotlist: body.hotlist ?? [],
    inventory,
    achievements: body.achievements ?? [],
    viewerCount: body.viewerCount ?? 1000,
    sponsors: body.sponsors ?? [],
    statusEffects: body.statusEffects ?? [],
    conditions: body.conditions ?? [],
    notes: body.notes ?? '',
    playerNotes: body.playerNotes ?? '',
    pastTrauma: body.pastTrauma ?? '',
    looseEnds: body.looseEnds ?? '',
    regrets: body.regrets ?? '',
    slot: slot,
    portrait: body.portrait ?? null,
    aiFavour: body.aiFavour ?? body.aiFavor ?? 0,
  }).returning()
  return c.json(created, 201)
})

// PATCH /api/characters/:id — update character data (GM only)
charactersRouter.patch('/:id', async (c) => {
  const id = c.req.param('id')
  const body = await c.req.json()
  const [updated] = await db.update(characters)
    .set({ ...body, updatedAt: new Date() })
    .where(eq(characters.id, id))
    .returning()
  if (!updated) return c.json({ error: 'Not found' }, 404)
  return c.json(updated)
})

// DELETE /api/characters/:id
charactersRouter.delete('/:id', async (c) => {
  const id = c.req.param('id')
  await db.delete(characters).where(eq(characters.id, id))
  return c.json({ ok: true })
})
