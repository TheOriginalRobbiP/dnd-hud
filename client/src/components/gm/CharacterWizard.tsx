import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { Stats, Skill } from '../../../../server/src/shared/types'
import {
  ADOLESCENCE_BACKGROUNDS,
  CAREER_BACKGROUNDS,
  CHILDHOOD_BACKGROUNDS,
  EXPERIENCE_TABLES,
  EXPERIENCE_TABLE_KEYS,
  HOBBY_BACKGROUNDS,
  LOOSE_ENDS,
  PAST_TRAUMAS,
  REGRETS,
  STARTING_LOOT,
  type BackgroundRow,
  type ExperienceRow,
} from '../../../../server/src/shared/data/creation'
import {
  ATTACK_SPELLS,
  HAND_TO_HAND_EFFECTS,
  HAND_TO_HAND_SKILLS,
  WEAPON_SKILLS,
  skillMeta,
} from '../../../../server/src/shared/data/skill-meta'
import { CLASSES, RACES } from '../../../../server/src/shared/data/catalogue'
import { statMod, statMods, startingPopularity, STANDARD_ARRAY } from '../../../../server/src/shared/rules/stats'
import { createHealthBar } from '../../../../server/src/shared/rules/health'
import {
  applyStatBonuses,
  d2,
  d4,
  parseBenefitBonuses,
  rollExperienceRanks,
} from '../../../../server/src/shared/rules/creation'

type Step = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7

interface ExperienceChoice {
  key: string
  row: ExperienceRow
  picks: [string, string]
  ranks: [number, number]
}

interface Draft {
  crawlerName: string
  playerName: string
  pronouns: string
  crawlerNumber: number
  childhood: BackgroundRow | null
  childhoodPicks: string[]
  adolescence: BackgroundRow | null
  adolescencePicks: string[]
  career: BackgroundRow | null
  careerPicks: string[]
  hobby: BackgroundRow | null
  hobbyPicks: string[]
  combatStyle: 'weapon' | 'spell' | 'unarmed'
  weaponSkill: string
  spell: string
  handToHand: string
  stats: Stats
  experiences: ExperienceChoice[]
  race: string
  className: string
  pastTrauma: string
  looseEnds: string
  regrets: string
  lootRoll: number
  aiFavor: number
  boosts: Record<string, number>
}

const STAT_KEYS = ['STR', 'DEX', 'CON', 'INT', 'CHA'] as const

const WEAPON_DATA: Record<string, { dice: string; type: string; range: string; stat: 'STR' | 'DEX' }> = {
  Club: { dice: '1d6', type: 'Bludgeoning', range: '5ft', stat: 'STR' },
  'Improvised Weapons': { dice: '1d6', type: 'Bludgeoning', range: '5ft', stat: 'STR' },
  Warhammer: { dice: '1d10', type: 'Bludgeoning', range: '5ft', stat: 'STR' },
  Axe: { dice: '1d8', type: 'Slashing', range: '5ft', stat: 'STR' },
  Dagger: { dice: '1d4', type: 'Piercing', range: '5ft', stat: 'DEX' },
  Longsword: { dice: '1d8', type: 'Slashing', range: '5ft', stat: 'STR' },
  Rapier: { dice: '1d6', type: 'Piercing', range: '5ft', stat: 'DEX' },
  Bow: { dice: '1d8', type: 'Piercing', range: '100ft', stat: 'DEX' },
  Crossbow: { dice: '1d10', type: 'Piercing', range: '100ft', stat: 'DEX' },
  Handgun: { dice: '1d8', type: 'Piercing', range: '50ft', stat: 'DEX' },
  Shotgun: { dice: '1d8', type: 'Piercing', range: '30ft', stat: 'DEX' },
  Javelin: { dice: '1d6', type: 'Piercing', range: '30ft', stat: 'STR' },
  Shuriken: { dice: '1d4', type: 'Piercing', range: '30ft', stat: 'DEX' },
  Slingshot: { dice: '1d4', type: 'Bludgeoning', range: '30ft', stat: 'DEX' },
  'Herding Weapons': { dice: '1d6', type: 'Bludgeoning', range: '10ft', stat: 'STR' },
  Lance: { dice: '1d8', type: 'Piercing', range: '10ft', stat: 'STR' },
  Polearm: { dice: '1d8', type: 'Slashing', range: '10ft', stat: 'STR' },
  Quarterstaff: { dice: '1d6', type: 'Bludgeoning', range: '10ft', stat: 'STR' },
}

const SPELL_DATA: Record<string, { dice: string; type: string; range: string; mana: number }> = {
  'Dirt Clod': { dice: '1d6', type: 'Bludgeoning', range: '30ft', mana: 1 },
  'Fire Fingers': { dice: '1d6', type: 'Fire', range: '15ft', mana: 1 },
  'Frost Scar': { dice: '1d6', type: 'Ice', range: '30ft', mana: 1 },
  'Mind Tickle': { dice: '1d6', type: 'Psychic', range: '30ft', mana: 2 },
  'Shock Treatment': { dice: '1d8', type: 'Electric', range: '30ft', mana: 2 },
  'Soul Collector': { dice: '1d8', type: 'Necrotic', range: '30ft', mana: 2 },
  'Vine Porn': { dice: '1d6', type: 'Piercing', range: '30ft', mana: 2 },
}

