import crypto from 'crypto'
import { db } from './client.js'
import { crawlers, floorState, lootBoxes, gmLog, sessionSnapshots, campaigns } from './schema.js'
import { desc, eq, ne, and } from 'drizzle-orm'
import type { AppState, WSMessage, Crawler, FloorState, LootBox, Campaign, CombatState } from '../types/index.js'
import {
  applyDamage,
  createHealthBar,
  fullDayRest,
  healPercent,
  healSlots,
  isDying,
  longRest,
  restHour,
  shortRest,
} from '../shared/rules/health.js'
import { statMod, statMods } from '../shared/rules/stats.js'
import { deriveEquippedStats, healthAtConMod, totalDr } from '../shared/rules/gear.js'
import { rollDice } from '../shared/rules/dice.js'
import { conditionTickDamage } from '../shared/data/conditions.js'
import { skillAdvancementCadence, skillAdvancementCheck, twoHourLevelUp } from '../shared/rules/advancement.js'
import type { HealthSlot, Skill, GearItem, GearSlot, Condition, RollLogEntry, Stats } from '../shared/types.js'

const SANDBOX_CAMPAIGN_ID = '00000000-0000-0000-0000-000000000000'
const STAT_KEYS = ['STR', 'DEX', 'CON', 'INT', 'CHA'] as const

const DEFAULT_FLOOR = {
  sessionActive: false,
  floorNumber: 3,
  neighbourhoodName: 'The Over City',
  roomNumber: 1,
  roomTarget: 12,
  roomDescription: '',
  collapseTimerSeconds: null,
  collapseTimerActive: false,
  collapseTimerStartedAt: null,
  activeMobs: [],
  dungeonDay: 1,
  dungeonHour: 0,
  floorDurationHours: 240,
  safeRoom: false,
  encounter: {},
  rolls: [],
}

function defaultStats(): Stats {
  return { STR: 4, DEX: 4, CON: 4, INT: 4, CHA: 4 }
}

function coerceStats(value: unknown): Stats {
  const raw = (value ?? {}) as Record<string, unknown>
  return STAT_KEYS.reduce((acc, key) => {
    acc[key] = Number(raw[key] ?? 4)
    return acc
  }, {} as Stats)
}

function normalizeCrawler(row: any): Crawler {
  const stats = coerceStats(row.stats)
  const enhancedStats = coerceStats(row.enhancedStats ?? row.enhanced_stats ?? stats)
  const gear = (row.gear ?? {}) as Crawler['gear']
  // Older rows have no baseDr: treat the stored DR as the base, since gear DR
  // was not applied automatically before this field existed.
  const baseDr = Math.max(0, Number(row.baseDr ?? row.base_dr ?? row.dr ?? 0) || 0)
  return {
    ...row,
    stats,
    enhancedStats,
    statMods: row.statMods ?? row.stat_mods ?? statMods(enhancedStats),
    health: Array.isArray(row.health) ? (row.health as HealthSlot[]) : [],
    skills: Array.isArray(row.skills) ? (row.skills as Skill[]) : [],
    attacks: Array.isArray(row.attacks) ? row.attacks : [],
    gear,
    baseDr,
    dr: totalDr(baseDr, gear),
    hotlist: Array.isArray(row.hotlist) ? row.hotlist : [],
    inventory: Array.isArray(row.inventory) ? (row.inventory as GearItem[]) : [],
    conditions: Array.isArray(row.conditions) ? (row.conditions as Condition[]) : [],
    achievements: Array.isArray(row.achievements) ? row.achievements : [],
    sponsors: Array.isArray(row.sponsors) ? row.sponsors : [],
    isActive: row.isActive !== false,
    slot: row.slot ?? null,
    portrait: row.portrait ?? null,
    playerNotes: row.playerNotes ?? '',
    statPoints: Number(row.statPoints ?? 0),
    createdAt: row.createdAt instanceof Date ? row.createdAt.getTime() : Number(row.createdAt ?? Date.now()),
    updatedAt: row.updatedAt instanceof Date ? row.updatedAt.getTime() : Number(row.updatedAt ?? Date.now()),
  } as Crawler
}

function normalizeFloor(row: any): FloorState {
  return {
    sessionActive: row.sessionActive === true,
    floorNumber: Number(row.floorNumber ?? 3),
    neighbourhoodName: row.neighbourhoodName ?? 'The Over City',
    roomNumber: Number(row.roomNumber ?? 1),
    roomTarget: Number(row.roomTarget ?? 12),
    roomDescription: row.roomDescription ?? '',
    collapseTimerSeconds: row.collapseTimerSeconds ?? null,
    collapseTimerActive: row.collapseTimerActive === true,
    collapseTimerStartedAt:
      row.collapseTimerStartedAt instanceof Date
        ? row.collapseTimerStartedAt.getTime()
        : row.collapseTimerStartedAt ?? null,
    activeMobs: Array.isArray(row.activeMobs) ? row.activeMobs : [],
    dungeonDay: Number(row.dungeonDay ?? 1),
    dungeonHour: Number(row.dungeonHour ?? 0),
    floorDurationHours: Number(row.floorDurationHours ?? 240),
    safeRoom: row.safeRoom === true,
    encounter: row.encounter ?? {},
  }
}

