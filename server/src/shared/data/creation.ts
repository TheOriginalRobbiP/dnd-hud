import type { SkillCategory, StatKey } from '../types.js'
import { skillRef } from './skill-meta.js'
export * from './skill-meta.js'

export interface SkillRef {
  name: string
  stat: StatKey | null
  category: SkillCategory
}

export interface BackgroundRow {
  roll: number
  name: string
  skills: SkillRef[]
}

export interface ExperienceRow {
  roll: number
  skills: SkillRef[]
  narrative: string
}

// ── Table 12: Childhood Backgrounds (p. 104) ────────────────
export const CHILDHOOD_BACKGROUNDS: BackgroundRow[] = [
  { roll: 1, name: 'Latchkey Kid', skills: [skillRef('Streetwise'), skillRef('Perception'), skillRef('Stealth')] },
  { roll: 2, name: 'Crafty Kid', skills: [skillRef('Fabricate'), skillRef('Repair'), skillRef('Salvage')] },
  { roll: 3, name: 'Excitable Kid', skills: [skillRef('Escape Artist'), skillRef('Endurance'), skillRef('Running')] },
  { roll: 4, name: 'Gymnast', skills: [skillRef('Endurance'), skillRef('Jumping'), skillRef('Performance')] },
  { roll: 5, name: 'Military Brat', skills: [skillRef('Deception'), skillRef('Streetwise'), skillRef('Tactics')] },
  { roll: 6, name: 'MMO Kid', skills: [skillRef('Fabricate'), skillRef('Engineering'), skillRef('Tactics')] },
  { roll: 7, name: 'Only Child', skills: [skillRef('Good First Impression'), skillRef('Investigation'), skillRef('Negotiation')] },
  { roll: 8, name: 'Outdoor Kid', skills: [skillRef('Animal Handling'), skillRef('Climbing'), skillRef('Swimming')] },
  { roll: 9, name: 'Problem Child', skills: [skillRef('Intimidate'), skillRef('Deception'), skillRef('Pugilism')] },
  { roll: 10, name: 'Scamp', skills: [skillRef('Hide in Shadows'), skillRef('Jumping'), skillRef('Throwing')] },
  { roll: 11, name: "Teacher's Pet", skills: [skillRef('Catcher'), skillRef('Perception'), skillRef('Good First Impression')] },
  { roll: 12, name: 'Wild Child', skills: [skillRef('Stealth'), skillRef('Survival'), skillRef('Running')] },
]

// ── Table 13: Adolescence Backgrounds (p. 105) ──────────────
export const ADOLESCENCE_BACKGROUNDS: BackgroundRow[] = [
  { roll: 1, name: 'Family Farm', skills: [skillRef('Animal Handling'), skillRef('Fabricate'), skillRef('Tracking')] },
  { roll: 2, name: 'Drama Nerd', skills: [skillRef('Fabricate'), skillRef('Deception'), skillRef('Performance')] },
  { roll: 3, name: 'Drop-Out', skills: [skillRef('Chopper Pilot'), skillRef('Streetwise'), skillRef('Survival')] },
  { roll: 4, name: 'Greek Life', skills: [skillRef('Negotiation'), skillRef('Intimidate'), skillRef('Taunt')] },
  { roll: 5, name: 'Influencer', skills: [skillRef('Negotiation'), skillRef('Persuasion'), skillRef('Performance')] },
  { roll: 6, name: 'Jock', skills: [skillRef('Endurance'), skillRef('Jumping'), skillRef('Throwing')] },
  { roll: 7, name: 'McJob', skills: [skillRef('Determine Value'), skillRef('Negotiation'), skillRef('Repair')] },
  { roll: 8, name: 'Popular', skills: [skillRef('Good First Impression'), skillRef('Perception'), skillRef('Persuasion')] },
  { roll: 9, name: 'Religious', skills: [skillRef('Catcher'), skillRef('First Aid'), skillRef('Persuasion')] },
  { roll: 10, name: 'Student Government', skills: [skillRef('Deception'), skillRef('Persuasion'), skillRef('Investigation')] },
  { roll: 11, name: 'Nerd', skills: [skillRef('Investigation'), skillRef('Repair'), skillRef('Fabricate')] },
  { roll: 12, name: 'Weirdo', skills: [skillRef('Streetwise'), skillRef('Intimidate'), skillRef('Fabricate')] },
]