const ARMOR_DR: Record<string, number> = { bronze: 1, silver: 2, gold: 3, platinum: 4 }
const TIER_LABEL: Record<string, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
}

function rollStatDie(): number {
  let value = 1
  while (value === 1) value = 1 + Math.floor(Math.random() * 6)
  return value
}

function initialDraft(): Draft {
  return {
    crawlerName: '',
    playerName: '',
    pronouns: '',
    crawlerNumber: Math.floor(500_000 + Math.random() * 12_400_000),
    childhood: null,
    childhoodPicks: [],
    adolescence: null,
    adolescencePicks: [],
    career: null,
    careerPicks: [],
    hobby: null,
    hobbyPicks: [],
    combatStyle: 'weapon',
    weaponSkill: 'Longsword',
    spell: 'Fire Fingers',
    handToHand: 'Pugilism',
    stats: { STR: 4, DEX: 5, CON: 6, INT: 3, CHA: 2 },
    experiences: [],
    race: 'Human',
    className: '',
    pastTrauma: '',
    looseEnds: '',
    regrets: '',
    lootRoll: 1,
    aiFavor: 1 + d2(),
    boosts: {},
  }
}

function addSkill(map: Map<string, number>, name: string, rank: number) {
  if (!name || name.toLowerCase().includes('choice')) return
  map.set(name, Math.min(10, (map.get(name) ?? 0) + rank))
}

function baseSkillMap(draft: Draft): Map<string, number> {
  const map = new Map<string, number>()
  for (const [row, picks, rank] of [
    [draft.childhood, draft.childhoodPicks, 1],
    [draft.adolescence, draft.adolescencePicks, 1],
    [draft.career, draft.careerPicks, 3],
    [draft.hobby, draft.hobbyPicks, 2],
  ] as const) {
    if (!row) continue
    for (const name of picks) addSkill(map, name, rank)
  }

  if (draft.combatStyle === 'unarmed') {
    addSkill(map, draft.handToHand, 3)
  } else {
    addSkill(map, 'Unarmed Combat', 3)
    addSkill(map, draft.combatStyle === 'weapon' ? draft.weaponSkill : draft.spell, 3)
  }

  for (const experience of draft.experiences) {
    experience.picks.forEach((name, index) => addSkill(map, name, experience.ranks[index]))
  }

  const race = RACES.find((entry) => entry.name === draft.race)
  const characterClass = CLASSES.find((entry) => entry.name === draft.className)
  for (const entry of [race, characterClass]) {
    if (!entry) continue
    const parsed = parseBenefitBonuses(entry.benefits)
    for (const [name, amount] of Object.entries(parsed.skills)) addSkill(map, name, amount)
  }

  return map
}

function maxRankSkillNames(draft: Draft): Set<string> {
  const names = new Set<string>()
  const race = RACES.find((entry) => entry.name === draft.race)
  const characterClass = CLASSES.find((entry) => entry.name === draft.className)
  for (const entry of [race, characterClass]) {
    if (!entry) continue
    for (const name of parseBenefitBonuses(entry.benefits).maxRankSkills) names.add(name.toLowerCase())
  }
  return names
}

function buildSkills(draft: Draft): Skill[] {
  const map = baseSkillMap(draft)
  const maxRanks = maxRankSkillNames(draft)
  const primary = draft.combatStyle === 'unarmed' ? draft.handToHand : draft.combatStyle === 'weapon' ? draft.weaponSkill : draft.spell

  const skills: Skill[] = []
  for (const [name, rank] of map) {
    const meta = skillMeta(name)
    const boosted = draft.boosts[name] ?? 0
    skills.push({
      id: crypto.randomUUID(),
      name,
      rank: Math.min(10, rank + boosted),
      stat: meta.stat,
      category: meta.category,
      checkType: meta.category === 'attack' ? 'evade' : meta.category === 'spell' ? 'opposed' : meta.category === 'passive' ? 'passive' : 'unopposed',
      description: '',
      maxRank: maxRanks.has(name.toLowerCase()) ? 20 : 10,
    })
  }

  // Ensure the primary attack skill exists even if a background was skipped.
  if (!skills.some((skill) => skill.name === primary)) {
    const meta = skillMeta(primary)
    skills.push({
      id: crypto.randomUUID(),
      name: primary,
      rank: 3,
      stat: meta.stat,
      category: meta.category,
      checkType: 'evade',
      description: '',
      maxRank: maxRanks.has(primary.toLowerCase()) ? 20 : 10,
    })
  }

  return skills.sort((a, b) => a.name.localeCompare(b.name))
}

function rollBoosts(draft: Draft): Record<string, number> {
  const map = baseSkillMap(draft)
  const primary = draft.combatStyle === 'unarmed' ? draft.handToHand : draft.combatStyle === 'weapon' ? draft.weaponSkill : draft.spell
  const boosts: Record<string, number> = {}
  for (const name of map.keys()) {
    if (name === primary) {
      boosts[name] = d4() + d4()
    } else {
      boosts[name] = d4()
    }
  }
  return boosts
}

