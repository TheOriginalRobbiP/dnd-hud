import type { AppState } from '../types'

function formatDate(value: number | string | Date): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString()
}

/**
 * Build a plain-text/markdown session recap from the live app state.
 * Safe to call on the GM client only; it includes the session log.
 */
export function buildRecap(state: AppState): string {
  const lines: string[] = []
  const campaignName = state.campaign?.name ?? 'The Crawl'
  const crawlers = state.crawlers.filter((crawler) => crawler.isActive !== false)
  const activeMobs = state.floor.activeMobs ?? []

  lines.push(`# ${campaignName} — Session Recap`)
  lines.push('')
  lines.push(`Generated: ${formatDate(Date.now())}`)
  lines.push(`Floor: ${state.floor.floorNumber} — ${state.floor.neighbourhoodName}`)
  if (state.floor.encounter?.sectionName) {
    lines.push(`Location: ${String(state.floor.encounter.sectionName)}`)
  }
  lines.push(
    `Clock: Day ${state.floor.dungeonDay}, Hour ${String(state.floor.dungeonHour).padStart(2, '0')} · ` +
      `Room Target ${state.floor.roomTarget} · Safe Room ${state.floor.safeRoom ? 'ON' : 'OFF'}`,
  )
  lines.push(`Session: ${state.floor.sessionActive ? 'ACTIVE' : 'STOPPED'}`)
  lines.push('')

  lines.push('## Party')
  if (crawlers.length === 0) {
    lines.push('_No crawlers registered._')
  } else {
    for (const crawler of crawlers) {
      const remaining = crawler.health.filter((slot) => !slot.marked).length
      lines.push(`### ${crawler.crawlerName}${crawler.playerName ? ` (${crawler.playerName})` : ''}`)
      lines.push(
        `- Level ${crawler.level} ${crawler.race} ${crawler.className} · ${crawler.isAlive ? 'Alive' : 'Dead'}`,
      )
      lines.push(`- Health Bar: ${remaining}/${crawler.health.length} · Mana: ${crawler.currentMana}/${crawler.maxMana} · Popularity: ${crawler.popularity}`)
      if (crawler.conditions.length > 0) {
        lines.push(`- Conditions: ${crawler.conditions.map((condition) => condition.name).join(', ')}`)
      }
      if (crawler.achievements.length > 0) {
        lines.push(
          `- Achievements: ${crawler.achievements.map((achievement) => `${achievement.name} (${achievement.tier})`).join(', ')}`,
        )
      }
      if (crawler.sponsors.length > 0) {
        lines.push(`- Sponsors: ${crawler.sponsors.map((sponsor) => sponsor.name).join(', ')}`)
      }
      lines.push('')
    }
  }

  if (activeMobs.length > 0) {
    lines.push('## Active Mobs')
    for (const mob of activeMobs) {
      const remaining = Math.max(0, mob.healthSlots - mob.markedSlots)
      lines.push(`- ${mob.name} (${mob.kind}, Level ${mob.level}) — ${remaining}/${mob.healthSlots} HB · DR ${mob.dr} · Evade ${mob.evade}`)
    }
    lines.push('')
  }

  if (state.rolls.length > 0) {
    lines.push('## Checks')
    for (const roll of [...state.rolls].reverse()) {
      lines.push(`- ${roll.actor} — ${roll.label}: ${roll.total} vs ${roll.difficulty} (${roll.degree})`)
    }
    lines.push('')
  }

  const pending = state.lootQueue?.filter((box) => box.state !== 'opened') ?? []
  if (pending.length > 0) {
    lines.push('## Loot')
    for (const box of pending) {
      const owner = crawlers.find((crawler) => crawler.id === box.assignedTo)?.crawlerName ?? 'Unassigned'
      lines.push(`- ${box.tier} ${box.boxType} box — ${owner} — ${box.state}`)
    }
    lines.push('')
  }

  lines.push('## Session Log')
  if (state.gmLog.length === 0) {
    lines.push('_No events logged._')
  } else {
    for (const entry of [...state.gmLog].reverse()) {
      lines.push(`- ${entry}`)
    }
  }
  lines.push('')

  return lines.join('\n')
}

export function recapFilename(state: AppState): string {
  const name = (state.campaign?.name ?? 'the-crawl')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  const date = new Date().toISOString().slice(0, 10)
  return `${name || 'the-crawl'}-recap-${date}.md`
}

export function downloadRecap(state: AppState): void {
  const text = buildRecap(state)
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = recapFilename(state)
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export async function copyRecap(state: AppState): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(buildRecap(state))
    return true
  } catch {
    return false
  }
}
