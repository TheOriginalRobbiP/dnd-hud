import type { EncounterMob } from '../types'

export interface EncounterSeed {
  name: string
  notes: string
  mobs: EncounterMob[]
}

export interface DossierFaction {
  name: string
  description: string
}

export interface DossierLocation {
  name: string
  description: string
  hooks: string[]
}

export interface DossierNpc {
  name: string
  role: string
  want: string
  secret: string
}

export interface DossierScene {
  title: string
  location: string
  summary: string
  clues?: string[]
  encounter?: EncounterSeed
  ifSkipped?: string
}

export interface DossierReward {
  name: string
  requirement: string
  reward: string
}

export interface MissionDossier {
  name: string
  source: string
  pageRef: string
  overview: string
  factions: DossierFaction[]
  locations: DossierLocation[]
  npcs: DossierNpc[]
  scenes: DossierScene[]
  boss?: { name: string; summary: string; clues: string[] }
  traps: string[]
  items: string[]
  rewards: DossierReward[]
  grinding: string[]
  readAloud: string
  gmTips: string[]
}

const HEAVENSWORTH: MissionDossier = {
  name: 'Heavensworth',
  source: 'Dungeon Crawler Carl Core, Chapter 7',
  pageRef: 'pp. 332–343',
  overview:
    'A small Bavarian-style village in the snowy mountains on the edge of a larger Skyfowl settlement. Scolopendra’s nine-tier attack killed or transformed 90% of the population: survivors live in the intact village, while the transformed things roam the ruins. The Skyfowl rule from the upper floors and balconies; ground floors are often empty, with rope ladders and crude lifts for flightless visitors. Magistrate Alecturis barely bothers with the wingless, and the Village Guards keep order only during the day. At night the streets belong to Bugaboos and worse. In the deep ruins, the former prison warden Jack Screecher — now a twisted Centurion Skyfowl — hunts the wingless, and Alecturis helps hide him.',
  factions: [
    {
      name: 'The Skyfowl Magistracy',
      description:
        'The ruling class of the Over City, led by magistrates with no unifying government. Proud, secular, and prejudiced against flightless Races. They hire ground-bound creatures only for low-level administrative work. Magistrate Alecturis is the local authority and protects Jack Screecher.',
    },
    {
      name: 'Village Guards',
      description:
        'Heavily armoured, extremely strong, and absolutely literal about the law. They patrol by day, punish crimes with death, and do not compromise or show mercy. They retire at night, which is when the village becomes dangerous.',
    },
    {
      name: 'The 201st Security Group (City Elves)',
      description:
        'A doomsday cult that worships Apito the Oak Mother and reveres Skyfowl as her angels. They believe the Oak Fell will come from above and that protecting Skyfowl guarantees their place in heaven. Fanatical, immune to fear and charm, and prone to proselytising in the streets.',
    },
    {
      name: 'The Grulke',
      description:
        'Toad-like humanoid mercenaries and vagrants from a militaristic species. They leap great distances, fight with polearms, slams, and poison tongues, and despise the City Elves. Steve, a survivor of a Brain Boiler ambush, can point the party toward the Fallen Watch.',
    },
    {
      name: 'Ruins Predators',
      description:
        'Bugaboos stalk the dark alleys at night. Brain Boilers glide down from perches in the ruins and wrap themselves around a victim’s head. Both treat the ruins as a hunting ground.',
    },
  ],
  locations: [
    {
      name: 'Gilded Feathers',
      description:
        'The mercantile heart of the village: townhouses, smithies, boutiques, guildhalls, and wide shopping streets. The narrow alleys branching off the main artery are much less safe.',
      hooks: [
        'The Argento Lodge sells scrolls and magical basics; its Mage can trap a thief in a stasis field.',
        'Deathstroke Hall trains melee warriors; Twilight Tinkerers trains scouts and thieves.',
        'Secondhand Saviors resells used gear and hides a Personal Stabber among the junk.',
        'The Desperado Club entrance is disguised inside an old restaurant.',
      ],
    },
    {
      name: 'Skyward Sanctum',
      description:
        'The ruined temple district. One squat stone building survived, built against a cliff face carved with a conical spire and the sign “Club Vanquisher.” City Elves gather around a scrub oak in the old temple courtyard.',
      hooks: [
        'The City Elves tie yellow caution tape around the oak and chant to Apito.',
        'A crawler can befriend them by tying something yellow to the tree or joining the worship.',
        'A three-foot Skyfowl puppet found in the ruins can be used to mesmerise the congregation.',
        'Insulting the Skyfowl, Apito, or the cult turns the gathering hostile.',
      ],
    },
    {
      name: 'The Roosts',
      description:
        'The Skyfowl residential district, built for flight. No building has a ground-floor entrance; lifts are retrofitted only for tolerated flightless occupants. Skyfowl are territorial here and interrogate intruders.',
      hooks: [
        'Jared, a flightless Skyfowl with clipped wings, hates the current administration and will share what he knows.',
        'Alecturis’s home is the largest building nearest the Fallen Watch; the furniture is oversized for him.',
        'Jack Screecher visits the magistrate’s home. Ambushing him there may mean going through Alecturis.',
      ],
    },
    {
      name: 'Fallen Watch',
      description:
        'The ruins of the old watch station and prison. Reinforced foundations kept the upper floors intact. The watch station roof is a Brain Boiler perch, and the bone-stripped skeletons of a Grulke hunting party ring the building.',
      hooks: [
        'Steve the Grulke is hiding outside the kill zone and can warn the party about the Brain Boilers.',
        'The old prison gates stand open; inside, steel bars drop and the ceiling opens into a two-storey atrium.',
        'Jack Screecher waits at the top of the atrium.',
      ],
    },
  ],
  npcs: [
    {
      name: 'Magistrate Alecturis',
      role: 'Skyfowl magistrate and the village’s ruling authority.',
      want: 'To keep Heavensworth orderly, protect his own standing, and hide Jack Screecher.',
      secret: 'He knows Jack is hunting the wingless and the “unworthy,” and he helps him do it.',
    },
    {
      name: 'Jack Screecher',
      role: 'Former prison warden, now a twisted Centurion Skyfowl and the Neighbourhood Boss.',
      want: 'To hunt the wingless and any Skyfowl he considers unworthy.',
      secret: 'Surprise attacks and ambushes can catch him before he settles into his defensive stance.',
    },
    {
      name: 'Margit Winchgrinder',
      role: 'Dwarven lift engineer, dancer, and master crafter.',
      want: 'A dance, a stout dwarven draught, and good company.',
      secret: 'She can help with technical crafting and structural defences if the party humours her.',
    },
    {
      name: 'Annie Hariston',
      role: 'Cat Girl crawler and Trickster, originally a nail technician from Spanaway.',
      want: 'To keep her new claws sharp and find people who treat her well.',
      secret: 'She stole a magic item from the Argento Lodge and has old documents hinting at the Boss.',
    },
    {
      name: 'Steve',
      role: 'Grulke survivor of a Brain Boiler ambush in the Fallen Watch.',
      want: 'To warn others away from the kill zone and connect them with the local Grulke.',
      secret: 'He saw the Brain Boilers strip his hunting party to the bone and knows the ruins.',
    },
    {
      name: 'Jared',
      role: 'Flightless Skyfowl with clipped wings.',
      want: 'Revenge on the Skyfowl administration that punished him.',
      secret: 'He was clipped for helping a non-flying creature against a Skyfowl and will help anyone disrupting the magistracy.',
    },
  ],
  scenes: [
    {
      title: 'Steve at the Tavern',
      location: 'Gilded Feathers',
      summary:
        'A pair of bouncers throw a large, drunk Grulke out of a beer-hall-shaped tavern. He mutters, “Killed them all; he’s still there. I can still hear him.” If the party gets him talking, Steve points them toward the Fallen Watch and the Brain Boilers.',
      clues: [
        'The Grulke are willing to talk about the ruins if the party does not side with the City Elves.',
        'Steve knows the Brain Boilers hunt from the old watch station roof.',
      ],
      ifSkipped: 'Steve can turn up later in the Fallen Watch, hiding outside the kill zone.',
    },
    {
      title: 'Annie in the Argento Lodge',
      location: 'Gilded Feathers',
      summary:
        'Annie Hariston is caught stealing a magic item. The Mage has her in a stasis field and has summoned the Village Guards. Annie begs for help; the Mage warns the party off. Freeing her makes the party targets of the guards, but Annie offers to join and shares documents that hint at the Boss.',
      clues: [
        'Annie’s documents point toward the old prison and the Fallen Watch.',
        'The Mage will not risk the guards for a thief, but will testify against the party if they interfere.',
      ],
      encounter: {
        name: 'Heavensworth — Argento Lodge Guards',
        notes: 'Table aid: the guards arrive to arrest Annie. Use two Village Guards; the Mage is an NPC, not a combatant.',
        mobs: [{ sectionName: 'Heavensworth', name: 'Village Guard', count: 2 }],
      },
      ifSkipped: 'Annie is taken by the guards; the party can break her out later or buy her freedom.',
    },
    {
      title: 'The City Elf Congregation',
      location: 'Skyward Sanctum',
      summary:
        'City Elves gather around a scrub oak in the ruined temple courtyard, tying yellow caution tape to the trunk and chanting to Apito. They proselytise at the party. A derogatory remark about the Skyfowl or Apito turns the sermon into a fight.',
      clues: [
        'Tying something yellow around the tree, or joining the worship, can befriend the cult.',
        'The Skyfowl Puppet can be used to mesmerise them and direct them for a short time.',
        'The cult believes the Oak Fell will descend from above, not rise from below.',
      ],
      encounter: {
        name: 'Heavensworth — City Elf Sermon',
        notes: 'Table aid: use three City Elves if the party insults Apito or the Skyfowl.',
        mobs: [{ sectionName: 'Heavensworth', name: 'City Elves', count: 3 }],
      },
      ifSkipped: 'The congregation remains a source of rumours, yellow cloth, and a possible distraction later.',
    },
    {
      title: 'The Roosts Interrogation',
      location: 'The Roosts',
      summary:
        'Skyfowl confront the party in the residential district and demand to know their business. They are territorial and likely to make an example of intruders, legitimate business or not. Jared can intervene or point the party toward Alecturis’s home.',
      clues: [
        'The Roosts have no ground-floor entrances; lifts are the only way in for flightless creatures.',
        'Alecturis’s furniture is oversized, built for something much larger than him.',
        'Jared knows the administration’s secrets and wants it disrupted.',
      ],
      encounter: {
        name: 'Heavensworth — Roosts Patrol',
        notes: 'Table aid: two Over City Skyfowl challenge the party. They prefer to grab and drop rather than fight fair.',
        mobs: [{ sectionName: 'Heavensworth', name: 'Over City Skyfowl', count: 2 }],
      },
      ifSkipped: 'The party can reach Alecturis’s home through the ruins or the Fallen Watch instead.',
    },
    {
      title: 'Brain Boilers at the Fallen Watch',
      location: 'Fallen Watch',
      summary:
        'The old watch station roof is a Brain Boiler perch. Skeletons of a Grulke hunting party ring the building, stripped to the bone. Steve warns the party before they enter the kill zone; the Brain Boilers glide down silently and try to wrap themselves around a crawler’s head.',
      clues: [
        'The Brain Boilers hunt in packs and attack from above.',
        'Steve can connect the party with the local Grulke.',
        'The old prison beyond the watch station is the way to Jack Screecher.',
      ],
      encounter: {
        name: 'Heavensworth — Fallen Watch Ambush',
        notes: 'Table aid: three Brain Boilers drop from the watch station roof. Steve is hiding outside the kill zone.',
        mobs: [{ sectionName: 'Heavensworth', name: 'Brain Boiler', count: 3 }],
      },
      ifSkipped: 'The Brain Boilers remain on the roof and can ambush the party on the way back.',
    },
    {
      title: 'Jack Screecher in the Old Prison',
      location: 'Fallen Watch',
      summary:
        'Inside the old prison, steel bars drop over the doors and windows, and the ceiling opens into a two-storey atrium. Jack Screecher screams, disrupting spellcasters, then dives to rake with his talons and carry spellcasters to the top of the atrium. A surprise attack or ambush can catch him before he settles into his defensive stance.',
      clues: [
        'Jack’s screech affects multiple targets and disrupts concentration.',
        'When Jack hits a crawler, that crawler has Disadvantage on their next Evade.',
        'When Jack misses a crawler, that crawler has Advantage on their next Evade.',
      ],
      encounter: {
        name: 'Heavensworth — Jack Screecher',
        notes: 'Table aid: the Neighbourhood Boss. Use the Centurion Skyfowl stat block; add Brain Boilers if the party is large.',
        mobs: [{ sectionName: 'Heavensworth', name: 'Centurion Skyfowl', count: 1 }],
      },
      ifSkipped: 'Jack remains in the prison and Alecturis keeps covering for him. The disappearances continue.',
    },
  ],
  boss: {
    name: 'Jack Screecher, Centurion Skyfowl (Level 25 Neighbourhood Boss)',
    summary:
      'A former centurion brawler and metalhead, now a huge, bronze-feathered Skyfowl. He screams to disrupt spellcasters, uses Aerial Head Slam and Sonic Screech, and grabs spellcasters with his talons to carry them to the top of the atrium.',
    clues: [
      'His screech hits multiple targets.',
      'If his previous attack hit, the target has Disadvantage on its next Evade.',
      'If his previous attack missed, the target has Advantage on its next Evade.',
    ],
  },
  traps: [
    'Collapsing Floors: weakened floors in gutted ruins drop crawlers ten feet or more onto spikes, then cover them in rubble.',
    'Gravity Inversion Pad: a flat surface reverses gravity, usually combined with ceiling spikes or piano wire.',
  ],
  items: [
    'Personal Stabber: a dagger that returns to its owner and engraves their name on its pommel and on anything it kills.',
    'Skyfowl Puppet: a three-foot stuffed eagle puppet that can be used to mesmerise City Elves.',
    'Helicopter Hat: a propeller hat that grants flight for two hours, with a twelve-hour cooldown. Wear the chin strap.',
    'Rain Barrels and Perches: ordinary village furniture, useful for climbing, cover, or improvisation.',
  ],
  rewards: [
    {
      name: 'Costs an Arm and a Leg',
      requirement: 'Buy an item costing more than 90% of your total credits.',
      reward: '“Big Spender” title: vendors reduce bulk prices by 20%.',
    },
    {
      name: 'Livin’ on a Prayer',
      requirement: 'Kill a Neighbourhood Boss with no healing items left.',
      reward: 'Gold Medicine Box with a temporary +20% health regeneration item.',
    },
    {
      name: 'No Rest for the Wicked',
      requirement: 'Survive 24 consecutive hours without entering a Safe Room.',
      reward: 'Silver Adventurer Box with an Enchanted Sleeping Bag.',
    },
    {
      name: 'Piece of Cake',
      requirement: 'Clear an entire Neighbourhood without health dropping below 75%.',
      reward: 'The System raises the difficulty of the next Neighbourhood.',
    },
    {
      name: 'The Floor is Lava',
      requirement: 'Complete a combat encounter without touching the ground.',
      reward: 'Gold Adventurer Box containing a tome that teaches the Air Buddy Spell.',
    },
  ],
  grinding: [
    'Repeated area attacks or heavy weapons damage the ruins and draw a large City Elf religious gathering.',
    'Bugaboos notice the party’s grinding pattern and set ambushes on the usual route.',
    'The live audience gets bored; the AI drops Brain Boilers on the party’s position.',
    'Excessive grinding triggers a curse that raises undead versions of recent kills. Destroy the first head undead or perform a ritual in a fallen temple.',
    'Player-killers stalk the party, setting traps to funnel them into an area-of-effect kill zone.',
    'A Skyfowl mob fines the party for destruction of public property and littering.',
  ],
  readAloud:
    'Rope ladders creak under your weight. Above, white-feathered Skyfowl watch from balconies, their talons curled around the rails. Below, the lower streets are dark, empty, and moving. Somewhere beyond the village, something lets out a scream that is almost a word.',
  gmTips: [
    'Open with verticality: ladders, lifts, balconies, perches, and long drops.',
    'Make day and night different. Guards patrol by day; Bugaboos and worse own the streets at night.',
    'Let the party earn Skyfowl respect through favours, not just Charisma rolls. The magistracy is biased, not stupid.',
    'Use Steve, Jared, and Margit to give the party a way into the Fallen Watch without making them stumble in blind.',
    'Do not let the party fight the Village Guards head-on as a fair fight. The law is a wall, not an encounter.',
    'Jack Screecher is a plan boss: surprise, silence, grappling, and forced movement matter more than raw damage.',
  ],
}

export const MISSION_DOSSIERS: Record<string, MissionDossier> = {
  Heavensworth: HEAVENSWORTH,
}

export function missionDossier(name: string): MissionDossier | undefined {
  return MISSION_DOSSIERS[name]
}
