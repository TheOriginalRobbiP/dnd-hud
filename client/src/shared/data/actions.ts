export interface ActionDefinition {
  name: string
  summary: string
  interrupt?: boolean
  combatOnly?: boolean
}

/** Table 3: Actions (p. 64). */
export const BASIC_ACTIONS: ActionDefinition[] = [
  {
    name: 'Make a Check',
    summary: 'Make a Skill Check or Stat Check to do what you want in the scene.',
  },
  {
    name: 'Cast a Spell',
    summary: 'Choose a Spell or scroll in your Hotlist and roll a Spell Check if it is an Attack. Spend Mana for non-scroll Spells.',
  },
  {
    name: 'Move',
    summary: "Move up to your crawler's Move value (default 20 feet).",
  },
  {
    name: 'Help',
    summary: 'Aid another crawler with a non-combat Skill Check, adding 1d2 (without Ranks) or 1d6 (with Ranks) before the roll.',
  },
  {
    name: 'Use a Hotlist Item',
    summary: 'Use a prepared consumable item or ready another Hotlist item.',
  },
  {
    name: 'Retrieve',
    summary: "Move an item from your Inventory to your Hotlist or hand.",
  },
]

/** Table 4: Combat-Specific Actions (p. 64). */
export const COMBAT_ACTIONS: ActionDefinition[] = [
  {
    name: 'Attack',
    summary: 'Use a Skill, Spell, or effect requiring an Attack Skill Check. Drawing or swapping a weapon from a Hotlist is free as part of the Action.',
    combatOnly: true,
  },
  {
    name: 'Call a Play',
    summary: 'Plan an Action and give an ally a bonus when they perform it.',
    combatOnly: true,
  },
  {
    name: 'Catcher',
    summary: 'Take a hit for an adjacent ally. You cannot Evade the Attack you catch.',
    interrupt: true,
    combatOnly: true,
  },
  {
    name: 'Evade',
    summary: 'Attempt to avoid Attacks against your crawler this round. Roll separately against each Attack.',
    interrupt: true,
    combatOnly: true,
  },
  {
    name: 'Heal',
    summary: 'Use a Spell or item with the healing trait. Can also be a normal Action inside or outside combat.',
    interrupt: true,
    combatOnly: true,
  },
  {
    name: 'Intervene',
    summary: "Help another crawler with their Skill Check, adding 1d6 after they roll.",
    interrupt: true,
    combatOnly: true,
  },
  {
    name: 'Look for Clues',
    summary: 'In a Boss encounter, gain information about a foe or the environment.',
    combatOnly: true,
  },
  {
    name: 'Taunt',
    summary: "Make an Int-Opposed Taunt Check to redirect a Mob's Attack to yourself. You may then spend an Action to Evade.",
    interrupt: true,
    combatOnly: true,
  },
]

/** p. 80: Step-by-step combat. */
export const COMBAT_STEPS = [
  'Mob Action Declaration — the GM announces mob movement, Actions and targets.',
  'Crawler Reaction Phase — players spend Actions on Interrupts (Evade, Intervene, Catcher, Taunt, Healing).',
  'Mob Attack Resolution — the GM rolls damage for Attacks that were not Evaded and applies effects.',
  'Crawler Action Phase — players spend remaining Actions to Attack, cast, move, heal, Look for Clues, etc.',
  'Clean Up — apply end-of-round effects, reset Action counts, begin the next round if needed.',
] as const

export const ACTIONS_PER_ROUND = 2
export const ROUND_SECONDS = 10