function buildAttack(draft: Draft, skills: Skill[]) {
  const primary = draft.combatStyle === 'unarmed' ? draft.handToHand : draft.combatStyle === 'weapon' ? draft.weaponSkill : draft.spell
  const rank = skills.find((skill) => skill.name === primary)?.rank ?? 3

  if (draft.combatStyle === 'spell') {
    const data = SPELL_DATA[draft.spell] ?? SPELL_DATA['Fire Fingers']
    return {
      id: crypto.randomUUID(),
      name: draft.spell,
      skillName: draft.spell,
      stat: 'INT' as const,
      rank,
      baseDamageDice: data.dice,
      damageType: data.type,
      range: data.range,
      manaCost: data.mana,
      rankDamageDie: true,
      notes: `Spell attack — ${data.mana} Mana`,
    }
  }

  if (draft.combatStyle === 'unarmed') {
    return {
      id: crypto.randomUUID(),
      name: draft.handToHand,
      skillName: draft.handToHand,
      stat: 'STR' as const,
      rank,
      baseDamageDice: '1d4',
      damageType: 'Bludgeoning',
      range: '5ft',
      rankDamageDie: true,
      notes: `Damage Effect: ${HAND_TO_HAND_EFFECTS[draft.handToHand] ?? '—'}`,
    }
  }

  const data = WEAPON_DATA[draft.weaponSkill] ?? WEAPON_DATA.Longsword
  return {
    id: crypto.randomUUID(),
    name: draft.weaponSkill,
    skillName: draft.weaponSkill,
    stat: data.stat,
    rank,
    baseDamageDice: data.dice,
    damageType: data.type,
    range: data.range,
    rankDamageDie: true,
  }
}

function buildSheet(draft: Draft) {
  const race = RACES.find((entry) => entry.name === draft.race)
  const characterClass = CLASSES.find((entry) => entry.name === draft.className)
  const raceBonuses = race ? parseBenefitBonuses(race.benefits) : null
  const classBonuses = characterClass ? parseBenefitBonuses(characterClass.benefits) : null

  let stats = { ...draft.stats }
  if (raceBonuses) stats = applyStatBonuses(stats, raceBonuses.stats)
  if (classBonuses) stats = applyStatBonuses(stats, classBonuses.stats)

  const mods = statMods(stats)
  const conMod = mods.CON
  const health = createHealthBar(conMod)
  const skills = buildSkills(draft)
  const attack = buildAttack(draft, skills)
  const loot = STARTING_LOOT.find((entry) => entry.roll === draft.lootRoll) ?? STARTING_LOOT[0]
  const armorDr = ARMOR_DR[loot.armor] ?? 1
  const dr = armorDr + (raceBonuses?.dr ?? 0) + (classBonuses?.dr ?? 0)

  const weaponItem = {
    id: crypto.randomUUID(),
    name: `${TIER_LABEL[loot.weapon]} ${draft.combatStyle === 'spell' ? 'Focus' : draft.combatStyle === 'unarmed' ? 'Wraps' : draft.weaponSkill}`,
    description: `${TIER_LABEL[loot.weapon]}-tier starting weapon. ${draft.combatStyle === 'spell' ? 'A focus for your spells.' : 'Your trusty starting weapon.'}`,
    slot: 'hands' as const,
    tier: loot.weapon,
    damageDice: attack.baseDamageDice,
    damageType: attack.damageType,
    range: attack.range,
  }

  const armorItem = {
    id: crypto.randomUUID(),
    name: `${TIER_LABEL[loot.armor]} Armor`,
    description: `${TIER_LABEL[loot.armor]}-tier armor. DR ${armorDr}.`,
    slot: 'torso' as const,
    tier: loot.armor,
    dr: armorDr,
  }

  const healItem = {
    id: crypto.randomUUID(),
    name: 'Heal (Spell)',
    description: 'Rank 1 Heal. Costs 2 Mana. Heals 2 Health Bar slots.',
    slot: 'hotlist' as const,
    tier: 'bronze' as const,
    manaCost: 2,
    consumable: false,
  }

  const potionCount = draft.combatStyle === 'spell' ? 5 : 0
  const healingPotions = {
    id: crypto.randomUUID(),
    name: 'Healing Potion',
    description: 'Heals 5 Health Bar slots.',
    slot: 'hotlist' as const,
    tier: loot.consumable,
    consumable: true,
    charges: 1,
    quantity: 1,
  }

  const item = {
    id: crypto.randomUUID(),
    name:
      loot.item === 'platinum'
        ? '+3 Skill Potion (permanent)'
        : loot.item === 'gold'
          ? 'Shiny Accessory (+3 to a Skill)'
          : loot.item === 'silver'
            ? 'Friendship Bracelet'
            : '50 feet of rope',
    description: `${TIER_LABEL[loot.item]}-tier utility item from your Tutorial Floors.`,
    slot: null,
    tier: loot.item,
  }

  const hotlist = [
    weaponItem,
    healItem,
    ...(potionCount > 0
      ? [{ ...healingPotions, id: crypto.randomUUID(), name: 'Mana Potion', description: 'Fully restores Mana.', quantity: potionCount }]
      : []),
    healingPotions,
    null,
    null,
    null,
    null,
    null,
    null,
  ].slice(0, 10)

  const popularity = startingPopularity(stats)
  const maxHp = conMod * 10

  return {
    crawlerName: draft.crawlerName.trim().toUpperCase(),
    playerName: draft.playerName.trim(),
    crawlerNumber: draft.crawlerNumber,
    pronouns: draft.pronouns,
    level: 10,
    floor: 3,
    race: draft.race,
    class: draft.className || null,
    size: raceBonuses?.size ?? 4,
    sizeName: raceBonuses?.sizeName ?? 'Medium',
    stats: { ...stats, WIS: 4 },
    enhancedStats: { ...stats, WIS: 4 },
    health,
    hp: maxHp,
    maxHp,
    mp: stats.INT,
    maxMp: stats.INT,
    aiFavor: draft.aiFavor,
    aiFavour: draft.aiFavor,
    dr,
    move: 20,
    step: 10,
    popularity,
    statPointsBanked: 0,
    skills: skills.map((skill) => ({
      ...skill,
      level: skill.rank,
      effortType: skill.category === 'attack' ? 'weapon' : skill.category === 'spell' ? 'magic' : 'basic',
    })),
    attacks: [attack],
    gear: {
      hands: weaponItem,
      torso: armorItem,
    },
    hotlist,
    inventory: [
      {
        ...item,
        isEquipped: false,
        equippedSlot: null,
        fromLootBox: false,
        lootBoxTier: null,
      },
      {
        ...healingPotions,
        id: crypto.randomUUID(),
        isEquipped: false,
        equippedSlot: null,
        fromLootBox: false,
        lootBoxTier: null,
      },
      ...(potionCount > 0
        ? [{
            ...healingPotions,
            id: crypto.randomUUID(),
            name: 'Mana Potion',
            description: 'Fully restores Mana.',
            quantity: potionCount,
            fullMana: true,
            isEquipped: false,
            equippedSlot: null,
            fromLootBox: false,
            lootBoxTier: null,
          }]
        : []),
    ],
    equipment: {
      head: null,
      face: null,
      neck: null,
      chest: armorItem,
      nipples: null,
      arms: null,
      hands: null,
      fingers: null,
      legs: null,
      feet: null,
      toes: null,
      mainHand: weaponItem,
      offHand: null,
    },
    achievements: [],
    viewerCount: 1000 + popularity * 100,
    sponsors: [],
    statusEffects: [],
    conditions: [],
    notes: `${draft.race} ${draft.className}. ${race?.description ?? ''}`.trim(),
    pastTrauma: draft.pastTrauma,
    looseEnds: draft.looseEnds,
    regrets: draft.regrets,
  }
}