function normalizeLootBox(row: any): LootBox {
  return {
    id: row.id,
    tier: row.tier,
    boxType: row.boxType ?? 'adventurer',
    contents: Array.isArray(row.contents) ? row.contents : [],
    state: row.state ?? 'pending',
    assignedTo: row.assignedTo,
    assignedAt: row.assignedAt instanceof Date ? row.assignedAt.getTime() : Number(row.assignedAt ?? Date.now()),
  }
}

export async function ensureFloorState(campaignId: string = SANDBOX_CAMPAIGN_ID) {
  const existing = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
  if (existing.length === 0) {
    await db.insert(floorState).values({ campaignId, ...(DEFAULT_FLOOR as any) })
    const created = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
    return created[0]
  }
  return existing[0]
}

export async function getFullState(campaignId: string = SANDBOX_CAMPAIGN_ID): Promise<AppState> {
  // A stale campaign id (for example from a wiped database) must never take the
  // WebSocket down. Return an empty state instead of trying to insert floor state
  // against a campaign row that does not exist.
  const [camp] = await db.select().from(campaigns).where(eq(campaigns.id, campaignId)).limit(1)
  if (!camp) {
    return {
      crawlers: [],
      floor: normalizeFloor(DEFAULT_FLOOR),
      lootQueue: [],
      gmLog: [],
      campaign: null,
      rolls: [],
    }
  }

  const [rows, floor, loot, log] = await Promise.all([
    db.select().from(crawlers).where(eq(crawlers.campaignId, campaignId)),
    ensureFloorState(campaignId),
    db.select().from(lootBoxes).where(and(eq(lootBoxes.campaignId, campaignId), ne(lootBoxes.state, 'opened'))),
    db.select().from(gmLog).where(eq(gmLog.campaignId, campaignId)).orderBy(desc(gmLog.createdAt)).limit(30),
  ])

  return {
    crawlers: rows.map(normalizeCrawler),
    floor: normalizeFloor(floor),
    lootQueue: loot.map(normalizeLootBox),
    gmLog: log.map((entry) => entry.message),
    campaign: (camp as unknown as Campaign | undefined) ?? null,
    rolls: Array.isArray((floor as any).rolls) ? ((floor as any).rolls as RollLogEntry[]) : [],
  }
}

async function getCrawler(campaignId: string, charId: string): Promise<Crawler | null> {
  const [row] = await db
    .select()
    .from(crawlers)
    .where(and(eq(crawlers.id, charId), eq(crawlers.campaignId, campaignId)))
    .limit(1)
  return row ? normalizeCrawler(row) : null
}

function ensureHealth(crawler: Crawler): HealthSlot[] {
  if (crawler.health.length === 10) return crawler.health
  return createHealthBar(statMod(crawler.enhancedStats.CON ?? crawler.stats.CON))
}

function conMod(crawler: Crawler): number {
  return Math.max(1, statMod(crawler.enhancedStats.CON ?? crawler.stats.CON))
}

async function updateCrawler(id: string, values: Record<string, unknown>) {
  await db.update(crawlers).set({ ...values, updatedAt: new Date() }).where(eq(crawlers.id, id))
}

async function log(campaignId: string, message: string) {
  await db.insert(gmLog).values({ campaignId, message })
}

function findGearSlot(gear: Partial<Record<GearSlot, GearItem | null>>, itemId: string): GearSlot | null {
  for (const [slot, item] of Object.entries(gear)) {
    if (item?.id === itemId) return slot as GearSlot
  }
  return null
}

/** Keep equipped/hotlisted items recoverable by ensuring they also live in inventory. */
function withItemInInventory(inventory: GearItem[], item: GearItem | null | undefined): GearItem[] {
  if (!item) return inventory
  if (inventory.some((entry) => entry.id === item.id)) return inventory
  return [...inventory, item]
}

function withoutItemReferences(crawler: Crawler, itemId: string) {
  const hotlist = crawler.hotlist.map((entry) => (entry?.id === itemId ? null : entry))
  const gear = Object.fromEntries(
    Object.entries(crawler.gear).map(([slot, item]) => [slot, item?.id === itemId ? null : item]),
  ) as Crawler['gear']
  return { hotlist, gear }
}

/**
 * Apply equipped-gear stat bonuses and the values that follow from Enhanced
 * Stats. Max Mana and Health Bar values are shifted only when the relevant
 * Enhanced score actually changes, so GM overrides in the editor are kept
 * when gear does not touch that stat.
 */