// ── Table 14: Career Backgrounds (p. 105) ───────────────────
export const CAREER_BACKGROUNDS: BackgroundRow[] = [
  { roll: 1, name: 'Criminal', skills: [skillRef('Deception'), skillRef('Stealth'), skillRef('Streetwise')] },
  { roll: 2, name: 'Service Industry', skills: [skillRef('Dagger'), skillRef('Endurance'), skillRef('Sleight of Hand')] },
  { roll: 3, name: 'Small Business Owner', skills: [skillRef('Determine Value'), skillRef('Negotiation'), skillRef('Perception')] },
  { roll: 4, name: 'Medical', skills: [skillRef('Sleight of Hand'), skillRef('Detect Lies'), skillRef('First Aid')] },
  { roll: 5, name: 'Law Enforcement', skills: [skillRef('Detect Lies'), skillRef('Handgun'), skillRef('Investigation')] },
  { roll: 6, name: 'Gig Worker', skills: [skillRef('Driving'), skillRef('Escape Artist', 'STR'), skillRef('Negotiation')] },
  { roll: 7, name: 'Teacher', skills: [skillRef('Detect Lies'), skillRef('Perception'), skillRef('Performance', 'INT')] },
  { roll: 8, name: 'Office Drone', skills: [skillRef('Dumpster Diving'), skillRef('Endurance'), skillRef('Investigation')] },
  { roll: 9, name: 'Entertainer', skills: [skillRef('Deception'), skillRef('Good First Impression'), skillRef('Performance')] },
  { roll: 10, name: 'Unhoused', skills: [skillRef('Dumpster Diving'), skillRef('Streetwise'), skillRef('Survival')] },
  { roll: 11, name: 'Middle Manager', skills: [skillRef('Deception'), skillRef('Intimidate'), skillRef('Negotiation')] },
  { roll: 12, name: 'Military', skills: [skillRef('Handgun'), skillRef('Survival'), skillRef('Tactics')] },
]

// ── Table 15: Hobby Backgrounds (p. 106) ────────────────────
export const HOBBY_BACKGROUNDS: BackgroundRow[] = [
  { roll: 1, name: 'Collector', skills: [skillRef('Fabricate'), skillRef('Determine Value'), skillRef('Investigation')] },
  { roll: 2, name: 'Cosplay', skills: [skillRef('Fabricate'), skillRef('Performance'), skillRef('Salvage')] },
  { roll: 3, name: 'Drinker', skills: [skillRef('Deception'), skillRef('Intimidate'), skillRef('Streetwise')] },
  { roll: 4, name: 'Gamer', skills: [skillRef('Aiming'), skillRef('Perception'), skillRef('Tactics')] },
  { roll: 5, name: 'Gym Rat', skills: [skillRef('Running'), skillRef('Endurance'), skillRef('Swimming')] },
  { roll: 6, name: 'Hunting', skills: [skillRef('Tracking'), skillRef('Shotgun'), skillRef('Stealth')] },
  { roll: 7, name: 'Music', skills: [skillRef('Perception'), skillRef('Performance'), skillRef('Sleight of Hand')] },
  { roll: 8, name: 'Motorsports', skills: [skillRef('Driving'), skillRef('Repair'), skillRef('Salvage')] },
  { roll: 9, name: 'Climber', skills: [skillRef('Climbing'), skillRef('Jumping'), skillRef('Endurance')] },
  { roll: 10, name: 'Pop Culture', skills: [skillRef('Determine Value'), skillRef('Investigation'), skillRef('Perception')] },
  { roll: 11, name: 'Tinkering', skills: [skillRef('Engineering'), skillRef('Repair'), skillRef('Salvage')] },
  { roll: 12, name: 'Travel', skills: [skillRef('Endurance'), skillRef('Negotiation'), skillRef('Streetwise')] },
]

// ── Tables 22–24: Past Trauma, Loose Ends, Regrets (p. 115) ──
export const PAST_TRAUMAS = [
  'I was abused by someone I trusted.',
  'I was in a terrible accident.',
  'I witnessed a death.',
  'I was betrayed by a family member, friend, or lover.',
  'I was abandoned by one or more parents.',
  'I have a fear of open spaces.',
  'I have a fear of the dark or being alone.',
  'My home burned down.',
  'I was falsely accused of a betrayal or crime.',
  'I was deeply humiliated by a family member, friend, or lover.',
  'I let someone take the blame for something terrible that I did.',
  'I have a fear of heights.',
] as const