interface CharacterWizardProps {
  campaignId?: string
  onClose: () => void
  onCreated: () => void
}

export function CharacterWizard({ campaignId, onClose, onCreated }: CharacterWizardProps) {
  const [step, setStep] = useState<Step>(0)
  const [draft, setDraft] = useState<Draft>(initialDraft)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }))

  const statPointsSpent = STAT_KEYS.reduce((sum, key) => sum + draft.stats[key], 0) - STANDARD_ARRAY.reduce((sum, value) => sum + value, 0)
  const statPointsRemaining = 27 - statPointsSpent

  useEffect(() => {
    if (step === 7 && Object.keys(draft.boosts).length === 0) {
      setDraft((current) => ({ ...current, boosts: rollBoosts(current) }))
    }
  }, [step, draft.boosts])

  const race = RACES.find((entry) => entry.name === draft.race)
  const characterClass = CLASSES.find((entry) => entry.name === draft.className)
  const preview = useMemo(() => buildSheet(draft), [draft])
  const previewMods = statMods(preview.stats)

  const canContinue = (() => {
    if (step === 0) return draft.crawlerName.trim().length > 0 && draft.playerName.trim().length > 0
    if (step === 1) {
      return (
        draft.childhoodPicks.length === 2 &&
        draft.adolescencePicks.length === 2 &&
        draft.careerPicks.length === 2 &&
        draft.hobbyPicks.length === 2
      )
    }
    if (step === 2) return true
    if (step === 3) return statPointsRemaining === 0
    if (step === 4) return draft.experiences.length === 6 && draft.experiences.every((experience) => experience.picks[0] && experience.picks[1])
    if (step === 5) return Boolean(draft.race && draft.className)
    if (step === 6) return Boolean(draft.pastTrauma && draft.looseEnds && draft.regrets)
    return true
  })()

  const canSave = Boolean(
    draft.crawlerName.trim() &&
    draft.playerName.trim() &&
    statPointsRemaining === 0 &&
    draft.experiences.length === 6 &&
    draft.race &&
    draft.className &&
    draft.pastTrauma &&
    draft.looseEnds &&
    draft.regrets
  )

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const finalDraft = Object.keys(draft.boosts).length > 0 ? draft : { ...draft, boosts: rollBoosts(draft) }
      const payload = { ...buildSheet(finalDraft), campaignId }
      const res = await fetch('/api/characters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error(await res.text())
      onCreated()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create crawler.')
    } finally {
      setSaving(false)
    }
  }

  const steps = ['IDENTITY', 'BACKGROUND', 'COMBAT', 'STATS', 'EXPERIENCES', 'RACE & CLASS', 'FLAWS & LOOT', 'REVIEW']

  return (
    <div className="fixed inset-0 bg-hud-bg/95 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[92vh] bg-hud-panel border border-hud-border flex flex-col">
        <div className="flex items-center justify-between border-b border-hud-border px-4 py-3">
          <div>
            <div className="font-hud text-hud-accent tracking-widest text-sm">CRAWLER INTAKE — LEVEL 10</div>
            <div className="font-hud text-xs text-hud-muted">Step {step + 1} of 8 · {steps[step]}</div>
          </div>
          <button onClick={onClose} className="font-hud text-hud-muted hover:text-red-400 px-2">✕</button>
        </div>

        <div className="flex gap-1 px-4 pt-3">
          {steps.map((label, index) => (
            <button
              key={label}
              onClick={() => setStep(index as Step)}
              className={`flex-1 font-hud text-[10px] py-1 border transition-colors ${
                index === step ? 'border-hud-accent text-hud-accent' : 'border-hud-border text-hud-muted'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {step === 0 && (
            <div className="flex flex-col gap-4 max-w-xl">
              <Field label="CRAWLER NAME">
                <input value={draft.crawlerName} onChange={(e) => set('crawlerName', e.target.value)} placeholder="e.g. CARL" className={inputClass} />
              </Field>
              <Field label="PLAYER NAME">
                <input value={draft.playerName} onChange={(e) => set('playerName', e.target.value)} placeholder="e.g. Rob" className={inputClass} />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label="PRONOUNS">
                  <input value={draft.pronouns} onChange={(e) => set('pronouns', e.target.value)} placeholder="he/him, she/her, they/them" className={inputClass} />
                </Field>
                <Field label="CRAWLER NUMBER">
                  <div className="flex gap-2">
                    <input value={draft.crawlerNumber} onChange={(e) => set('crawlerNumber', Number(e.target.value) || 0)} className={inputClass} />
                    <button onClick={() => set('crawlerNumber', Math.floor(500_000 + Math.random() * 12_400_000))} className={smallButton}>ROLL</button>
                  </div>
                </Field>
              </div>
              <div className="border border-hud-border p-3 font-hud text-xs text-hud-muted leading-relaxed">
                Level 10 crawler, Third Floor. The System has assigned you a number, a name, and a HUD. Your previous life is now a skill list.
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <BackgroundPicker
                title="CHILDHOOD"
                rows={CHILDHOOD_BACKGROUNDS}
                selected={draft.childhood}
                picks={draft.childhoodPicks}
                onSelect={(row) => setDraft((current) => ({ ...current, childhood: row, childhoodPicks: row.skills.slice(0, 2).map((skill) => skill.name) }))}
                onPicks={(picks) => set('childhoodPicks', picks)}
              />
              <BackgroundPicker
                title="ADOLESCENCE"
                rows={ADOLESCENCE_BACKGROUNDS}
                selected={draft.adolescence}
                picks={draft.adolescencePicks}
                onSelect={(row) => setDraft((current) => ({ ...current, adolescence: row, adolescencePicks: row.skills.slice(0, 2).map((skill) => skill.name) }))}
                onPicks={(picks) => set('adolescencePicks', picks)}
              />
              <BackgroundPicker
                title="CAREER"
                rows={CAREER_BACKGROUNDS}
                selected={draft.career}
                picks={draft.careerPicks}
                onSelect={(row) => setDraft((current) => ({ ...current, career: row, careerPicks: row.skills.slice(0, 2).map((skill) => skill.name) }))}
                onPicks={(picks) => set('careerPicks', picks)}
              />
              <BackgroundPicker
                title="HOBBY"
                rows={HOBBY_BACKGROUNDS}
                selected={draft.hobby}
                picks={draft.hobbyPicks}
                onSelect={(row) => setDraft((current) => ({ ...current, hobby: row, hobbyPicks: row.skills.slice(0, 2).map((skill) => skill.name) }))}
                onPicks={(picks) => set('hobbyPicks', picks)}
              />
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-5 max-w-2xl">
              <div className="font-hud text-xs text-hud-muted tracking-widest">STARTING COMBAT SKILL</div>
              <div className="flex gap-2">
                {(['weapon', 'spell', 'unarmed'] as const).map((style) => (
                  <button
                    key={style}
                    onClick={() => set('combatStyle', style)}
                    className={`flex-1 border font-hud text-sm py-2 transition-colors ${
                      draft.combatStyle === style ? 'border-hud-accent text-hud-accent' : 'border-hud-border text-hud-muted'
                    }`}
                  >
                    {style.toUpperCase()}
                  </button>
                ))}
              </div>
              {draft.combatStyle === 'weapon' && (
                <Field label="WEAPON SKILL">
                  <select value={draft.weaponSkill} onChange={(e) => set('weaponSkill', e.target.value)} className={inputClass}>
                    {WEAPON_SKILLS.map((weapon) => <option key={weapon} value={weapon}>{weapon}</option>)}
                  </select>
                </Field>
              )}
              {draft.combatStyle === 'spell' && (
                <Field label="ATTACK SPELL">
                  <select value={draft.spell} onChange={(e) => set('spell', e.target.value)} className={inputClass}>
                    {ATTACK_SPELLS.map((spell) => <option key={spell} value={spell}>{spell}</option>)}
                  </select>
                </Field>
              )}
              {draft.combatStyle === 'unarmed' && (
                <Field label="HAND-TO-HAND SKILL">
                  <select value={draft.handToHand} onChange={(e) => set('handToHand', e.target.value)} className={inputClass}>
                    {HAND_TO_HAND_SKILLS.map((skill) => <option key={skill} value={skill}>{skill}</option>)}
                  </select>
                </Field>
              )}
              <div className="border border-hud-border p-3 font-hud text-xs text-hud-muted">
                Everyone starts with Unarmed Combat at Rank 3 (or the chosen hand-to-hand Skill). Your second combat Skill also starts at Rank 3.
                {draft.combatStyle === 'spell' && ' You also gain 5 Mana Potions.'}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-4 max-w-2xl">
              <div className="flex items-center justify-between">
                <div className="font-hud text-xs text-hud-muted tracking-widest">ASSIGN STATS</div>
                <div className={`font-hud text-sm ${statPointsRemaining === 0 ? 'text-green-400' : 'text-amber-400'}`}>
                  {statPointsRemaining} POINTS LEFT
                </div>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {STAT_KEYS.map((key) => (
                  <div key={key} className="border border-hud-border p-2 text-center">
                    <div className="font-hud text-xs text-hud-muted">{key}</div>
                    <div className="font-hud text-2xl text-hud-text">{draft.stats[key]}</div>
                    <div className="font-hud text-xs text-hud-accent">+{statMod(draft.stats[key])}</div>
                    <div className="flex gap-1 mt-2">
                      <button
                        onClick={() => set('stats', { ...draft.stats, [key]: Math.max(1, draft.stats[key] - 1) })}
                        className={smallButton}
                      >−</button>
                      <button
                        onClick={() => statPointsRemaining > 0 && set('stats', { ...draft.stats, [key]: draft.stats[key] + 1 })}
                        className={smallButton}
                      >+</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={() => set('stats', { STR: 4, DEX: 5, CON: 6, INT: 3, CHA: 2 })} className={smallButton}>STANDARD ARRAY</button>
                <button
                  onClick={() => set('stats', {
                    STR: rollStatDie(),
                    DEX: rollStatDie(),
                    CON: rollStatDie(),
                    INT: rollStatDie(),
                    CHA: rollStatDie(),
                  })}
                  className={smallButton}
                >ROLL 1d6 (REROLL 1s)</button>
              </div>
              <div className="border border-hud-border p-3 font-hud text-xs text-hud-muted">
                Standard array is 2, 3, 4, 5, 6, then distribute 27 points (Level 10). Race and class bonuses are applied on top.
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="font-hud text-xs text-hud-muted tracking-widest">SIX TUTORIAL FLOOR EXPERIENCES</div>
                <button
                  onClick={() => {
                    const choices: ExperienceChoice[] = EXPERIENCE_TABLE_KEYS.map((key) => {
                      const table = EXPERIENCE_TABLES[key]
                      const row = table.rows[Math.floor(Math.random() * table.rows.length)]
                      const picks: [string, string] = [row.skills[0].name, row.skills[1].name]
                      return { key, row, picks, ranks: rollExperienceRanks() }
                    })
                    set('experiences', choices)
                  }}
                  className={smallButton}
                >ROLL ALL SIX</button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {draft.experiences.map((experience, index) => (
                  <div key={`${experience.key}-${index}`} className="border border-hud-border p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="font-hud text-xs text-hud-accent">{EXPERIENCE_TABLES[experience.key].name}</div>
                      <button onClick={() => set('experiences', draft.experiences.filter((_, i) => i !== index))} className="font-hud text-xs text-hud-muted hover:text-red-400">✕</button>
                    </div>
                    <div className="font-hud text-xs text-hud-muted italic leading-relaxed">{experience.row.narrative}</div>
                    <div className="flex flex-wrap gap-1">
                      {experience.row.skills.map((skill) => {
                        const selected = experience.picks.includes(skill.name)
                        return (
                          <button
                            key={skill.name}
                            onClick={() => {
                              const next = selected
                                ? experience.picks.filter((name) => name !== skill.name)
                                : [...experience.picks, skill.name].slice(-2)
                              set('experiences', draft.experiences.map((entry, i) => i === index ? { ...entry, picks: next as [string, string] } : entry))
                            }}
                            className={`font-hud text-xs border px-2 py-1 ${selected ? 'border-hud-accent text-hud-accent' : 'border-hud-border text-hud-muted'}`}
                          >
                            {skill.name} +{experience.ranks[experience.picks.indexOf(skill.name)] ?? '?'}
                          </button>
                        )
                      })}
                    </div>
                    <div className="font-hud text-[10px] text-hud-muted">Ranks: {experience.ranks[0]} and {experience.ranks[1]}. Pick two.</div>
                  </div>
                ))}
              </div>
              {draft.experiences.length < 6 && (
                <div className="flex gap-2">
                  <select
                    onChange={(e) => {
                      const key = e.target.value
                      if (!key) return
                      const table = EXPERIENCE_TABLES[key]
                      const row = table.rows[0]
                      set('experiences', [...draft.experiences, { key, row, picks: [row.skills[0].name, row.skills[1].name], ranks: rollExperienceRanks() }])
                    }}
                    className={inputClass}
                    value=""
                  >
                    <option value="">Add an experience table...</option>
                    {EXPERIENCE_TABLE_KEYS.map((key) => <option key={key} value={key}>{EXPERIENCE_TABLES[key].name}</option>)}
                  </select>
                </div>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="flex flex-col gap-2">
                <div className="font-hud text-xs text-hud-muted tracking-widest">RACE</div>
                <select value={draft.race} onChange={(e) => set('race', e.target.value)} className={inputClass}>
                  {RACES.map((entry) => <option key={entry.name} value={entry.name}>{entry.name}</option>)}
                </select>
                {race && <CatalogueEntry entry={race} />}
              </div>
              <div className="flex flex-col gap-2">
                <div className="font-hud text-xs text-hud-muted tracking-widest">CLASS</div>
                <select value={draft.className} onChange={(e) => set('className', e.target.value)} className={inputClass}>
                  <option value="">Choose a class...</option>
                  {CLASSES.map((entry) => <option key={entry.name} value={entry.name}>{entry.name} ({entry.classType})</option>)}
                </select>
                {characterClass && <CatalogueEntry entry={characterClass} />}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <FlawPicker label="PAST TRAUMA" options={PAST_TRAUMAS} value={draft.pastTrauma} onChange={(value) => set('pastTrauma', value)} />
              <FlawPicker label="LOOSE END" options={LOOSE_ENDS} value={draft.looseEnds} onChange={(value) => set('looseEnds', value)} />
              <FlawPicker label="REGRET" options={REGRETS} value={draft.regrets} onChange={(value) => set('regrets', value)} />
              <div className="flex flex-col gap-2">
                <div className="font-hud text-xs text-hud-muted tracking-widest">STARTING LOOT SPREAD</div>
                {STARTING_LOOT.map((spread) => (
                  <button
                    key={spread.roll}
                    onClick={() => set('lootRoll', spread.roll)}
                    className={`text-left border p-2 font-hud text-xs ${draft.lootRoll === spread.roll ? 'border-hud-accent text-hud-accent' : 'border-hud-border text-hud-muted'}`}
                  >
                    Roll {spread.roll}: {TIER_LABEL[spread.weapon]} weapon · {TIER_LABEL[spread.armor]} armor · {TIER_LABEL[spread.item]} item · {TIER_LABEL[spread.consumable]} consumable
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="flex flex-col gap-3">
                <div className="font-hud text-xs text-hud-muted tracking-widest">FINAL SHEET</div>
                <div className="border border-hud-border p-3">
                  <div className="font-hud text-hud-accent text-lg">{preview.crawlerName || 'UNNAMED CRAWLER'}</div>
                  <div className="font-hud text-xs text-hud-muted">{preview.race} · {preview.class || 'No class'} · Level 10 · Crawler #{preview.crawlerNumber}</div>
                  <div className="font-hud text-xs text-hud-muted mt-1">Player: {preview.playerName || '—'}</div>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {STAT_KEYS.map((key) => (
                    <div key={key} className="border border-hud-border p-2 text-center">
                      <div className="font-hud text-[10px] text-hud-muted">{key}</div>
                      <div className="font-hud text-lg text-hud-text">{preview.stats[key]}</div>
                      <div className="font-hud text-xs text-hud-accent">+{previewMods[key]}</div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 font-hud text-xs">
                  <StatLine label="HEALTH BAR" value={`${preview.health.length} slots × ${preview.health[0]?.value ?? 0} = ${preview.hp}`} />
                  <StatLine label="MANA" value={`${preview.mp} / ${preview.maxMp}`} />
                  <StatLine label="EVADE" value={`d20 + ${previewMods.DEX}`} />
                  <StatLine label="DR" value={String(preview.dr)} />
                  <StatLine label="MOVE / STEP" value={`${preview.move} / ${preview.step}`} />
                  <StatLine label="AI FAVOR" value={String(preview.aiFavour ?? preview.aiFavor)} />
                  <StatLine label="POPULARITY" value={String(preview.popularity)} />
                  <StatLine label="SIZE" value={`${preview.sizeName} (${preview.size})`} />
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <div className="font-hud text-xs text-hud-muted tracking-widest">SKILLS ({preview.skills.length})</div>
                <div className="max-h-52 overflow-y-auto border border-hud-border">
                  {preview.skills.map((skill) => (
                    <div key={skill.id} className="flex justify-between px-2 py-1 border-b border-hud-border last:border-b-0 font-hud text-xs">
                      <span className="text-hud-text">{skill.name}</span>
                      <span className="text-hud-accent">Rank {skill.rank} {skill.stat ? `· ${skill.stat}` : ''}</span>
                    </div>
                  ))}
                </div>
                <div className="font-hud text-xs text-hud-muted tracking-widest">ATTACK</div>
                <div className="border border-hud-border p-2 font-hud text-xs">
                  <div className="text-hud-text">{preview.attacks[0]?.name}</div>
                  <div className="text-hud-muted">{preview.attacks[0]?.baseDamageDice} {preview.attacks[0]?.damageType} · {preview.attacks[0]?.range} · Rank {preview.attacks[0]?.rank}</div>
                </div>
                <div className="font-hud text-xs text-hud-muted tracking-widest">GEAR & HOTLIST</div>
                <div className="border border-hud-border p-2 font-hud text-xs text-hud-muted">
                  {preview.gear.hands?.name} · {preview.gear.torso?.name} · {preview.hotlist.filter(Boolean).length} Hotlist items
                </div>
                <button
                  onClick={() => set('boosts', rollBoosts(draft))}
                  className={smallButton}
                >REROLL LEVEL 10 SKILL BOOSTS</button>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-hud-border p-4 flex items-center gap-2">
          <button onClick={() => setStep((step - 1) as Step)} disabled={step === 0} className={smallButton}>← BACK</button>
          <div className="flex-1" />
          {error && <div className="font-hud text-xs text-red-400">{error}</div>}
          {step < 7 ? (
            <button
              onClick={() => canContinue && setStep((step + 1) as Step)}
              disabled={!canContinue}
              className="border border-hud-accent text-hud-accent font-hud text-sm px-5 py-2 hover:bg-hud-accent hover:text-hud-bg transition-colors disabled:opacity-40"
            >
              NEXT →
            </button>
          ) : (
            <button
              onClick={save}
              disabled={saving || !canSave}
              className="border border-hud-accent text-hud-accent font-hud text-sm px-5 py-2 hover:bg-hud-accent hover:text-hud-bg transition-colors disabled:opacity-40"
            >
              {saving ? 'CREATING...' : canSave ? 'CREATE CRAWLER' : 'COMPLETE THE STEPS FIRST'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

const inputClass = 'w-full bg-hud-bg border border-hud-border text-hud-text font-hud text-sm p-2 focus:border-hud-accent outline-none'
const smallButton = 'border border-hud-border text-hud-muted font-hud text-xs px-2 py-1 hover:border-hud-accent hover:text-hud-accent transition-colors disabled:opacity-40'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="font-hud text-xs text-hud-muted tracking-wider mb-1">{label}</div>
      {children}
    </div>
  )
}

function StatLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-hud-border px-2 py-1 flex justify-between">
      <span className="text-hud-muted">{label}</span>
      <span className="text-hud-text">{value}</span>
    </div>
  )
}

function BackgroundPicker({
  title,
  rows,
  selected,
  picks,
  onSelect,
  onPicks,
}: {
  title: string
  rows: BackgroundRow[]
  selected: BackgroundRow | null
  picks: string[]
  onSelect: (row: BackgroundRow) => void
  onPicks: (picks: string[]) => void
}) {
  return (
    <div className="border border-hud-border p-3 flex flex-col gap-2">
      <div className="font-hud text-xs text-hud-muted tracking-widest">{title}</div>
      <select value={selected?.name ?? ''} onChange={(e) => {
        const row = rows.find((entry) => entry.name === e.target.value)
        if (row) onSelect(row)
      }} className={inputClass}>
        <option value="">Choose a background...</option>
        {rows.map((row) => <option key={row.name} value={row.name}>{row.roll}. {row.name}</option>)}
      </select>
      {selected && (
        <div className="flex flex-col gap-1">
          {selected.skills.map((skill) => {
            const checked = picks.includes(skill.name)
            return (
              <button
                key={skill.name}
                onClick={() => {
                  if (checked) onPicks(picks.filter((name) => name !== skill.name))
                  else if (picks.length < 2) onPicks([...picks, skill.name])
                }}
                className={`text-left font-hud text-xs border px-2 py-1 ${checked ? 'border-hud-accent text-hud-accent' : 'border-hud-border text-hud-muted'}`}
              >
                {skill.name} {skill.stat ? `(${skill.stat})` : ''}
              </button>
            )
          })}
          <div className="font-hud text-[10px] text-hud-muted">Pick exactly two. {picks.length}/2</div>
        </div>
      )}
    </div>
  )
}

function CatalogueEntry({ entry }: { entry: { name: string; description: string; prerequisites: string; benefits: string[] } }) {
  return (
    <div className="border border-hud-border p-3 flex flex-col gap-2">
      <div className="font-hud text-sm text-hud-text">{entry.name}</div>
      {entry.prerequisites && <div className="font-hud text-xs text-amber-400">Prerequisites: {entry.prerequisites}</div>}
      <div className="font-hud text-xs text-hud-muted leading-relaxed max-h-32 overflow-y-auto">{entry.description}</div>
      <ul className="font-hud text-xs text-hud-text flex flex-col gap-1">
        {entry.benefits.map((benefit, index) => <li key={index}>• {benefit}</li>)}
      </ul>
    </div>
  )
}

function FlawPicker({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="font-hud text-xs text-hud-muted tracking-widest">{label}</div>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        <option value="">Choose or roll...</option>
        {options.map((option, index) => <option key={index} value={option}>{index + 1}. {option}</option>)}
      </select>
      <button
        onClick={() => onChange(options[Math.floor(Math.random() * options.length)])}
        className={smallButton}
      >ROLL 1d{options.length === 12 ? '12' : '6'}</button>
    </div>
  )
}