function gearDerivedUpdate(crawler: Crawler, gear: Crawler['gear']) {
  const derived = deriveEquippedStats(crawler.stats, gear)
  const intDelta = derived.enhancedStats.INT - crawler.enhancedStats.INT
  const conChanged = derived.enhancedStats.CON !== crawler.enhancedStats.CON
  const maxMana = intDelta === 0
    ? crawler.maxMana ?? 0
    : Math.max(0, (crawler.maxMana ?? 0) + intDelta)
  const currentMana = Math.max(0, Math.min(crawler.currentMana ?? 0, maxMana))
  const baseDr = Math.max(0, Number(crawler.baseDr ?? crawler.dr ?? 0) || 0)

  return {
    enhancedStats: derived.enhancedStats,
    statMods: derived.statMods,
    baseDr,
    dr: totalDr(baseDr, gear),
    ...(conChanged ? { health: healthAtConMod(crawler.health, derived.conMod) } : {}),
    ...(intDelta !== 0 ? { maxMana, currentMana } : {}),
  }
}

export async function applyMessage(msg: WSMessage, campaignId: string = SANDBOX_CAMPAIGN_ID): Promise<void> {
  const [camp] = await db.select({ id: campaigns.id }).from(campaigns).where(eq(campaigns.id, campaignId)).limit(1)
  if (!camp) return
  await ensureFloorState(campaignId)

  switch (msg.type) {
    case 'hb_damage': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const health = ensureHealth(crawler)
      const dr = msg.bypassDR ? 0 : msg.dr ?? crawler.dr ?? 0
      const result = applyDamage(health, msg.damage, dr)
      const dying = isDying(result.slots)
      await updateCrawler(crawler.id, {
        health: result.slots,
        isAlive: !dying || crawler.isAlive,
        dyingRoundsRemaining: dying ? conMod(crawler) : null,
      })
      await log(
        campaignId,
        `[HB] ${crawler.crawlerName} took ${msg.damage} damage (DR ${dr}) — ${result.slotsLost} slot${result.slotsLost === 1 ? '' : 's'} lost.`,
      )
      break
    }
    case 'hb_heal': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const health = ensureHealth(crawler)
      const healed = msg.percent != null ? healPercent(health, msg.percent) : healSlots(health, msg.slots ?? 1)
      await updateCrawler(crawler.id, {
        health: healed.slots,
        isAlive: true,
        dyingRoundsRemaining: null,
      })
      await log(campaignId, `[HB] ${crawler.crawlerName} healed ${healed.healed} slot${healed.healed === 1 ? '' : 's'}.`)
      break
    }
    case 'health_set': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      await updateCrawler(crawler.id, {
        health: msg.health,
        dyingRoundsRemaining: msg.dyingRoundsRemaining ?? null,
      })
      break
    }
    case 'death': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      await updateCrawler(crawler.id, { isAlive: false, dyingRoundsRemaining: 0 })
      await log(campaignId, `[DEATH] ${crawler.crawlerName} has died.`)
      break
    }
    case 'revive': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const health = ensureHealth(crawler).map((slot) => ({ ...slot, marked: false }))
      await updateCrawler(crawler.id, { health, isAlive: true, dyingRoundsRemaining: null })
      await log(campaignId, `[REVIVE] ${crawler.crawlerName} returns to the crawl.`)
      break
    }
    case 'condition_add': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const conditions = [...crawler.conditions.filter((c) => c.id !== msg.condition.id), msg.condition]
      await updateCrawler(crawler.id, { conditions })
      await log(campaignId, `[CONDITION] ${crawler.crawlerName}: ${msg.condition.name}.`)
      break
    }
    case 'condition_remove': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const conditions = crawler.conditions.filter((c) => c.id !== msg.conditionId)
      await updateCrawler(crawler.id, { conditions })
      break
    }
    case 'mana_update': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const mana = Math.max(0, Math.min(crawler.maxMana ?? 0, msg.mana))
      await updateCrawler(crawler.id, { currentMana: mana })
      break
    }
    case 'level_up': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const levels = Math.max(1, msg.levels ?? 1)
      const statPoints = (crawler.statPoints ?? 0) + levels * 3
      await updateCrawler(crawler.id, { level: crawler.level + levels, statPoints })
      await log(campaignId, `[LEVEL] ${crawler.crawlerName} reached Level ${crawler.level + levels} (+${levels * 3} Stat Points).`)
      break
    }
    case 'spend_stat_point': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      if ((crawler.statPoints ?? 0) <= 0) break
      if (!STAT_KEYS.includes(msg.stat)) break

      const stats = { ...crawler.stats, [msg.stat]: crawler.stats[msg.stat] + 1 }
      const enhancedStats = { ...crawler.enhancedStats, [msg.stat]: crawler.enhancedStats[msg.stat] + 1 }
      let health = crawler.health

      // A Constitution increase changes the value of every Health Bar slot.
      // Keep the same number of remaining slots, then rebuild from the new Con Mod.
      if (msg.stat === 'CON') {
        const remaining = health.filter((slot) => !slot.marked).length
        health = createHealthBar(statMod(enhancedStats.CON)).map((slot, index) => ({
          ...slot,
          marked: index >= remaining,
        }))
      }

      await updateCrawler(crawler.id, {
        stats,
        enhancedStats,
        statMods: statMods(enhancedStats),
        health,
        statPoints: crawler.statPoints - 1,
      })
      await log(campaignId, `[LEVEL] ${crawler.crawlerName} spent a Stat Point on ${msg.stat}.`)
      break
    }
    case 'skill_mark': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const skills = crawler.skills.map((skill) =>
        skill.id === msg.skillId ? { ...skill, marked: !skill.marked } : skill,
      )
      await updateCrawler(crawler.id, { skills })
      break
    }
    case 'skill_advance': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      let gained = false
      let newRank = 0
      const skills = crawler.skills.map((skill) => {
        if (skill.id !== msg.skillId) return skill
        const result = skillAdvancementCheck(msg.roll, skill.rank, skill.maxRank ?? 15)
        gained = result.gained
        newRank = result.newRank
        return { ...skill, rank: result.newRank, marked: false }
      })
      await updateCrawler(crawler.id, { skills })
      const skill = crawler.skills.find((s) => s.id === msg.skillId)
      await log(
        campaignId,
        `[SKILL] ${crawler.crawlerName} — ${skill?.name ?? 'Skill'} advancement roll ${msg.roll}: ${gained ? `Rank ${newRank}` : 'no gain'}.`,
      )
      break
    }
    case 'rest': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const health = ensureHealth(crawler)
      const maxMana = crawler.maxMana ?? 0
      const result =
        msg.kind === 'short'
          ? shortRest(health, crawler.currentMana, maxMana)
          : msg.kind === 'long'
            ? longRest(health, maxMana)
            : msg.kind === 'fullDay'
              ? fullDayRest(health, maxMana)
              : { ...restHour(health, crawler.currentMana, maxMana), removesFatigued: false, recoversLongTermInjuries: false }
      await updateCrawler(crawler.id, {
        health: result.health,
        currentMana: result.mana,
        conditions: result.removesFatigued
          ? crawler.conditions.filter((c) => c.name.toLowerCase() !== 'fatigued')
          : crawler.conditions,
        isAlive: true,
        dyingRoundsRemaining: null,
      })
      await log(campaignId, `[REST] ${crawler.crawlerName}: ${msg.kind} rest.`)
      break
    }
    case 'two_hours_pass': {
      const [floor] = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
      const day = Number(floor?.dungeonDay ?? 1)
      const hour = Number(floor?.dungeonHour ?? 0) + 2
      const nextDay = day + Math.floor(hour / 24)
      const nextHour = hour % 24
      await db
        .update(floorState)
        .set({ dungeonDay: nextDay, dungeonHour: nextHour, updatedAt: new Date() })
        .where(eq(floorState.campaignId, campaignId))

      const rows = await db.select().from(crawlers).where(eq(crawlers.campaignId, campaignId))
      const results: string[] = []

      for (const row of rows) {
        const crawler = normalizeCrawler(row)
        if (crawler.isActive === false) continue

        const { level, statPointsGained } = twoHourLevelUp(crawler.level)
        const statPoints = (crawler.statPoints ?? 0) + statPointsGained

        const skills = crawler.skills.map((skill) => {
          if (!skill.marked) return skill
          if (skillAdvancementCadence(skill.rank) !== 'every2Hours') return skill
          const roll = 1 + Math.floor(Math.random() * 20)
          const result = skillAdvancementCheck(roll, skill.rank, skill.maxRank ?? 15)
          results.push(
            `${crawler.crawlerName} — ${skill.name}: ${result.gained ? `Rank ${skill.rank}→${result.newRank}` : 'no gain'} (d20 ${roll})`,
          )
          return { ...skill, rank: result.newRank, marked: false }
        })

        await updateCrawler(crawler.id, { level, statPoints, skills })
      }

      const shown = results.slice(0, 8).join('; ')
      const extra = results.length > 8 ? `; +${results.length - 8} more` : ''
      await log(
        campaignId,
        `[ADVANCE] Two hours pass — Day ${nextDay}, ${String(nextHour).padStart(2, '0')}:00. Every active crawler gains 1 Level and ${3} Stat Points.${results.length ? ` ${shown}${extra}` : ' No Rank 1–4 skills were marked.'}`,
      )
      break
    }
    case 'end_of_floor': {
      const rows = await db.select().from(crawlers).where(eq(crawlers.campaignId, campaignId))
      const results: string[] = []

      for (const row of rows) {
        const crawler = normalizeCrawler(row)
        if (crawler.isActive === false) continue

        const skills = crawler.skills.map((skill) => {
          if (!skill.marked) return skill
          if (skillAdvancementCadence(skill.rank) !== 'endOfFloor') return skill
          const roll = 1 + Math.floor(Math.random() * 20)
          const result = skillAdvancementCheck(roll, skill.rank, skill.maxRank ?? 15)
          results.push(
            `${crawler.crawlerName} — ${skill.name}: ${result.gained ? `Rank ${skill.rank}→${result.newRank}` : 'no gain'} (d20 ${roll})`,
          )
          return { ...skill, rank: result.newRank, marked: false }
        })

        await updateCrawler(crawler.id, { skills })
      }

      const shown = results.slice(0, 10).join('; ')
      const extra = results.length > 10 ? `; +${results.length - 10} more` : ''
      await log(
        campaignId,
        `[ADVANCE] End of floor checks.${results.length ? ` ${shown}${extra}` : ' No Rank 5+ skills were marked.'}`,
      )
      break
    }
    case 'party_rest': {
      const rows = await db.select().from(crawlers).where(eq(crawlers.campaignId, campaignId))

      for (const row of rows) {
        const crawler = normalizeCrawler(row)
        if (crawler.isActive === false) continue

        const health = ensureHealth(crawler)
        const maxMana = crawler.maxMana ?? 0
        const result =
          msg.kind === 'short'
            ? shortRest(health, crawler.currentMana, maxMana)
            : msg.kind === 'long'
              ? longRest(health, maxMana)
              : fullDayRest(health, maxMana)

        const conditions = msg.kind === 'fullDay'
          ? crawler.conditions.filter((condition) => condition.kind !== 'injury' && condition.name.toLowerCase() !== 'fatigued')
          : result.removesFatigued
            ? crawler.conditions.filter((condition) => condition.name.toLowerCase() !== 'fatigued')
            : crawler.conditions

        await updateCrawler(crawler.id, {
          health: result.health,
          currentMana: result.mana,
          conditions,
          isAlive: true,
          dyingRoundsRemaining: null,
        })
      }

      await log(campaignId, `[REST] Party ${msg.kind} rest — Health Bars and Mana restored.`)
      break
    }
    case 'popularity_update': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      await updateCrawler(crawler.id, { popularity: Math.max(0, crawler.popularity + msg.delta) })
      break
    }
    case 'equip_item': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const item = crawler.inventory.find((entry) => entry.id === msg.itemId)
      if (!item) break
      // Moving the previously equipped item back into inventory prevents it
      // disappearing when the slot is overwritten.
      const previous = crawler.gear[msg.slot] ?? null
      const inventory = withItemInInventory(crawler.inventory, previous)
      const gear = { ...crawler.gear, [msg.slot]: item }
      await updateCrawler(crawler.id, { gear, inventory, ...gearDerivedUpdate(crawler, gear) })
      break
    }
    case 'unequip_item': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const slot = findGearSlot(crawler.gear, msg.itemId)
      if (!slot) break
      const item = crawler.gear[slot] ?? null
      const inventory = withItemInInventory(crawler.inventory, item)
      const gear = { ...crawler.gear, [slot]: null }
      await updateCrawler(crawler.id, { gear, inventory, ...gearDerivedUpdate(crawler, gear) })
      break
    }
    case 'use_item': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const item = crawler.inventory.find((entry) => entry.id === msg.itemId)
      if (!item) break
      const manaCost = item.manaCost ?? 0
      if (manaCost > 0 && (crawler.currentMana ?? 0) < manaCost) break
      const health = ensureHealth(crawler)
      const healed = item.healSlots ? healSlots(health, item.healSlots) : { slots: health, healed: 0 }
      const currentMana = Math.max(
        0,
        Math.min(
          crawler.maxMana ?? 0,
          (crawler.currentMana ?? 0) - manaCost + (item.restoreMana ?? 0),
        ),
      )
      const charges = item.charges ?? null
      const quantity = item.quantity ?? 1
      let inventory = crawler.inventory
      if (item.consumable) {
        if (charges != null && charges > 1) {
          inventory = inventory.map((entry) => (entry.id === item.id ? { ...entry, charges: charges - 1 } : entry))
        } else if (quantity > 1) {
          inventory = inventory.map((entry) => (entry.id === item.id ? { ...entry, quantity: quantity - 1 } : entry))
        } else {
          inventory = inventory.filter((entry) => entry.id !== item.id)
        }
      }
      const stillOwned = inventory.some((entry) => entry.id === item.id)
      const removedRefs = stillOwned ? null : withoutItemReferences(crawler, item.id)
      await updateCrawler(crawler.id, {
        health: healed.slots,
        currentMana,
        inventory,
        ...(removedRefs ?? {}),
        ...(removedRefs ? gearDerivedUpdate(crawler, removedRefs.gear) : {}),
        isAlive: true,
        dyingRoundsRemaining: null,
      })
      await log(
        campaignId,
        `[ITEM] ${crawler.crawlerName} used ${item.name}${healed.healed ? ` — ${healed.healed} slot${healed.healed === 1 ? '' : 's'} healed` : ''}.`,
      )
      break
    }
    case 'hotlist_set': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const index = Math.max(0, Math.min(5, msg.index))
      const item = crawler.inventory.find((entry) => entry.id === msg.itemId) ?? null
      const previous = crawler.hotlist[index] ?? null
      const inventory = withItemInInventory(crawler.inventory, previous)
      const hotlist = [...crawler.hotlist]
      while (hotlist.length < 6) hotlist.push(null)
      hotlist[index] = item
      await updateCrawler(crawler.id, { hotlist, inventory })
      break
    }
    case 'notes_update': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      await updateCrawler(crawler.id, {
        notes: msg.notes,
        ...(msg.playerNotes != null ? { playerNotes: msg.playerNotes } : {}),
      })
      break
    }
    case 'player_notes_update': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      await updateCrawler(crawler.id, { playerNotes: msg.playerNotes })
      break
    }
    case 'loot_assign': {
      const box = msg.lootBox
      await db
        .insert(lootBoxes)
        .values({
          id: box.id || crypto.randomUUID(),
          campaignId,
          tier: box.tier,
          boxType: box.boxType,
          contents: box.contents as any,
          state: box.state ?? 'pending',
          assignedTo: box.assignedTo,
        })
        .onConflictDoNothing()
      await log(campaignId, `[LOOT] ${box.tier} ${box.boxType} box assigned.`)
      break
    }
    case 'loot_authorise': {
      await db
        .update(lootBoxes)
        .set({ state: 'authorised' })
        .where(and(eq(lootBoxes.id, msg.lootBoxId), eq(lootBoxes.campaignId, campaignId)))
      break
    }
    case 'loot_opened': {
      const [box] = await db
        .select()
        .from(lootBoxes)
        .where(and(eq(lootBoxes.id, msg.lootBoxId), eq(lootBoxes.campaignId, campaignId)))
        .limit(1)
      if (!box) break
      if (box.state !== 'authorised') {
        await log(campaignId, `[LOOT] Open refused — box is ${box.state}.`)
        break
      }
      if (box.assignedTo !== msg.charId) {
        await log(campaignId, '[LOOT] Open refused — box is assigned to another crawler.')
        break
      }

      const [floor] = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
      if (!floor?.safeRoom) {
        await log(campaignId, '[LOOT] Open refused — not in a Safe Room.')
        break
      }

      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const contents = Array.isArray(box.contents) ? (box.contents as GearItem[]) : []
      await updateCrawler(crawler.id, { inventory: [...crawler.inventory, ...contents] })
      await db.update(lootBoxes).set({ state: 'opened', openedAt: new Date() }).where(eq(lootBoxes.id, box.id))
      await log(
        campaignId,
        `[LOOT] ${crawler.crawlerName} opened a ${box.tier} ${box.boxType} box — ${contents.map((item) => item.name).join(', ') || 'empty'}.`,
      )
      break
    }
    case 'grant_item': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const item = msg.item
      if (!item?.id) break
      const inventory = withItemInInventory(crawler.inventory, item)
      await updateCrawler(crawler.id, { inventory })
      await log(campaignId, `[LOOT] GM granted ${item.name} to ${crawler.crawlerName}.`)
      break
    }
    case 'mob_add': {
      const [floor] = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
      const activeMobs = Array.isArray(floor?.activeMobs) ? (floor.activeMobs as any[]) : []
      await db
        .update(floorState)
        .set({ activeMobs: [...activeMobs, msg.mob], updatedAt: new Date() })
        .where(eq(floorState.campaignId, campaignId))
      break
    }
    case 'mobs_add': {
      const [floor] = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
      const activeMobs = Array.isArray(floor?.activeMobs) ? (floor.activeMobs as any[]) : []
      await db
        .update(floorState)
        .set({ activeMobs: [...activeMobs, ...msg.mobs], updatedAt: new Date() })
        .where(eq(floorState.campaignId, campaignId))
      break
    }
    case 'mob_remove': {
      const [floor] = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
      const activeMobs = Array.isArray(floor?.activeMobs) ? (floor.activeMobs as any[]) : []
      await db
        .update(floorState)
        .set({ activeMobs: activeMobs.filter((mob) => mob.id !== msg.mobId), updatedAt: new Date() })
        .where(eq(floorState.campaignId, campaignId))
      break
    }
    case 'mob_damage': {
      const [floor] = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
      const activeMobs = Array.isArray(floor?.activeMobs) ? (floor.activeMobs as any[]) : []
      const next = activeMobs.map((mob) => {
        if (mob.id !== msg.mobId) return mob
        const slotValue = Math.max(1, Number(mob.healthSlotValue ?? 1))
        const total = Math.max(1, Number(mob.healthSlots ?? 10))
        const effective = Math.max(0, msg.damage - Math.max(0, msg.dr ?? mob.dr ?? 0))
        const lost = Math.floor(effective / slotValue)
        return { ...mob, markedSlots: Math.min(total, Number(mob.markedSlots ?? 0) + lost) }
      })
      await db.update(floorState).set({ activeMobs: next, updatedAt: new Date() }).where(eq(floorState.campaignId, campaignId))
      break
    }
    case 'mob_heal': {
      const [floor] = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
      const activeMobs = Array.isArray(floor?.activeMobs) ? (floor.activeMobs as any[]) : []
      const next = activeMobs.map((mob) =>
        mob.id === msg.mobId
          ? { ...mob, markedSlots: Math.max(0, Number(mob.markedSlots ?? 0) - Math.max(0, msg.slots)) }
          : mob,
      )
      await db.update(floorState).set({ activeMobs: next, updatedAt: new Date() }).where(eq(floorState.campaignId, campaignId))
      break
    }
    case 'combat_update': {
      const [floor] = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
      const encounter = { ...((floor?.encounter as Record<string, unknown>) ?? {}), combat: msg.combat }
      await db.update(floorState).set({ encounter, updatedAt: new Date() }).where(eq(floorState.campaignId, campaignId))
      break
    }
    case 'combat_end_round': {
      const [floor] = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
      const encounter = { ...((floor?.encounter as Record<string, unknown>) ?? {}) }
      const combat = encounter.combat as CombatState | undefined
      if (combat?.active) {
        encounter.combat = {
          ...combat,
          round: combat.round + 1,
          turnIndex: 0,
          combatants: combat.combatants.map((combatant) => ({ ...combatant, actionsUsed: 0 })),
        }
      }
      await db.update(floorState).set({ encounter, updatedAt: new Date() }).where(eq(floorState.campaignId, campaignId))

      // Apply end-of-round condition damage, then tick durations.
      const rows = await db.select().from(crawlers).where(eq(crawlers.campaignId, campaignId))
      const floorNumber = Number(floor?.floorNumber ?? 3)
      for (const row of rows) {
        const crawler = normalizeCrawler(row)
        const ticking = crawler.conditions.filter((condition) => conditionTickDamage(condition))
        const hasTimed = crawler.conditions.some((condition) => condition.rounds != null)
        if (!hasTimed && ticking.length === 0) continue

        let health = ensureHealth(crawler)
        let isAlive = crawler.isAlive
        let dyingRoundsRemaining = crawler.dyingRoundsRemaining

        for (const condition of ticking) {
          const tick = conditionTickDamage(condition)!
          const roll = rollDice(tick.dice, tick.addFloor ? floorNumber : 0)
          const dr = tick.bypassDR ? 0 : crawler.dr ?? 0
          const result = applyDamage(health, roll.total, dr)
          health = result.slots
          const dying = isDying(health)
          isAlive = !dying || isAlive
          dyingRoundsRemaining = dying ? conMod(crawler) : null
          const typeLabel = tick.type ? ` ${tick.type}` : ''
          await log(
            campaignId,
            `[CONDITION] ${crawler.crawlerName} - ${condition.name}: ${roll.total}${typeLabel} damage` +
              (dr > 0 ? ` (DR ${dr})` : '') +
              ` - ${result.slotsLost} slot${result.slotsLost === 1 ? '' : 's'} lost.`,
          )
        }

        const nextConditions = crawler.conditions
          .map((condition) =>
            condition.rounds != null ? { ...condition, rounds: condition.rounds - 1 } : condition,
          )
          .filter((condition) => condition.rounds == null || condition.rounds > 0)
        const expired = crawler.conditions.filter(
          (condition) => condition.rounds != null && condition.rounds - 1 <= 0,
        )

        await updateCrawler(crawler.id, {
          conditions: nextConditions,
          ...(ticking.length > 0 ? { health, isAlive, dyingRoundsRemaining } : {}),
        })

        for (const condition of expired) {
          await log(campaignId, `[CONDITION] ${crawler.crawlerName} - ${condition.name} expired.`)
        }
      }
      break
    }
    case 'clock_update': {
      await db
        .update(floorState)
        .set({
          ...(msg.dungeonDay != null ? { dungeonDay: msg.dungeonDay } : {}),
          ...(msg.dungeonHour != null ? { dungeonHour: msg.dungeonHour } : {}),
          ...(msg.floorDurationHours != null ? { floorDurationHours: msg.floorDurationHours } : {}),
          ...(msg.safeRoom != null ? { safeRoom: msg.safeRoom } : {}),
          ...(msg.roomTarget != null ? { roomTarget: msg.roomTarget } : {}),
          ...(msg.roomDescription != null ? { roomDescription: msg.roomDescription } : {}),
          ...(msg.neighbourhoodName != null ? { neighbourhoodName: msg.neighbourhoodName } : {}),
          ...(msg.floorNumber != null ? { floorNumber: msg.floorNumber } : {}),
          ...(msg.roomNumber != null ? { roomNumber: msg.roomNumber } : {}),
          ...(msg.encounter != null ? { encounter: msg.encounter } : {}),
          updatedAt: new Date(),
        })
        .where(eq(floorState.campaignId, campaignId))
      break
    }
    case 'session_start':
      await db.update(floorState).set({ sessionActive: true, updatedAt: new Date() }).where(eq(floorState.campaignId, campaignId))
      break
    case 'session_stop':
      await db.update(floorState).set({ sessionActive: false, updatedAt: new Date() }).where(eq(floorState.campaignId, campaignId))
      break
    case 'session_reset': {
      const rows = await db.select().from(crawlers).where(eq(crawlers.campaignId, campaignId))
      for (const row of rows) {
        const crawler = normalizeCrawler(row)
        await updateCrawler(crawler.id, {
          health: ensureHealth(crawler).map((slot) => ({ ...slot, marked: false })),
          currentMana: crawler.maxMana ?? 0,
          conditions: [],
          isAlive: true,
          dyingRoundsRemaining: null,
        })
      }
      await db
        .update(floorState)
        .set({
          sessionActive: false,
          activeMobs: [],
          collapseTimerActive: false,
          collapseTimerSeconds: null,
          collapseTimerStartedAt: null,
          roomNumber: 1,
          rolls: [],
          updatedAt: new Date(),
        })
        .where(eq(floorState.campaignId, campaignId))
      await db.delete(lootBoxes).where(eq(lootBoxes.campaignId, campaignId))
      await log(campaignId, '[SYSTEM] Session reset — Health Bars and Mana restored, conditions cleared.')
      break
    }
    case 'session_snapshot_save': {
      const state = await getFullState(campaignId)
      await db.insert(sessionSnapshots).values({ campaignId, name: msg.name, snapshotData: state as any })
      await log(campaignId, `[SNAPSHOT] Saved "${msg.name}".`)
      break
    }
    case 'session_snapshot_load': {
      const [snapshot] = await db
        .select()
        .from(sessionSnapshots)
        .where(and(eq(sessionSnapshots.id, msg.snapshotId), eq(sessionSnapshots.campaignId, campaignId)))
        .limit(1)
      if (!snapshot) break
      const state = snapshot.snapshotData as AppState

      // Restore the full crawler sheet, not just the Health Bar.
      for (const crawler of state.crawlers ?? []) {
        const fields = { ...(crawler as any) }
        delete fields.id
        delete fields.campaignId
        delete fields.createdAt
        delete fields.updatedAt
        const [existing] = await db
          .select({ id: crawlers.id })
          .from(crawlers)
          .where(and(eq(crawlers.id, crawler.id), eq(crawlers.campaignId, campaignId)))
          .limit(1)
        if (!existing) continue
        await updateCrawler(crawler.id, fields)
      }

      const floorFields = normalizeFloor(state.floor)
      await db
        .update(floorState)
        .set({
          ...floorFields,
          collapseTimerStartedAt: floorFields.collapseTimerStartedAt
            ? new Date(floorFields.collapseTimerStartedAt)
            : null,
          rolls: state.rolls ?? [],
          updatedAt: new Date(),
        } as any)
        .where(eq(floorState.campaignId, campaignId))

      await log(campaignId, `[SNAPSHOT] Restored "${snapshot.name}" — crawlers and floor state.`)
      break
    }
    case 'check_roll': {
      const [floor] = await db.select().from(floorState).where(eq(floorState.campaignId, campaignId)).limit(1)
      const rolls = Array.isArray(floor?.rolls) ? (floor.rolls as RollLogEntry[]) : []
      const next = [...rolls, msg.result].slice(-50)
      await db.update(floorState).set({ rolls: next, updatedAt: new Date() }).where(eq(floorState.campaignId, campaignId))
      await log(
        campaignId,
        `[ROLL] ${msg.result.actor} — ${msg.result.label}: ${msg.result.total} vs ${msg.result.difficulty} (${msg.result.degree}).`,
      )
      break
    }
    case 'achievement_unlock': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      await updateCrawler(crawler.id, { achievements: [...crawler.achievements, msg.achievement] })
      break
    }
    case 'sponsor_set': {
      const crawler = await getCrawler(campaignId, msg.charId)
      if (!crawler) break
      const sponsors = [...crawler.sponsors.filter((s) => s.id !== msg.sponsor.id), msg.sponsor]
      await updateCrawler(crawler.id, { sponsors })
      break
    }
    case 'announcement': {
      await log(campaignId, `[${msg.label}] ${msg.text}`)
      break
    }
    default:
      break
  }
}