export const LOOSE_ENDS = [
  'I was about to open a restaurant or other business.',
  'I didn’t finish writing my novel.',
  'A family member, friend, or lover recently died, but I couldn’t say my goodbyes.',
  'I was on the verge of inventing or discovering something.',
  'I made a promise that I might no longer be able to fulfill.',
  'My collection was almost complete.',
  'I was about to perform for the first time when the collapse happened.',
  'I wanted to dump my partner, but…',
  'I was just about to buy or finish renovating my home.',
  'I never sent that letter to a family member, friend, or loved one.',
  'I never got to travel to my dream destination.',
  'I never got to say goodbye.',
] as const

export const REGRETS = [
  'I hurt someone who trusted me.',
  'I walked away when I should have stayed.',
  'I stayed when I should have walked away.',
  'I never told someone how I really felt.',
  'I let a friendship die over something trivial.',
  'I broke a promise that mattered.',
  'I chose safety over doing the right thing.',
  'I was too afraid to take a chance.',
  'I let someone else take the fall for me.',
  'I wasted years on something that didn’t matter.',
  'I didn’t stand up for someone who needed it.',
  'I never forgave someone who deserved it.',
] as const

// ── Tables 29–34: Tutorial Floor Experiences (p. 120–125) ───
export const EXPERIENCE_TABLES: Record<string, { name: string; rows: ExperienceRow[] }> = {
  interactions: {
    name: 'Interactions with Other Crawlers',
    rows: [
      {
        roll: 1,
        skills: [skillRef('Basic Science'), skillRef('Calligraphy'), skillRef('Engineering'), skillRef('Mathematical Modeling')],
        narrative:
          'In a saferoom that looked like a greasy spoon cafe, you met an elderly math professor who decided to wait for the floor to collapse. He taught you a few things that might be useful. He had exceedingly neat penmanship.',
      },
      {
        roll: 2,
        skills: [skillRef('Aiming'), skillRef('Catcher'), skillRef('Perception'), skillRef('Lightning Rod')],
        narrative:
          'A hallway lined with electrified arrow traps was no obstacle. Through spotting them, disabling them from afar, and surviving some hits, your party made it through.',
      },
      {
        roll: 3,
        skills: [skillRef('Fabricate'), skillRef('Repair'), skillRef('Smithing'), skillRef('Sleep Anywhere')],
        narrative:
          'You and a fellow crawler hadn’t slept in days. Unable to find a saferoom, you built a small fort that kept you protected enough to catch a few good hours of shuteye.',
      },
      {
        roll: 4,
        skills: [skillRef('Explosives Handling'), skillRef('Bomb Surgeon'), skillRef('Edged Weapon Skill of Choice'), skillRef('Bomb’s Away')],
        narrative:
          'A loud explosion led you to a legless crawler surrounded by burning Mob corpses. Still in shock, they babbled about the dangers of explosives and how they should have learned to use a blade.',
      },
      {
        roll: 5,
        skills: [skillRef('Endurance'), skillRef('Hot Stuff Aura'), skillRef('Wrasslin'), skillRef('Porn Star')],
        narrative:
          'You met another crawler in a saferoom and sparks flew. They were gone when you woke up, but that clip is making the highlight reel.',
      },
      {
        roll: 6,
        skills: [skillRef('Animal Handling'), skillRef('Heal Critter'), skillRef('Running'), skillRef('Make Scents')],
        narrative:
          'You found Crawler #1,554,877: Thumper 12, an unenhanced rabbit that wandered into the dungeon. You kept the poor beast alive until the end of the First Floor.',
      },
      {
        roll: 7,
        skills: [skillRef('Cooking'), skillRef('Deception'), skillRef('Lore'), skillRef('Homey')],
        narrative:
          'A chance encounter in a saferoom kitchen led to card games, shared information, and a home-cooked meal. The kind of Human spirit the aliens will never understand.',
      },
      {
        roll: 8,
        skills: [skillRef('Handgun'), skillRef('Intimidate'), skillRef('Streetwise'), skillRef('Impersonation')],
        narrative:
          '“Do you feel lucky, punk?” was all you had to say to the crawler who tried to rob you. He ran. He will not survive in a place like this.',
      },
      {
        roll: 9,
        skills: [skillRef('Diplomacy'), skillRef('Leadership'), skillRef('Tactics'), skillRef('Authoritative')],
        narrative:
          'You entered the dungeon with strangers and quickly became the de facto leader, uniting them into an effective group—by any means necessary.',
      },
      {
        roll: 10,
        skills: [skillRef('Good First Impression'), skillRef('Persuasion'), skillRef('Mind Tickle'), skillRef('No Skulls')],
        narrative:
          'Short tempers and a deadly location never bring out the best in people, but you talked your way out of combat with a group of hostile crawlers.',
      },
      {
        roll: 11,
        skills: [skillRef('Escape Artist'), skillRef('Ropework'), skillRef('Sleight of Hand'), skillRef('Profiler')],
        narrative:
          'Another crawler took you captive, but you escaped. They might still be after you, but no knot can stop you.',
      },
      {
        roll: 12,
        skills: [skillRef('Detect Lies'), skillRef('Double Tap'), skillRef('Weapon Skill of Your Choice'), skillRef('A Certain Reputation')],
        narrative:
          'You killed a fellow crawler and have the skull by your name to prove it. Accident? Self-defence? Mercy? Murder? Only you and the AI know for sure.',
      },
    ],
  },
  twists: {
    name: 'Twists of Fate',
    rows: [
      {
        roll: 1,
        skills: [skillRef('Negotiation'), skillRef('Performance'), skillRef('Earworm'), skillRef('People Pleaser')],
        narrative:
          'In a saferoom advertising itself as “Iowa I-80: the World’s Largest Truck Stop,” the Bopca shopkeeper was too depressed to sell anything. You cheered her up, and she gave you a discount.',
      },
      {
        roll: 2,
        skills: [skillRef('Endurance'), skillRef('Improvised Explosive Device'), skillRef('Salvage'), skillRef('Got All My Fingers')],
        narrative:
          'Trapped after a ceiling collapse caused by an exploding Goblin Murder Dozer, you improvised a small bomb and blasted a hole big enough to crawl out.',
      },
      {
        roll: 3,
        skills: [skillRef('First Aid'), skillRef('Dodge'), skillRef('Repair'), skillRef('Steel Bladder')],
        narrative:
          'You survived a toilet suction issue on the First Floor. Quick thinking and reflexes saved your life (and your bowels).',
      },
      {
        roll: 4,
        skills: [skillRef('Ambush'), skillRef('Hand-to-Hand Combat Skill of Your Choice'), skillRef('Balance'), skillRef('All PR is Good PR')],
        narrative:
          'Your introduction to the viewers was tripping down the stairwell and landing in the middle of a group of Bugaboos. Embarrassing but effective.',
      },
      {
        roll: 5,
        skills: [skillRef('Acute Ears'), skillRef('Hide in Shadows'), skillRef('Stealth'), skillRef('Living Statue')],
        narrative:
          'You watched twenty crawlers get torn apart by Blender Fiends. The only reason you weren’t blended with them is that you got very good at being quiet and standing still.',
      },
      {
        roll: 6,
        skills: [skillRef('Deception'), skillRef('Diplomacy'), skillRef('Good First Impression'), skillRef('Teacher’s Pet')],
        narrative:
          'Your Game Guide claimed that people liking you is the key to surviving the dungeon and insisted you practice Skills useful to that end.',
      },
      {
        roll: 7,
        skills: [skillRef('First Aid'), skillRef('Riding'), skillRef('Animal Handling'), skillRef('Old Yeller')],
        narrative:
          'You found a wounded Danger Dingo and patched it up. It licked your face and gave you a ride to its kennel, where it died defending you from its Kobold handlers.',
      },
      {
        roll: 8,
        skills: [skillRef('Dumpster Diving'), skillRef('Tracking'), skillRef('Cartography'), skillRef('Corpse Chaser')],
        narrative:
          'You followed Brindle Grubs to corpses and looted the bodies before the Grubs could dispose of them. You learned scavenging techniques and secret ways through the dungeon.',
      },
      {
        roll: 9,
        skills: [skillRef('Arcane'), skillRef('Attack Spell of Your Choice'), skillRef('Utility Spell of Your Choice'), skillRef('Ill-Gotten Gains')],
        narrative:
          'You found a dead crawler with spellbooks in their inventory. They were dead when you got there, you swear.',
      },
      {
        roll: 10,
        skills: [skillRef('Chopper Pilot'), skillRef('Escape Artist'), skillRef('Goblin Explosives'), skillRef('Cool Guys Don’t Look at Explosions')],
        narrative:
          'You escaped on a Goblin chopper, but it exploded. After freeing yourself from the wreckage, you realised a satchel of Goblin explosives had been on the back.',
      },
      {
        roll: 11,
        skills: [skillRef('Alchemy'), skillRef('Dagger'), skillRef('Tattoo Artistry'), skillRef('Human Canvas')],
        narrative:
          'Rayzer blood makes excellent tattoo ink. You used a dagger to crudely tattoo a phrase your therapist always said to you.',
      },
      {
        roll: 12,
        skills: [skillRef('Alchemy'), skillRef('Infusion'), skillRef('Salvage'), skillRef('Game Breaker')],
        narrative:
          'Before defeating a Neighborhood Boss called the Malpractitioner, you found a functional Alchemy Bench in his lair and experimented.',
      },
    ],
  },
  mobs: {
    name: 'Mobs & Boss Battles',
    rows: [
      {
        roll: 1,
        skills: [skillRef('Animal Handling'), skillRef('Weapon Skill of Your Choice'), skillRef('Shield Block'), skillRef('Jouster')],
        narrative:
          'Kobold Riders charged down the hallway on Danger Dingoes. A quick metal plate saved you; you unmounted one rider, bent its mount to your will, and jousted.',
      },
      {
        roll: 2,
        skills: [skillRef('Balance'), skillRef('Climbing'), skillRef('Jumping'), skillRef('Billy Goat Gruff')],
        narrative:
          'In a freezing neighbourhood of Chilly Goats, you battled a herd while navigating an icy chasm. You were better at it than you thought.',
      },
      {
        roll: 3,
        skills: [skillRef('Polearm'), skillRef('Tactics'), skillRef('Zone of Control'), skillRef('Slow and Steady')],
        narrative:
          'Surrounded by Rat Hooligans, you advanced slowly and deliberately. It took tense hours, but the Mobs barely touched you.',
      },
      {
        roll: 4,
        skills: [skillRef('Regeneration'), skillRef('Stealth'), skillRef('First Aid'), skillRef('Bragging Rights')],
        narrative:
          'Satan’s Lil’ Hedgehogs made mincemeat of your companions. You sneaked away full of armor-piercing quills and survived a Mob that was later patched out.',
      },
      {
        roll: 5,
        skills: [skillRef('Leadership'), skillRef('Religion'), skillRef('Attack Spell of Your Choice'), skillRef('Riddler')],
        narrative:
          'You led a small group against The Messiah, a Boss who claimed to have the answer to everything. His divine bolts destroyed your team, but he had no answer to your Spell.',
      },
      {
        roll: 6,
        skills: [skillRef('Investigation'), skillRef('Noggin Nocker'), skillRef('Catcher'), skillRef('Reflective Medicine')],
        narrative:
          'Your family always said you were hard-headed. Against the ram-horned Obdurate, that finally paid off.',
      },
      {
        roll: 7,
        skills: [skillRef('Balance'), skillRef('Foot Soldier'), skillRef('Quarterstaff'), skillRef('Meditative Murderer')],
        narrative:
          'A river of acid and an Orc monk with a quarterstaff guarded the only bridge. You kicked him into the acid.',
      },
      {
        roll: 8,
        skills: [skillRef('Attack of Opportunity'), skillRef('Rapier'), skillRef('Taunt'), skillRef('Potty Mouth')],
        narrative:
          'The Fuck Off Cockatiels didn’t know who they were messing with. You skewered them and taught them what swearing really sounds like.',
      },
      {
        roll: 9,
        skills: [skillRef('Pugilism'), skillRef('Detect Traps'), skillRef('Investigation'), skillRef('Hands-On')],
        narrative:
          'A trapped hallway tried to slow you down. After a few minutes, you realised a swift punch was all you needed to disarm the traps.',
      },
      {
        roll: 10,
        skills: [skillRef('Ambush'), skillRef('Double Tap'), skillRef('Stealth'), skillRef('Slothful Assassin')],
        narrative:
          'The Great Sin of Sloth was an easy Boss Battle. The hybrid was easy to sneak up on and eviscerate while it hung upside down in a ruined church.',
      },
      {
        roll: 11,
        skills: [skillRef('Catcher'), skillRef('Perception'), skillRef('Warhammer'), skillRef('Boarding Party')],
        narrative:
          'The Thrasher Yetis’ skate-by attacks were devastating until you learned to intercept them and clobber the plank wankers.',
      },
      {
        roll: 12,
        skills: [skillRef('Improvised Weapons'), skillRef('Iron Stomach'), skillRef('Intimidate'), skillRef('No Funny Business')],
        narrative:
          'After a Boss ate your weapon, you improvised with a rubber chicken. The absolute brutality sent the Boss’s minions fleeing.',
      },
    ],
  },
  places: {
    name: 'Strange Places',
    rows: [
      {
        roll: 1,
        skills: [skillRef('Balance'), skillRef('Climbing'), skillRef('Running'), skillRef('King of the Jungle Gym')],
        narrative:
          'A wonderful kid’s playground had been made deadly by acid covering the ground. You mastered it and escaped only slightly burned.',
      },
      {
        roll: 2,
        skills: [skillRef('Basic Science'), skillRef('Engineering'), skillRef('Shock Treatment'), skillRef('Very Fishy')],
        narrative:
          'A room filled with water and bloodthirsty fish. A simple bit of electricity cleared the space easily. The smell of fish lingered for the rest of the floor.',
      },
      {
        roll: 3,
        skills: [skillRef('Investigation'), skillRef('Ropework'), skillRef('Jumping'), skillRef('Free Falling')],
        narrative:
          'You fell into a pit trap and found a room filled with living ropes. You killed the ropes and used their limp bodies to escape.',
      },
      {
        roll: 4,
        skills: [skillRef('Arcane'), skillRef('Alchemy'), skillRef('Lore'), skillRef('Secondhand Magic')],
        narrative:
          'You found a school of magic studies and ransacked it for new tricks before sentient potion bottles attacked.',
      },
      {
        roll: 5,
        skills: [skillRef('Bomb Surgeon'), skillRef('Repair'), skillRef('Salvage'), skillRef('Minesweeper')],
        narrative:
          'You found the remains of crawlers who tried to cross a minefield. From the exploded bombs, you learned a lot and found decent scrap.',
      },
      {
        roll: 6,
        skills: [skillRef('Smithing'), skillRef('Throwing'), skillRef('Dumpster Diving'), skillRef('I Have the High Ground')],
        narrative:
          'Trapped atop a mountain of trash and swarmed by Mobs, you hurled make-shift weapons down and used the high ground.',
      },
      {
        roll: 7,
        skills: [skillRef('Aiming'), skillRef('Survival'), skillRef('Tactics'), skillRef('All Steamed Up')],
        narrative:
          'A deadly sauna room almost killed you. A well-aimed, well-timed rock forced the door to stay open before you were steamed to death.',
      },
      {
        roll: 8,
        skills: [skillRef('Cartography'), skillRef('Tracking'), skillRef('Lockpicking'), skillRef('Master of the Model Universe')],
        narrative:
          'An enormous orrery swung around your head. You finessed the mechanism to stop and learned how to track the movement of stars.',
      },
      {
        roll: 9,
        skills: [skillRef('Balance'), skillRef('Fire Fingers'), skillRef('Escape Artist'), skillRef('Fire Walker')],
        narrative:
          'A burning ring of fire surrounded you. The only escape was a thin beam. Your fingertips got toasted, but you lived.',
      },
      {
        roll: 10,
        skills: [skillRef('Weapon Skill of Your Choice'), skillRef('Deception'), skillRef('Acute Ears'), skillRef('Hammer a Machine')],
        narrative:
          'A casino looked just like home, but the slot machines only accepted blood. Their jaunty chimes still haunt you.',
      },
      {
        roll: 11,
        skills: [skillRef('Aiming'), skillRef('Perception'), skillRef('Torch'), skillRef('Night Owl')],
        narrative:
          'Total darkness surrounded you. You learned to use all your senses to navigate until the light returned.',
      },
      {
        roll: 12,
        skills: [skillRef('Trap Engineer'), skillRef('Ambush'), skillRef('Endurance'), skillRef('Bubbly Murderer')],
        narrative:
          'A bubble pit turned everything into a slippery mess. You used it to your advantage, staking out the space and taking out Mobs.',
      },
    ],
  },
  traps: {
    name: 'Traps & Accidents',
    rows: [
      {
        roll: 1,
        skills: [skillRef('Weapon Skill of Your Choice'), skillRef('Acute Ears'), skillRef('Detect Traps'), skillRef('Hindsight is 20/20')],
        narrative:
          'While practising with a new weapon, you set off a trap and nearly died. You remember exactly what it looked like, and it won’t surprise you again.',
      },
      {
        roll: 2,
        skills: [skillRef('Regeneration'), skillRef('Dodge'), skillRef('First Aid'), skillRef('Pincushion')],
        narrative:
          'A crude sign said the stairwell would lead you “way out.” The way out was spikes working their way in and then out of your body.',
      },
      {
        roll: 3,
        skills: [skillRef('Running'), skillRef('Endurance'), skillRef('Oakhide'), skillRef('Boulder Run')],
        narrative:
          'Boulders rolled down the hallway. It was much less fun than the movies. You ran and survived.',
      },
      {
        roll: 4,
        skills: [skillRef('Climbing'), skillRef('Jumping'), skillRef('Escape Artist'), skillRef('Acrobat’s Instinct')],
        narrative:
          'The floor dropped out from under your feet. You jumped to safety at the last second, narrowly avoiding a pit of spikes.',
      },
      {
        roll: 5,
        skills: [skillRef('Bomb Surgeon'), skillRef('Trap Engineer'), skillRef('Smithing'), skillRef('Trap Killer')],
        narrative:
          'Tired of traps, you built your own shrapnel explosive and took out a few Mobs (and maybe another crawler or two).',
      },
      {
        roll: 6,
        skills: [skillRef('Incendiary Device Handling'), skillRef('Heal'), skillRef('Hide in Shadows'), skillRef('Still Have All My Fingers')],
        narrative:
          'Throwing bombs from the shadows is one way to solve problems. One blew up in your hand before you mastered the timing.',
      },
      {
        roll: 7,
        skills: [skillRef('Tactics'), skillRef('Basic Science'), skillRef('Detect Lies'), skillRef('Trust Issues')],
        narrative:
          'Another group of crawlers promised the path ahead was safe, but you spotted explosive powder on the floor. Whether they knew or not, you dodged death.',
      },
      {
        roll: 8,
        skills: [skillRef('First Aid'), skillRef('Goblin Explosives'), skillRef('Diplomacy'), skillRef('Mother Teresa')],
        narrative:
          'A Goblin Bard was caught in a bear trap. You rescued them, and they taught you a bit about explosives.',
      },
      {
        roll: 9,
        skills: [skillRef('Alchemy'), skillRef('Detect Trap'), skillRef('Javelin'), skillRef('Natural Immunity')],
        narrative:
          'A basic javelin trap seemed too simple. The contact poison you touched while disabling it almost killed you.',
      },
      {
        roll: 10,
        skills: [skillRef('Jumping'), skillRef('Ropework'), skillRef('Puddle Jumper'), skillRef('Slacklining')],
        narrative:
          'The floor dropped away, leaving you on a small platform. With rope, magic, and athleticism, you crossed the gap.',
      },
      {
        roll: 11,
        skills: [skillRef('Explosives Handling'), skillRef('Incendiary Device Handling'), skillRef('Regeneration'), skillRef('Fire in the Hole')],
        narrative:
          'Fire-breathing flying monkeys in lederhosen dive-bombed you while you held explosives. Your healing was pushed to the limit, but you survived.',
      },
      {
        roll: 12,
        skills: [skillRef('Investigation'), skillRef('Lockpicking'), skillRef('Noggin Nocker'), skillRef('Hard Headed')],
        narrative:
          'Unbreakable steel doors locked around you. With five seconds left on a timer, you head-butted the door in frustration, broke the lock, and escaped.',
      },
    ],
  },
  interviews: {
    name: 'Interview Show Experiences',
    rows: [
      {
        roll: 1,
        skills: [skillRef('Deception'), skillRef('Diplomacy'), skillRef('Persuasion'), skillRef('Brown Noser')],
        narrative:
          'You appeared on Jaime’s Guide to Game Guides and impressed the audience with how helpful your Game Guide has been.',
      },
      {
        roll: 2,
        skills: [skillRef('Detect Trap'), skillRef('Escape Artist'), skillRef('Trap Engineer'), skillRef('Practice Makes Perfect')],
        narrative:
          'After surviving a dangerous trap, you were invited onto Diretusk’s Traps and forced to repeat it for a studio audience. You refined your technique.',
      },
      {
        roll: 3,
        skills: [skillRef('Detect Lies'), skillRef('Double Tap'), skillRef('Leadership'), skillRef('Social Butterfly')],
        narrative:
          'You were booked on The Great Big Stupid Interview Show! with a dozen other crawlers. The host never appeared and the show didn’t air, but you got good tips.',
      },
      {
        roll: 4,
        skills: [skillRef('Endurance'), skillRef('Shield Block'), skillRef('Taunt'), skillRef('Sticks and Stones')],
        narrative:
          'On Psych Ward, you stood in a spotlight while the host discussed your past traumas and the audience threw chainmail bean bags at your face.',
      },
      {
        roll: 5,
        skills: [skillRef('Calligraphy'), skillRef('Cooking'), skillRef('Tattoo Artistry'), skillRef('Artist’s Way')],
        narrative:
          'On The Art of the Dungeon, you practised your art. It was a peaceful interlude between floors.',
      },
      {
        roll: 6,
        skills: [skillRef('Chopper Pilot'), skillRef('Driving'), skillRef('Religion'), skillRef('Missionary')],
        narrative:
          'Chariots of the Gods highlighted modes of transport preferred by deities. You didn’t make many fans, but you test-drove cool vehicles.',
      },
      {
        roll: 7,
        skills: [skillRef('Alchemy'), skillRef('Basic Science'), skillRef('Streetwise'), skillRef('Dealer')],
        narrative:
          'Skeeze and Staank host DIY Dungeon Drugs. Your memory of the appearance is mostly sparkling colors and your own heartbeat.',
      },
      {
        roll: 8,
        skills: [skillRef('Hide in Shadows'), skillRef('Stealth'), skillRef('Sleight of Hand'), skillRef('Timing')],
        narrative:
          'The Hide and Seek Dungeon show lets the audience choose what Mob hunts you. You hid the entire time and gained some notoriety.',
      },
      {
        roll: 9,
        skills: [skillRef('Detect Lies'), skillRef('Gambling'), skillRef('Sleight of Hand'), skillRef('Poker Face')],
        narrative:
          'Cosmic Crawler Card Clash is popular across the Syndicate. You came second, but you’re pretty sure the winner was cheating.',
      },
      {
        roll: 10,
        skills: [skillRef('Good First Impression'), skillRef('Performance'), skillRef('Persuasion'), skillRef('Star Power')],
        narrative:
          'You appeared on Dungeon Crawler After Hours with Odette. Your interview was cut short when a producer was mauled by a dog belonging to the next guest.',
      },
      {
        roll: 11,
        skills: [skillRef('Bow'), skillRef('Crossbow'), skillRef('Slingshot'), skillRef('Corporate Sellout')],
        narrative:
          'Crossfire interviews crawlers and weapons manufacturers. Every episode ends with the conclusion that crossbows are best for every situation.',
      },
      {
        roll: 12,
        skills: [skillRef('Cooking'), skillRef('Deception'), skillRef('Iron Stomach'), skillRef('Talented Tongue')],
        narrative:
          'Cake or Trap? showcases loot, terrain, and Mobs. Some of it is cake. You keep what you can swallow.',
      },
    ],
  },
}

