export interface MissionBrief {
  name: string
  kind: 'neighborhood' | 'quest'
  theme: string
  premise: string
  readAloud: string
  objectives: string[]
  keyNpcs: string[]
  encounters: string[]
  clues: string[]
  rewards: string[]
  gmTips: string[]
  recommendedMobs: string[]
}

export const MISSION_BRIEFS: MissionBrief[] = [
  {
    name: 'Heavensworth',
    kind: 'neighborhood',
    theme: 'Bavarian-Styled Village in Alpine Mountains',
    premise:
      'A vertical Skyfowl village built into the mountains. The bird-folk rule from the balconies, the flightless work the lower floors, and the ruins below are full of things that crawled up after Scolopendra.',
    readAloud:
      'Rope ladders creak under your weight. Above, eagle-headed Skyfowl watch from balconies, their talons wrapped around the rails. Below, the lower streets are dark, empty, and moving.',
    objectives: [
      'Reach the market and find a guide who will speak to flightless crawlers.',
      'Earn an audience with Magistrate Alecturis or one of the village officials.',
      'Survive a night in the lower streets, where the patrols stop and the mobs come out.',
      'Find a lead on the party\'s next quest, or a safe place to rest.',
    ],
    keyNpcs: [
      'Magistrate Alecturis — distant, busy, and not impressed by crawlers.',
      'Dwarven Lift Engineer — the only reliable way up or down; wants a favour.',
      'Village Guards — professional, armed, and quick to punish trouble.',
    ],
    encounters: [
      'A Village Guard patrol checks papers and asks why the crawlers are here.',
      'A Bugaboo in the lower streets punishes anyone standing too close.',
      'City Elves militia mistake the party for looters or heretics.',
      'A Centurion Skyfowl boss holds the upper district and does not negotiate.',
    ],
    clues: [
      'Skyfowl will help flightless crawlers only if it makes them look good.',
      'The lower floors are abandoned for a reason; ask why.',
      'The lift is the key to the village; without it, the party is stuck.',
      'The guards are lawful, not evil. Bribery will backfire.',
    ],
    rewards: [
      'Safe lodging in the village.',
      'A lift token or a guide to the upper district.',
      'A Skyfowl contact who can get the party into Hangman.',
    ],
    gmTips: [
      'Open with the verticality: ladders, lifts, balconies, and long drops.',
      'Let the party earn respect. A successful CHA check or a useful favour opens doors.',
      'If the party stalls, have a guard demand papers or a merchant offer a job.',
      'Use the day/night split: the village is safe by day, the lower streets are not.',
    ],
    recommendedMobs: ['Bugaboo', 'City Elves'],
  },
  {
    name: 'Noir Town',
    kind: 'neighborhood',
    theme: 'Hard-boiled noir… in monochrome.',
    premise:
      'A district stuck in a black-and-white detective film. Everyone talks like a pulp novel, every favour has a price, and the obvious culprit is almost never the real one.',
    readAloud:
      'Rain that never quite falls. A saxophone two streets over. A neon sign buzzes in a language you almost recognise. Everyone turns to look at you like you owe them money.',
    objectives: [
      'Find the client or the case the party was hired for.',
      'Follow three clues to a suspect.',
      'Survive the ambush the culprit sends once the party gets close.',
      'Decide who to trust: the client, the cops, or the informant.',
    ],
    keyNpcs: [
      'The Songstress — knows everyone, sells nothing for free.',
      'The Effective Detective — honest, exhausted, and out of his depth.',
      'The Divider — the boss of the district; runs the rackets and the truth.',
    ],
    encounters: [
      'Beat Cops shake down the party for information.',
      'Mooks and Torpedoes enforce a debt the party did not know it had.',
      'A Gun Doll ambush in a rain-slick alley.',
      'The Divider\'s crew closes in when the party gets too close to the truth.',
    ],
    clues: [
      'A torn photograph with one face cut out.',
      'A matchbook from a club that closed years ago.',
      'A ledger with a name that should not be there.',
      'A witness who is lying, but not about the murder.',
    ],
    rewards: [
      'A favour from the Songstress or the Detective.',
      'A magic item recovered from the case.',
      'A contact who can get the party out of a future jam.',
    ],
    gmTips: [
      'Lean into the genre. Let players narrate their own noir voice-over.',
      'Prep three clues and three suspects; let the players accuse whoever they want.',
      'Call for INT checks to spot inconsistencies and CHA checks to get people talking.',
      'If the party stalls, have the culprit send an ambush. Combat is a clue too.',
    ],
    recommendedMobs: ['Mook', 'Gun Doll', 'Beat Cop'],
  },
  {
    name: 'Ruined Snowtime',
    kind: 'neighborhood',
    theme: 'A Merry Jaunt to the Countryside',
    premise:
      'A snowbound alpine village and frozen foothills. The Merry Militia is a splinter cult, the weather is lethal, and the safest place is the lodge everyone is afraid to enter.',
    readAloud:
      'Snow swallows your footprints within seconds. The wind carries a Christmas carol, badly sung. Somewhere under the drifts, something moves.',
    objectives: [
      'Cross the frozen lake or find a safer route.',
      'Reach the lodge and get warm before the cold takes a toll.',
      'Deal with the Merry Militia without freezing to death.',
      'Recover the supply cache or the militia\'s hostage.',
    ],
    keyNpcs: [
      'The Merry Militiaman — zealous, cold, and convinced the end is coming.',
      'A stranded villager — knows the safe paths and the militia\'s patrols.',
      'Big Daddy Nick — the local boss; paranoid, armed, and survivable.',
    ],
    encounters: [
      'A snow pit or thin ice trap on the fastest route.',
      'Merry Carolers who are not carolling for charity.',
      'A Goblin\' Hog or Krasue in the ruins.',
      'Big Daddy Nick\'s compound and his improvised grenades.',
    ],
    clues: [
      'The tracks vanish because the snow fills them, not because the trail is cold.',
      'The lodge is warm. That means someone is there.',
      'The militia is desperate, not evil. They can be negotiated with.',
      'The frozen lake is a shortcut and a death trap.',
    ],
    rewards: [
      'Cold-weather gear and a warm safe room.',
      'The supply cache or the militia\'s respect.',
      'A guide who knows the Over City ruins.',
    ],
    gmTips: [
      'Treat the environment as the encounter. Call for DEX checks on ice and CON checks in the cold.',
      'Make warmth and fire matter. A torch is a resource, not decoration.',
      'Give the party a clear choice: fast and dangerous, or slow and safe.',
      'If the party stalls, a patrol finds them, or the weather turns.',
    ],
    recommendedMobs: ['Merry Militiaman', 'Goblin\' Hog', 'Krasue'],
  },
  {
    name: 'The Necropolis',
    kind: 'neighborhood',
    theme: 'Post Apocalyptic Hobgoblin Necropolis',
    premise:
      'A vast graveyard animated by Scolopendra\'s attack. Hobgoblin undertakers try to reclaim their ancestral home while the dead refuse to stay buried. The three funeral families are rivals, and all of them want something.',
    readAloud:
      'Headstones lean like broken teeth. A hearse idles at the end of the street, its driver nowhere in sight. Somewhere below the ground, something scratches.',
    objectives: [
      'Reach one of the three funeral homes and secure a safe room.',
      'Recover a body, relic, or record from the Necropolis.',
      'Survive the night, when the dead rise in force.',
      'Choose a funeral family to help — or play them against each other.',
    ],
    keyNpcs: [
      'Hobgoblin Mortuary Assistants — professional, tired, and surprisingly kind.',
      'Dr. Bartleby Boltcrank — mad scientist, keeps the dead down for a price.',
      'Thursday Aldgrave — elegant, ruthless, and the best-dressed undertaker in the district.',
    ],
    encounters: [
      'Shambling Berserkers are slow by day and terrifying by night.',
      'Ruin Flockers swarm anyone isolated from the party.',
      'A Hobgoblin Undertaker mistakes the party for body snatchers.',
      'The Dispenser is a neighborhood boss and should not be a fair fight.',
    ],
    clues: [
      'The dead rise at night. The funeral homes are warded.',
      'The three families hate each other more than they hate the party.',
      'A body the party needs is in the wrong funeral home.',
      'The Dispenser is feeding the undead. Cut off the source, not the soldiers.',
    ],
    rewards: [
      'A funeral home as a safe room.',
      'A relic or record the party came for.',
      'A favour from one of the three families.',
    ],
    gmTips: [
      'Telegraph the day/night difference before the party commits.',
      'Let the party choose a family. Each one offers a different kind of help.',
      'Use the safe rooms as breathing space, not a trap.',
      'If the party stalls, a funeral procession arrives with a job.',
    ],
    recommendedMobs: ['Shambling Berserker', 'Ruin Flocker', 'Hobgoblin Mortuary Assistant'],
  },
  {
    name: 'Hate High',
    kind: 'quest',
    theme: 'High School: Weirder than remembered and run by a crazed yeti.',
    premise:
      'A twisted high school ruled by a yeti principal and divided into cliques. The crawlers have to get in, survive the social order, and find a way out before the bell rings for the last time.',
    readAloud:
      'The bell rings. Every head turns to look at you. The principal is eight feet tall, covered in fur, and wearing a letterman jacket that was clearly not made for him.',
    objectives: [
      'Get enrolled or sneak in without being sent to detention.',
      'Survive the clique politics and find out who runs the school.',
      'Discover the yeti\'s weakness or the key to the trophy case.',
      'Escape before the final bell — or take over the school.',
    ],
    keyNpcs: [
      'Yakov — the yeti principal; a bully, not a mastermind.',
      'The Teen Bully — the social gatekeeper; knows where everything is.',
      'The Student Body — a mob that acts like one organism.',
    ],
    encounters: [
      'Cool Kids and Sporto Teen Wolves enforce the social order.',
      'A Non-Sparkly Vampire runs the drama club and the black market.',
      'The Student Body blocks the corridor as a single crowd.',
      'Yakov himself, if the party pushes too hard.',
    ],
    clues: [
      'The trophy case holds a key, a weapon, or both.',
      'The PA system is the yeti\'s weakness. He hates feedback.',
      'The cliques hate each other more than they hate the party.',
      'Detention is a holding cell, not a punishment.',
    ],
    rewards: [
      'A legendary item from the trophy case.',
      'A level for surviving the school.',
      'A way out that does not involve the front door.',
    ],
    gmTips: [
      'Run it like a teen comedy. Let CHA checks solve problems before fists do.',
      'Give each clique one want and one secret.',
      'The yeti is a bully. He can be humiliated, distracted, or bribed.',
      'If the party stalls, the bell rings and the hall fills with students.',
    ],
    recommendedMobs: ['Cool Kid', 'Sporto Teen Wolf', 'Non-Sparkly Vampire'],
  },
  {
    name: 'Most Fowl Murder',
    kind: 'quest',
    theme: 'Murder Mystery for the Birds',
    premise:
      'A Skyfowl murder mystery. A shapeshifter called the Fowl Player is killing Skyfowl who do not match his idea of what a Skyfowl should be. The party has to solve the murders before the next body drops.',
    readAloud:
      'A black-clad Skyfowl screams over a body. The crowd turns to you. "Crawlers. Of course. Try not to make it worse."',
    objectives: [
      'Examine the body and secure the scene.',
      'Interview three suspects and compare their stories.',
      'Identify the shapeshifter before the next murder.',
      'Choose whether to expose the killer, bargain with him, or let him go.',
    ],
    keyNpcs: [
      'Mayor Mordhau — distracted, scholarly, and not as helpless as he looks.',
      'Dorian — the mayor\'s City Elf valet; knows more than he says.',
      'Headhunter Harriet — a Skyfowl investigator with a very long tongue.',
      'The Fowl Player — charming, patient, and wearing someone else\'s face.',
    ],
    encounters: [
      'Elven Enforcers secure the scene and do not want help.',
      'Hangman\'s Hawks investigate in their own, lethal way.',
      'The Fowl Player sends an ambush once the party gets close.',
      'Crowlumbo, the Elite, arrives to make everything worse.',
    ],
    clues: [
      'One suspect remembers a detail that could not have been seen from where they stood.',
      'A missing feather turns up in the wrong place.',
      'The body was moved. The killer wanted it found.',
      'The Fowl Player is always the most helpful person in the room.',
    ],
    rewards: [
      'A Skyfowl favour and a contact in Hangman.',
      'A magic item recovered from the killer.',
      'A level for solving the case.',
    ],
    gmTips: [
      'Prep three clues and three suspects. Let the players accuse whoever they want.',
      'The shapeshifter should be charming, useful, and slightly too helpful.',
      'Do not hide the clues behind a single roll. Put them in plain sight.',
      'If the party stalls, another body drops.',
    ],
    recommendedMobs: ['Elven Enforcer', 'Peregrin Perch Prowlers', 'Hangman\'s Hawks'],
  },
  {
    name: 'A Shelf on an Elf',
    kind: 'quest',
    theme: 'Soul crystals, missing marbles, and a very angry elf.',
    premise:
      'Keeble lost three soul crystals — blue, red, and green — and the whole Over City wants them. The party has to find the marbles, survive the people who want them, and decide who to trust.',
    readAloud:
      'Three marbles. One governor. A lake that should not be blue. And a very angry elf who is already reaching for a weapon.',
    objectives: [
      'Find the blue crystal at the lake.',
      'Find the red crystal in the ruins.',
      'Find the green crystal in the market.',
      'Decide who gets the crystals: Keeble, the party, or someone else.',
    ],
    keyNpcs: [
      'Keeble — the governor; charming, dangerous, and not entirely himself.',
      'Gazal Furse — a High Elf pickpocket and revolutionary.',
      'Helga Elfcrusher — a cyborg mechanic who can fix or break anything.',
      'Kaylee Car — a crawler with a legendary weapon and a missing crystal.',
    ],
    encounters: [
      'Scolopendrini guard the ruins and hate the cold.',
      'City Elves and Night Rays patrol the market and the lake.',
      'Kibril Atheras Darkoak — the quest boss — uses the crystals against the party.',
      'Kaylee Car can be an ally, a rival, or a complication.',
    ],
    clues: [
      'Blue coral pollen lets a crawler hold their breath ten times longer.',
      'Each crystal tempts its bearer with a different drawback.',
      'The crystals are drawn to each other.',
      'Everyone who wants the crystals has a different reason.',
    ],
    rewards: [
      'A soul crystal and its power.',
      'A level for completing the quest.',
      'A powerful ally — or a powerful enemy.',
    ],
    gmTips: [
      'Make each crystal a mini-dungeon with one obstacle and one choice.',
      'Use the crystals\' drawbacks. Power should cost something.',
      'Let the party choose who to trust. There is no clean answer.',
      'If the party stalls, a rival arrives for the same crystal.',
    ],
    recommendedMobs: ['City Elf', 'Night Ray', 'Scolopendrini'],
  },
  {
    name: 'The Show Must Go On',
    kind: 'quest',
    theme: 'A bloody, moldy nightmare carnival.',
    premise:
      'Grimaldi\'s Traveling Circus is anchored in place by Scolopendra\'s curse. The ringmaster is a Pestiferous Vine, the performers are infected, and the audience is still watching. The party has to break the seal or survive the show.',
    readAloud:
      'The calliope plays a song you almost remember. The clowns are crying. The giraffes are wrong. The big top is full, and every seat is turned toward you.',
    objectives: [
      'Enter the circus and find the big top.',
      'Learn how the seal works and who can break it.',
      'Decide whether to fight Grimaldi, poison him, or free Signet.',
      'Survive the final performance.',
    ],
    keyNpcs: [
      'Ringmaster Grimaldi — a Pestiferous Vine; protective, patient, and not to be fought head-on.',
      'Tsarina Signet — the tattooed ringmistress; Grimaldi\'s weakness and his love.',
      'Apollon the Mighty — the infected strongman; serves the vines.',
      'Heather the Bear — a performer who wants out.',
    ],
    encounters: [
      'Former Circus Lemurs ambush from the tents.',
      'Fat Clowns and Mold Lions block the midway.',
      'Giraffes carry riders through the crowd.',
      'Grimaldi himself — a City Boss — should be a plan, not a straight fight.',
    ],
    clues: [
      'Poison is the safest way to hurt Grimaldi.',
      'Mentioning Signet makes him hesitate.',
      'The seal can be broken from outside the circus grounds.',
      'Heather can be persuaded to help if the party offers a way out.',
    ],
    rewards: [
      'A legendary item from the big top.',
      'A level for breaking the circus.',
      'The gratitude — or the curse — of the survivors.',
    ],
    gmTips: [
      'Describe the carnival in sensory detail: greasepaint, rot, calliope music, wet straw.',
      'Give the party a plan before the boss. The circus is a puzzle box.',
      'Do not let them 1v1 Grimaldi. Poison, fire, and Signet are the answers.',
      'If the party stalls, the show starts and the crowd turns.',
    ],
    recommendedMobs: ['Former Circus Lemur', 'Fat Clown', 'Mold Lion'],
  },
]

export function missionBrief(name: string): MissionBrief | undefined {
  return MISSION_BRIEFS.find((brief) => brief.name === name)
}
