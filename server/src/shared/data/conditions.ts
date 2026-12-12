import type { ConditionKind, ConditionTickDamage } from '../types.js'

export interface ConditionTemplate {
  name: string
  kind: ConditionKind
  description: string
  duration: string
  stackable?: boolean
  tickDamage?: ConditionTickDamage
}

/** Table 11: Debuffs (p. 97), plus the common Buffs and Injuries from p. 95–96. */
export const CONDITION_TEMPLATES: ConditionTemplate[] = [
  // ── Debuffs ────────────────────────────────────────────────
  {
    name: 'Blinded',
    kind: 'debuff',
    description: 'Roll all Skill Checks that require sight with Disadvantage.',
    duration: 'Until the end of the next round',
  },
  {
    name: 'Blood Trail',
    kind: 'debuff',
    description: 'Take 1d6+F damage at the end of each round.',
    duration: 'Until cured with a bandage or a First Aid Skill Check',
    stackable: true,
    tickDamage: { dice: '1d6', addFloor: true },
  },
  {
    name: 'Burned',
    kind: 'debuff',
    description: 'Take 1d10+F Fire damage at the end of each round. As an Action, make a Dex Stat Check to extinguish the flames.',
    duration: 'Until the end of combat or 5 minutes',
    tickDamage: { dice: '1d10', type: 'Fire', addFloor: true },
  },
  {
    name: 'Drowning',
    kind: 'debuff',
    description: 'Take 1d6+F damage at the end of each round.',
    duration: 'Until your head is above water',
    tickDamage: { dice: '1d6', addFloor: true },
  },
  {
    name: 'Dying',
    kind: 'debuff',
    description: 'You are at 0% HB. Your Con Mod is how many rounds you have before you die. Subtract 1 at the end of each round and each time you would take damage.',
    duration: 'Until you die or heal at least 1 HB slot',
  },
  {
    name: 'Enraged',
    kind: 'debuff',
    description: 'You may only perform Attack and Move Actions.',
    duration: 'Until the end of 2 rounds or 20 seconds',
  },
  {
    name: 'Fatigued',
    kind: 'debuff',
    description: '−1 penalty on all Checks and your Move is halved.',
    duration: 'Until the end of a long rest',
    stackable: true,
  },
  {
    name: 'Held',
    kind: 'debuff',
    description: 'You cannot use Move Actions or take a Step, but may still twist to Evade. Attacks against you are made with Advantage.',
    duration: 'Until released or you escape with a Str-Opposed Escape Artist Check',
  },
  {
    name: 'Long-Term Major Injury',
    kind: 'injury',
    description: '−5 penalty to all Checks.',
    duration: 'Until the end of a full day of rest',
  },
  {
    name: 'Long-Term Minor Injury',
    kind: 'injury',
    description: '−2 penalty to all Checks.',
    duration: 'Until the end of a long rest',
  },
  {
    name: 'Major Injury',
    kind: 'injury',
    description: '−5 penalty to all Checks. A second Major Injury becomes a Long-Term Major Injury.',
    duration: 'Until the end of a long rest',
  },
  {
    name: 'Minor Injury',
    kind: 'injury',
    description: '−2 penalty to all Checks. A second Minor Injury becomes a Long-Term Minor Injury.',
    duration: 'Until the end of a short rest',
  },
  {
    name: 'Muted',
    kind: 'debuff',
    description: 'You cannot speak or cast Spells.',
    duration: 'Until the end of combat or 5 minutes',
  },
  {
    name: 'Poisoned',
    kind: 'debuff',
    description: 'Take 1d8+F Poison damage at the end of each round.',
    duration: 'Until treated with an antidote',
    stackable: true,
    tickDamage: { dice: '1d8', type: 'Poison', addFloor: true },
  },
  {
    name: 'Paralyzed',
    kind: 'debuff',
    description: 'You cannot take any Actions.',
    duration: 'Until the end of the next round',
  },
  {
    name: 'Queasy',
    kind: 'debuff',
    description: 'Your next Action that requires a roll is made with Disadvantage.',
    duration: 'At the end of the next Action you take',
  },
  {
    name: 'Sepsis',
    kind: 'debuff',
    description: 'You are Staggered and take 1d10+F Poison damage at the end of each round.',
    duration: 'As Staggered, and the damage continues until healed',
    tickDamage: { dice: '1d10', type: 'Poison', addFloor: true },
  },
  {
    name: 'Shit-Faced',
    kind: 'debuff',
    description: 'Make all Checks with Disadvantage.',
    duration: 'Until the end of 10 minutes',
  },
  {
    name: 'Shocked',
    kind: 'debuff',
    description: 'Lose your next Action.',
    duration: 'Once you forfeit that Action',
  },
  {
    name: 'Sore as Shit',
    kind: 'debuff',
    description: '−1 penalty to all rolls.',
    duration: 'Until the end of 1 hour',
  },
  {
    name: 'Staggered',
    kind: 'debuff',
    description: 'Your next Action cannot be a Move, and if it is an Attack it is made with Disadvantage. You cannot take a 10ft Step with your next Action.',
    duration: 'At the end of the next Action you take',
  },
  {
    name: 'Stiff Legs',
    kind: 'debuff',
    description: 'You cannot take 10ft Steps.',
    duration: 'Until the end of combat or 5 minutes',
  },
  {
    name: 'Stunned',
    kind: 'debuff',
    description: 'Gain Disadvantage on your next Check.',
    duration: 'Once you make a Check',
  },
  {
    name: 'Take Down',
    kind: 'debuff',
    description: 'You fall prone. Attacks against you are made with Advantage.',
    duration: 'Use your 10ft Step to stand',
  },
  {
    name: 'Terrified',
    kind: 'debuff',
    description: 'You cannot take Move Actions or 10ft Steps. You make all Attacks with Disadvantage.',
    duration: 'Until the end of the next round, or you take at least 1 HB slot of damage',
  },
  {
    name: 'The Taint',
    kind: 'debuff',
    description: 'You cannot be healed.',
    duration: 'Until the end of combat or 5 minutes',
  },
  {
    name: 'Woozy',
    kind: 'debuff',
    description: 'You cannot add your Dex Mod to Attack or Evade Checks.',
    duration: 'Until the end of the next round',
  },

  // ── Buffs ──────────────────────────────────────────────────
  {
    name: 'Good Sleep',
    kind: 'buff',
    description: 'Gain +Floor Number to all Stats.',
    duration: '30 hours',
  },
  {
    name: 'Invisible',
    kind: 'buff',
    description: 'Cannot be targeted by anything that requires sight. Equipment and gear are concealed. Counts as an Unseen Attacker.',
    duration: 'Until dismissed or broken',
  },
  {
    name: 'Iron Skin',
    kind: 'buff',
    description: 'Double your DR.',
    duration: '30 minutes',
  },
  {
    name: 'Recovery',
    kind: 'buff',
    description: 'Restore to full Health.',
    duration: 'Once per 5 hours',
  },
  {
    name: 'Replenish',
    kind: 'buff',
    description: 'Gain Int Mana every 10 minutes.',
    duration: 'While active',
  },
  {
    name: 'Restore',
    kind: 'buff',
    description: 'Restore to full Mana.',
    duration: 'Once per 5 hours',
  },
  {
    name: 'Rooted in Place',
    kind: 'buff',
    description: 'Cannot be forcibly pushed, pulled, slid, or moved.',
    duration: 'While active',
  },
  {
    name: 'Sticky Feet',
    kind: 'buff',
    description: 'Gain a Climb Movement for a number of minutes equal to your Dex.',
    duration: 'Dex minutes',
  },
  {
    name: 'Damage Reflection',
    kind: 'buff',
    description: 'When you lose a specific number of HB slots, the attacker loses 1 HB slot.',
    duration: 'While active',
  },
  {
    name: 'Safe Fall',
    kind: 'buff',
    description: 'Prevent Bludgeoning damage from falling and land in a superhero pose.',
    duration: 'Triggered',
  },
]

export const CONDITION_BY_NAME: Record<string, ConditionTemplate> = Object.fromEntries(
  CONDITION_TEMPLATES.map((condition) => [condition.name.toLowerCase(), condition])
)

export function findCondition(name: string): ConditionTemplate | undefined {
  return CONDITION_BY_NAME[name.toLowerCase()]
}

/** Structured tick damage for a stored condition, falling back to its template. */
export function conditionTickDamage(condition: {
  name: string
  tickDamage?: ConditionTickDamage
}): ConditionTickDamage | undefined {
  return condition.tickDamage ?? CONDITION_BY_NAME[condition.name.toLowerCase()]?.tickDamage
}

/** Human-readable formula for the end-of-round tick, e.g. "1d6+3 Fire". */
export function conditionTickLabel(
  condition: { name: string; tickDamage?: ConditionTickDamage },
  floor: number,
): string | null {
  const tick = conditionTickDamage(condition)
  if (!tick) return null
  const bonus = tick.addFloor ? `+${floor}` : ''
  return `${tick.dice}${bonus}${tick.type ? ` ${tick.type}` : ''}`
}
