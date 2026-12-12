import { Hono } from 'hono'
import { db } from '../db/client.js'
import { campaigns, floorState, sessionSnapshots, encounterTemplates } from '../db/schema.js'
import { eq, and, desc } from 'drizzle-orm'
import { authenticateGM } from '../utils/auth.js'

export const campaignsRouter = new Hono()

// GET /api/campaigns/by-slug/:slug — Resolve a public campaign by its URL slug
campaignsRouter.get('/by-slug/:slug', async (c) => {
  const { slug } = c.req.param()
  try {
    const [camp] = await db
      .select({
        id: campaigns.id,
        name: campaigns.name,
        slug: campaigns.slug,
        themeConfig: campaigns.themeConfig,
        rulesetConfig: campaigns.rulesetConfig,
        isActive: campaigns.isActive,
      })
      .from(campaigns)
      .where(eq(campaigns.slug, slug.toLowerCase().trim()))
      .limit(1)

    if (!camp) {
      return c.json({ error: 'Campaign not found' }, 404)
    }

    return c.json(camp)
  } catch (error: any) {
    return c.json({ error: error.message }, 500)
  }
})

// GET /api/campaigns — List all campaigns owned by the authenticated GM
campaignsRouter.get('/', async (c) => {
  const gmId = await authenticateGM(c)
  if (!gmId) {
    return c.json({ error: 'Unauthorized' }, 401)
  }

  try {
    const list = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.gmId, gmId))
    
    return c.json(list)
  } catch (error: any) {
    return c.json({ error: error.message }, 500)
  }
})

// POST /api/campaigns — Create a new campaign
campaignsRouter.post('/', async (c) => {
  const gmId = await authenticateGM(c)
  if (!gmId) {
    return c.json({ error: 'Unauthorized' }, 401)
  }

  try {
    const { name, slug, roomCode, rulesetPreset } = await c.req.json()

    if (!name || !slug || !roomCode) {
      return c.json({ error: 'Name, unique slug, and player room code are required' }, 400)
    }

    const normalizedSlug = slug.toLowerCase().replace(/[^a-z0-9-_]/g, '').trim()

    // 1. Check if slug is unique
    const [existingSlug] = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.slug, normalizedSlug))
      .limit(1)

    if (existingSlug) {
      return c.json({ error: 'Campaign slug is already taken' }, 400)
    }

    // 2. Check if roomCode is unique
    const [existingRoomCode] = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.roomCode, roomCode))
      .limit(1)

    if (existingRoomCode) {
      return c.json({ error: 'Player room code is already taken. Choose a different PIN.' }, 400)
    }

    // 3. Define default rulesetConfig based on user-selected preset
    let rulesetConfig = {
      preset: rulesetPreset || 'dcc',
      gameType: rulesetPreset === 'classic-fantasy' ? 'Dark Fantasy' : 'Sci-Fi Crawler',
      terminology: {
        currency: rulesetPreset === 'classic-fantasy' ? 'Gold Pieces' : 'Gold',
        favour: rulesetPreset === 'classic-fantasy' ? 'Inspiration Points' : 'AI Favour Tokens',
        sponsor: rulesetPreset === 'classic-fantasy' ? 'Guild Backing' : 'Sponsors',
        level: rulesetPreset === 'classic-fantasy' ? 'Dungeon Level' : 'Floor',
        mob: rulesetPreset === 'classic-fantasy' ? 'Monster' : 'Mob',
      },
      features: {
        sponsorsEnabled: true,
        favourEnabled: true,
        lootBoxesEnabled: rulesetPreset !== 'classic-fantasy',
        preTutorialWarningEnabled: rulesetPreset !== 'classic-fantasy',
        spectatorMeterEnabled: true,
      }
    }

    // Default theme based on preset
    let themeConfig = rulesetPreset === 'classic-fantasy' 
      ? {
          canvasColor: '#f4eee2', // sand
          primaryColor: '#0b2540', // navy
          accentColor: '#e8a957', // amber
          surfaceColor: '#e9e2d3',
          borderColor: '#d2c7b5',
          textColor: '#1a1a1a',
        }
      : {
          canvasColor: '#070B14', // obsidian bg
          primaryColor: '#7B2FFF', // street violet
          accentColor: '#FFB800', // high-vis gold
          surfaceColor: '#0D1426',
          borderColor: '#1f2d4d',
          textColor: '#f8fafc',
        }

    // 4. Insert Campaign
    const [newCampaign] = await db
      .insert(campaigns)
      .values({
        gmId,
        name,
        slug: normalizedSlug,
        roomCode,
        rulesetConfig,
        themeConfig,
      })
      .returning()

    // 5. Initialize active Floor State record for this campaign!
    await db
      .insert(floorState)
      .values({
        campaignId: newCampaign.id,
        sessionActive: false,
        floorNumber: rulesetPreset === 'classic-fantasy' ? 1 : 3,
        neighbourhoodName: rulesetPreset === 'classic-fantasy' ? 'The Dungeon Entrance' : 'The Over City',
        roomNumber: 1,
        roomTarget: rulesetPreset === 'classic-fantasy' ? 10 : 12,
        roomDescription:
          rulesetPreset === 'classic-fantasy'
            ? 'Welcome to your brand new campaign!'
            : 'Floor 3 — The Over City. Four neighbourhoods, four quests, and a city that wants you dead.',
      })

    return c.json(newCampaign)
  } catch (error: any) {
    console.error('[CREATE CAMPAIGN ERROR]', error)
    return c.json({ error: 'Failed to create campaign: ' + error.message }, 500)
  }
})