export const EXPERIENCE_TABLE_KEYS = ['interactions', 'twists', 'mobs', 'places', 'traps', 'interviews'] as const

// ── Table 25: Starting Loot (p. 116) ────────────────────────
export interface StartingLootSpread {
  roll: number
  weapon: 'bronze' | 'silver' | 'gold' | 'platinum'
  armor: 'bronze' | 'silver' | 'gold' | 'platinum'
  item: 'bronze' | 'silver' | 'gold' | 'platinum'
  consumable: 'bronze' | 'silver' | 'gold' | 'platinum'
}

export const STARTING_LOOT: StartingLootSpread[] = [
  { roll: 1, weapon: 'platinum', armor: 'gold', item: 'silver', consumable: 'bronze' },
  { roll: 2, weapon: 'bronze', armor: 'platinum', item: 'gold', consumable: 'silver' },
  { roll: 3, weapon: 'silver', armor: 'bronze', item: 'platinum', consumable: 'gold' },
  { roll: 4, weapon: 'gold', armor: 'silver', item: 'bronze', consumable: 'platinum' },
]

/** p. 116: Skill ranks added at Level 10 creation. */
export const LEVEL_10_SKILL_BOOSTS = {
  primaryAttack: '2d4',
  otherSkills: '1d4',
  creationRankCap: 10,
} as const