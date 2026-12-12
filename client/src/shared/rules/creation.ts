import type { Skill, Stats } from '../types.js'
import { STAT_KEYS } from './stats.js'

export interface ParsedBenefits {
  stats: Partial<Stats>
  skills: Record<string, number>
  dr: number
  size?: number
  sizeName?: string
  maxRankSkills: string[]
  manual: string[]
}

const STAT_NAMES: Record<string, keyof Stats> = {
  strength: 'STR',
  dexterity: 'DEX',
  constitution: 'CON',
  intelligence: 'INT',
  charisma: 'CHA',
}

/**
 * Parse the bullet benefits from a race or class entry. Structured bonuses
 * (stats, named skills, DR, size) are applied automatically; anything that
 * requires a choice is returned in `manual` for the GM to adjudicate.
 */
export function parseBenefitBonuses(benefits: string[]): ParsedBenefits {
  const result: ParsedBenefits = {
    stats: {},
    skills: {},
    dr: 0,
    maxRankSkills: [],
    manual: [],
  }

  for (const raw of benefits) {
    const benefit = raw.trim()

    const size = benefit.match(/Size:\s*(?:Typically\s*)?([A-Za-z]+)\s*\((\d)\)/i)
    if (size) {
      result.size = Number(size[2])
      result.sizeName = size[1]
    }

    const dr = benefit.match(/([+-]\d+)\s*DR/i)
    if (dr) result.dr += Number(dr[1])

    // Stats: "+6 Strength", "+3 Dexterity and Charisma", "-2 Charisma".
    const statLine = benefit.match(/^([+-]\d+)\s+(.+)$/)
    if (statLine) {
      const amount = Number(statLine[1])
      const names = statLine[2]
        .replace(/\s+/g, ' ')
        .split(/\s*,\s*|\s+and\s+/i)
        .map((name) => name.replace(/^and\s+/i, '').replace(/[^A-Za-z ]/g, '').trim())
        .filter(Boolean)
      const statNames = names.filter((name) => STAT_NAMES[name.toLowerCase()])
      if (statNames.length > 0) {
        for (const name of statNames) {
          const key = STAT_NAMES[name.toLowerCase()]
          result.stats[key] = (result.stats[key] ?? 0) + amount
        }
      }
    }

    // Named skills: "+2 Bow, Endurance, and Pugilism Skills".
    const skillMatch = benefit.match(/^([+-]\d+)\s+(.+?)\s+Skills?$/i)
    if (skillMatch) {
      const amount = Number(skillMatch[1])
      const names = skillMatch[2]
        .replace(/\s+and\s+/gi, ',')
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean)

      for (const name of names) {
        if (/choice|choose|crafting|weapon|spell|any/i.test(name)) {
          result.manual.push(benefit)
        } else {
          result.skills[name] = (result.skills[name] ?? 0) + amount
        }
      }
    }

    // "Arcane Skill can be raised to Rank 20"
    const maxRank = benefit.match(/^(.+?)\s+Skill can be raised to Rank (\d+)/i)
    if (maxRank) {
      result.maxRankSkills.push(maxRank[1].trim())
    }

    // Choice-based bonuses are surfaced for manual application.
    if (/choice|choose|of your choice/i.test(benefit) && !skillMatch) {
      result.manual.push(benefit)
    }
  }

  return result
}

export function applyStatBonuses(stats: Stats, bonuses: Partial<Stats>): Stats {
  const next = { ...stats }
  for (const key of STAT_KEYS) {
    next[key] = Math.max(1, next[key] + (bonuses[key] ?? 0))
  }
  return next
}

export function applySkillBonuses(
  skills: Skill[],
  bonuses: Record<string, number>,
  maxRank = 10
): Skill[] {
  const byName = new Map(skills.map((skill) => [skill.name.toLowerCase(), skill]))
  for (const [name, amount] of Object.entries(bonuses)) {
    const existing = byName.get(name.toLowerCase())
    if (existing) {
      existing.rank = Math.min(maxRank, existing.rank + amount)
    } else {
      skills.push({
        id: crypto.randomUUID(),
        name,
        rank: Math.min(maxRank, amount),
        stat: null,
        category: 'utility',
        checkType: 'unopposed',
        maxRank,
      })
    }
  }
  return skills
}

/** Level 10 creation: +2d4 to the primary attack, +1d4 to the other nine. */
export function rollLevel10SkillBoosts(primaryIndex: number, skills: Skill[]): Skill[] {
  return skills.map((skill, index) => {
    const die = index === primaryIndex ? 4 : 4
    const count = index === primaryIndex ? 2 : 1
    let bonus = 0
    for (let i = 0; i < count; i++) bonus += 1 + Math.floor(Math.random() * die)
    return { ...skill, rank: Math.min(10, skill.rank + bonus) }
  })
}

/** Tutorial experience: one skill gains 1d4 Ranks, the other 1d2. */
export function rollExperienceRanks(): [number, number] {
  const first = 1 + Math.floor(Math.random() * 4)
  const second = 1 + Math.floor(Math.random() * 2)
  return [first, second]
}

export function d4(): number {
  return 1 + Math.floor(Math.random() * 4)
}

export function d2(): number {
  return 1 + Math.floor(Math.random() * 2)
}

export function d6(): number {
  return 1 + Math.floor(Math.random() * 6)
}

export function d12(): number {
  return 1 + Math.floor(Math.random() * 12)
}