// GET /api/campaigns/by-pin/:pin — Lookup campaign by 4-digit room code PIN
campaignsRouter.get('/by-pin/:pin', async (c) => {
  const { pin } = c.req.param()
  try {
    const [camp] = await db
      .select({
        id: campaigns.id,
        name: campaigns.name,
        slug: campaigns.slug,
        themeConfig: campaigns.themeConfig,
        rulesetConfig: campaigns.rulesetConfig,
        isActive: campaigns.isActive,
      })
      .from(campaigns)
      .where(eq(campaigns.roomCode, pin.trim()))
      .limit(1)

    if (!camp) {
      return c.json({ error: 'Campaign not found for this PIN' }, 404)
    }

    return c.json(camp)
  } catch (error: any) {
    return c.json({ error: error.message }, 500)
  }
})

// PATCH /api/campaigns/:id — Update campaign settings (GM only)
campaignsRouter.patch('/:id', async (c) => {
  const gmId = await authenticateGM(c)
  if (!gmId) {
    return c.json({ error: 'Unauthorized' }, 401)
  }

  const { id } = c.req.param()
  try {
    // 1. Verify GM owns this campaign
    const [existing] = await db
      .select()
      .from(campaigns)
      .where(and(eq(campaigns.id, id), eq(campaigns.gmId, gmId)))
      .limit(1)

    if (!existing) {
      return c.json({ error: 'Campaign not found or unauthorized' }, 404)
    }

    const body = await c.req.json()
    const updateData: any = {}

    if (body.name) updateData.name = body.name
    if (body.themeConfig) updateData.themeConfig = body.themeConfig
    if (body.rulesetConfig) updateData.rulesetConfig = body.rulesetConfig
    
    if (body.roomCode) {
      // If roomCode is being changed, verify it is unique
      if (body.roomCode !== existing.roomCode) {
        const [taken] = await db
          .select()
          .from(campaigns)
          .where(eq(campaigns.roomCode, body.roomCode))
          .limit(1)

        if (taken) {
          return c.json({ error: 'Player PIN/Room Code is already taken by another campaign.' }, 400)
        }
      }
      updateData.roomCode = body.roomCode
    }

    const [updated] = await db
      .update(campaigns)
      .set(updateData)
      .where(eq(campaigns.id, id))
      .returning()

    return c.json(updated)
  } catch (error: any) {
    console.error('[PATCH CAMPAIGN ERROR]', error)
    return c.json({ error: error.message }, 500)
  }
})

// ── Session snapshots (GM only) ───────────────────────────────
campaignsRouter.get('/:id/snapshots', async (c) => {
  const gmId = await authenticateGM(c)
  if (!gmId) return c.json({ error: 'Unauthorized' }, 401)

  const { id } = c.req.param()
  const [campaign] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(and(eq(campaigns.id, id), eq(campaigns.gmId, gmId)))
    .limit(1)
  if (!campaign) return c.json({ error: 'Campaign not found or unauthorized' }, 404)

  const rows = await db
    .select({
      id: sessionSnapshots.id,
      name: sessionSnapshots.name,
      createdAt: sessionSnapshots.createdAt,
    })
    .from(sessionSnapshots)
    .where(eq(sessionSnapshots.campaignId, id))
    .orderBy(desc(sessionSnapshots.createdAt))

  return c.json(rows)
})

campaignsRouter.delete('/:id/snapshots/:snapshotId', async (c) => {
  const gmId = await authenticateGM(c)
  if (!gmId) return c.json({ error: 'Unauthorized' }, 401)

  const { id, snapshotId } = c.req.param()
  const [campaign] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(and(eq(campaigns.id, id), eq(campaigns.gmId, gmId)))
    .limit(1)
  if (!campaign) return c.json({ error: 'Campaign not found or unauthorized' }, 404)

  await db
    .delete(sessionSnapshots)
    .where(and(eq(sessionSnapshots.id, snapshotId), eq(sessionSnapshots.campaignId, id)))

  return c.json({ ok: true })
})

