import raw from './overcity.generated.json'

export interface SpawnedMob {
  id: string
  name: string
  hp: number
  maxHp: number
  effortType: 'weapon'
  notes: string
  kind: 'Mob' | 'Elite' | 'Boss' | 'NPC'
  type: string
  size: number
  sizeName: string
  level: number
  healthSlots: number
  healthSlotValue: number
  markedSlots: number
  surprise: string
  evade: string
  move: string
  dr: number
  stats: { STR: number; DEX: number; CON: number; INT: number; CHA: number; WIS: number }
  statMods: Record<string, number>
  attacks: Array<{ name: string; toHit: string; damage: string; damageType: string; range: string; notes?: string }>
  tags: string[]
}

export interface OvercityAttack {
  name: string
  toHit: string
  damage: string
  range: string
  notes?: string
}

export interface OvercityStatBlock {
  name: string
  kind: string
  type: string
  size: number
  sizeName: string
  level: number
  healthSlots: number
  healthSlotValue: number
  dr: number
  stats: Record<string, number>
  statMods: Record<string, number>
  attacks: OvercityAttack[]
  notes: string
}

export interface OvercitySection {
  kind: 'neighborhood' | 'quest'
  name: string
  theme: string
  description: string
  statBlocks: OvercityStatBlock[]
}

export const OVERCITY_SECTIONS = raw as OvercitySection[]

const DAMAGE_TYPES = [
  'Acid',
  'Bludgeoning',
  'Electric',
  'Fire',
  'Force',
  'Holy',
  'Ice',
  'Necrotic',
  'Piercing',
  'Poison',
  'Psychic',
  'Slashing',
  'Sonic',
]

function splitDamage(damage: string): { dice: string; type: string } {
  if (/no damage/i.test(damage)) return { dice: 'No damage', type: '—' }
  const match = damage.match(new RegExp(`^(.+?)\\s+(${DAMAGE_TYPES.join('|')})$`, 'i'))
  if (match) return { dice: match[1].trim(), type: match[2] }
  return { dice: damage, type: 'None' }
}

export function statBlockToMob(block: OvercityStatBlock, floor = 3): SpawnedMob {
  const dexMod = block.statMods?.DEX ?? 2
  const intMod = block.statMods?.INT ?? 2
  const conMod = block.statMods?.CON ?? 2
  const dr = block.dr ?? Math.max(0, floor)
  const slots = Math.max(1, block.healthSlots || block.level || 1)
  const slotValue = Math.max(1, conMod)

  return {
    id: crypto.randomUUID(),
    name: block.name,
    hp: slots * slotValue,
    maxHp: slots * slotValue,
    effortType: 'weapon',
    notes: block.notes,
    kind: block.kind === 'Mob' ? 'Mob' : block.kind === 'Elite' ? 'Elite' : block.kind.includes('Boss') ? 'Boss' : block.kind === 'NPC' ? 'NPC' : 'Mob',
    type: block.type,
    size: block.size,
    sizeName: block.sizeName,
    level: block.level,
    healthSlots: slots,
    healthSlotValue: slotValue,
    markedSlots: 0,
    surprise: `${10 + intMod + floor}`,
    evade: `${10 + dexMod + floor}`,
    move: '20',
    dr,
    stats: {
      STR: block.stats?.STR ?? 4,
      DEX: block.stats?.DEX ?? 4,
      CON: block.stats?.CON ?? 4,
      INT: block.stats?.INT ?? 4,
      CHA: block.stats?.CHA ?? 4,
      WIS: 4,
    },
    statMods: block.statMods,
    attacks: (block.attacks ?? []).map((attack) => {
      const split = splitDamage(attack.damage)
      return {
        name: attack.name,
        toHit: attack.toHit,
        damage: split.dice,
        damageType: split.type,
        range: attack.range.replace(/\s*range$/i, ''),
        notes: attack.notes,
      }
    }),
    tags: [block.kind.toLowerCase(), block.type.toLowerCase()],
  }
}