// ── Saved encounter templates (GM only) ───────────────────────
function normaliseEncounterMobs(value: unknown) {
  if (!Array.isArray(value)) return []
  return value
    .slice(0, 50)
    .map((raw) => {
      const entry = raw as Record<string, unknown>
      return {
        sectionName: String(entry?.sectionName ?? '').trim().slice(0, 120),
        name: String(entry?.name ?? '').trim().slice(0, 160),
        count: Math.max(1, Math.min(50, Math.floor(Number(entry?.count ?? 1)) || 1)),
      }
    })
    .filter((entry) => entry.sectionName && entry.name)
}

campaignsRouter.get('/:id/encounters', async (c) => {
  const gmId = await authenticateGM(c)
  if (!gmId) return c.json({ error: 'Unauthorized' }, 401)

  const { id } = c.req.param()
  const [campaign] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(and(eq(campaigns.id, id), eq(campaigns.gmId, gmId)))
    .limit(1)
  if (!campaign) return c.json({ error: 'Campaign not found or unauthorized' }, 404)

  const rows = await db
    .select({
      id: encounterTemplates.id,
      name: encounterTemplates.name,
      notes: encounterTemplates.notes,
      mobs: encounterTemplates.mobs,
      createdAt: encounterTemplates.createdAt,
      updatedAt: encounterTemplates.updatedAt,
    })
    .from(encounterTemplates)
    .where(eq(encounterTemplates.campaignId, id))
    .orderBy(desc(encounterTemplates.updatedAt))

  return c.json(rows)
})

campaignsRouter.post('/:id/encounters', async (c) => {
  const gmId = await authenticateGM(c)
  if (!gmId) return c.json({ error: 'Unauthorized' }, 401)

  const { id } = c.req.param()
  const [campaign] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(and(eq(campaigns.id, id), eq(campaigns.gmId, gmId)))
    .limit(1)
  if (!campaign) return c.json({ error: 'Campaign not found or unauthorized' }, 404)

  const body = await c.req.json()
  const name = String(body.name ?? '').trim().slice(0, 120)
  const mobs = normaliseEncounterMobs(body.mobs)
  if (!name) return c.json({ error: 'Encounter name is required' }, 400)
  if (mobs.length === 0) return c.json({ error: 'Add at least one mob' }, 400)

  const [created] = await db
    .insert(encounterTemplates)
    .values({
      campaignId: id,
      name,
      notes: String(body.notes ?? '').slice(0, 2000),
      mobs,
    })
    .returning()

  return c.json(created, 201)
})

campaignsRouter.put('/:id/encounters/:encounterId', async (c) => {
  const gmId = await authenticateGM(c)
  if (!gmId) return c.json({ error: 'Unauthorized' }, 401)

  const { id, encounterId } = c.req.param()
  const [campaign] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(and(eq(campaigns.id, id), eq(campaigns.gmId, gmId)))
    .limit(1)
  if (!campaign) return c.json({ error: 'Campaign not found or unauthorized' }, 404)

  const body = await c.req.json()
  const name = String(body.name ?? '').trim().slice(0, 120)
  const mobs = normaliseEncounterMobs(body.mobs)
  if (!name) return c.json({ error: 'Encounter name is required' }, 400)
  if (mobs.length === 0) return c.json({ error: 'Add at least one mob' }, 400)

  const [updated] = await db
    .update(encounterTemplates)
    .set({
      name,
      notes: String(body.notes ?? '').slice(0, 2000),
      mobs,
      updatedAt: new Date(),
    })
    .where(and(eq(encounterTemplates.id, encounterId), eq(encounterTemplates.campaignId, id)))
    .returning()
  if (!updated) return c.json({ error: 'Encounter not found' }, 404)

  return c.json(updated)
})

campaignsRouter.delete('/:id/encounters/:encounterId', async (c) => {
  const gmId = await authenticateGM(c)
  if (!gmId) return c.json({ error: 'Unauthorized' }, 401)

  const { id, encounterId } = c.req.param()
  const [campaign] = await db
    .select({ id: campaigns.id })
    .from(campaigns)
    .where(and(eq(campaigns.id, id), eq(campaigns.gmId, gmId)))
    .limit(1)
  if (!campaign) return c.json({ error: 'Campaign not found or unauthorized' }, 404)

  await db
    .delete(encounterTemplates)
    .where(and(eq(encounterTemplates.id, encounterId), eq(encounterTemplates.campaignId, id)))

  return c.json({ ok: true })
})
