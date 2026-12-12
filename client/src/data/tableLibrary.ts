import type { Achievement, LootTier, Sponsor } from '../types'

export interface AchievementTemplate {
  name: string
  description: string
  tier: LootTier
  reward?: string
}

export interface SponsorTemplate {
  name: string
  description: string
  benefit: string
}

/**
 * Table-ready award library. These are DCC-flavoured achievements and sponsor
 * deals the GM can hand out without typing everything by hand. They are table
 * aids, not a reprint of any published achievement list.
 */

export const ACHIEVEMENT_LIBRARY: AchievementTemplate[] = [
  // Bronze — early crawl milestones
  {
    name: 'First Blood',
    description: 'Killed a mob on the crawl. The audience noticed.',
    tier: 'bronze',
    reward: '+1 Popularity',
  },
  {
    name: 'Not Today',
    description: 'Survived a fight with a single Health Bar slot remaining.',
    tier: 'bronze',
    reward: '+1 Popularity',
  },
  {
    name: 'Loot Goblin',
    description: 'Opened your first loot box on the crawl.',
    tier: 'bronze',
  },
  {
    name: 'Team Player',
    description: 'Aided another crawler in a way that changed the outcome.',
    tier: 'bronze',
    reward: '+1 Popularity',
  },
  {
    name: 'Say My Name',
    description: 'Got your crawler name chanted by the audience.',
    tier: 'bronze',
    reward: '+2 Popularity',
  },
  {
    name: 'Safe Room Regular',
    description: 'Used a Safe Room to avoid a fight you had no business winning.',
    tier: 'bronze',
  },
  {
    name: 'Well Read',
    description: 'Used a rule correctly that the GM had to look up.',
    tier: 'bronze',
  },
  {
    name: 'Critical Thinker',
    description: 'Solved a room without violence.',
    tier: 'bronze',
    reward: '+1 Popularity',
  },

  // Silver — notable moments
  {
    name: 'Boss Slayer',
    description: 'Took down a Boss-class mob.',
    tier: 'silver',
    reward: 'Bonus loot roll',
  },
  {
    name: 'Against the Odds',
    description: 'Succeeded on a check with a target 5 or more above your roll needed.',
    tier: 'silver',
    reward: '+2 Popularity',
  },
  {
    name: 'Crowd Favorite',
    description: 'Reached 25 Popularity.',
    tier: 'silver',
    reward: '+2 Popularity',
  },
  {
    name: 'Professional Courtesy',
    description: 'Spared an NPC that could have been killed for loot.',
    tier: 'silver',
  },
  {
    name: 'Trap Sense',
    description: 'Detected and disarmed a trap before it went off.',
    tier: 'silver',
    reward: '+1 Popularity',
  },
  {
    name: 'Field Medic',
    description: 'Brought a downed crawler back from dying.',
    tier: 'silver',
    reward: '+2 Popularity',
  },
  {
    name: 'Big Spender',
    description: 'Spent a major haul on gear instead of hoarding it.',
    tier: 'silver',
  },
  {
    name: 'Showmanship',
    description: 'Described a kill well enough that the table applauded.',
    tier: 'silver',
    reward: '+2 Popularity',
  },

  // Gold — standout performances
  {
    name: 'Floor Champion',
    description: 'Completed a floor with the party intact.',
    tier: 'gold',
    reward: 'Gold box',
  },
  {
    name: 'Untouchable',
    description: 'Cleared an encounter without taking a single point of Health Bar damage.',
    tier: 'gold',
    reward: '+3 Popularity',
  },
  {
    name: 'The Long Game',
    description: 'Pulled off a plan that took three or more rounds to set up.',
    tier: 'gold',
    reward: '+3 Popularity',
  },
  {
    name: 'Sponsor Magnet',
    description: 'Attracted a sponsor through sheer audience appeal.',
    tier: 'gold',
    reward: 'Benefactor box',
  },
  {
    name: 'Dungeon Cartographer',
    description: 'Mapped a section the party would otherwise have stumbled through blind.',
    tier: 'gold',
  },
  {
    name: 'One Crawler Army',
    description: 'Won a fight while every other crawler was down.',
    tier: 'gold',
    reward: '+3 Popularity',
  },
  {
    name: 'Deal Maker',
    description: 'Negotiated a deal with a mob, NPC, or sponsor and came out ahead.',
    tier: 'gold',
  },

  // Platinum — legendary table moments
  {
    name: 'The Audience Is Yours',
    description: 'Reached 50 Popularity. The cameras follow you now.',
    tier: 'platinum',
    reward: '+5 Popularity',
  },
  {
    name: 'No Hit Run',
    description: 'Cleared an entire floor without losing a Health Bar slot.',
    tier: 'platinum',
    reward: 'Platinum box',
  },
  {
    name: 'Impossible Shot',
    description: 'Succeeded on a check the GM openly said you should not attempt.',
    tier: 'platinum',
    reward: '+5 Popularity',
  },
  {
    name: 'Kingmaker',
    description: 'Saved another crawler in a way that decided the floor.',
    tier: 'platinum',
    reward: '+5 Popularity',
  },
  {
    name: 'System Breaker',
    description: 'Used a rule or item in a way that made the GM pause and laugh.',
    tier: 'platinum',
    reward: '+5 Popularity',
  },

  // Legendary — crawl-defining
  {
    name: 'The Crawl Remembers',
    description: 'A moment the table will retell for years.',
    tier: 'legendary',
    reward: 'Legendary box',
  },
  {
    name: 'Unbroken',
    description: 'Survived a floor that killed at least one other crawler.',
    tier: 'legendary',
    reward: '+8 Popularity',
  },
  {
    name: 'Main Character Energy',
    description: 'The session recap reads like your character sheet.',
    tier: 'legendary',
    reward: '+8 Popularity',
  },
  {
    name: 'Syndicate Notice',
    description: 'Caught the attention of the Syndicate itself.',
    tier: 'legendary',
    reward: 'Sponsor deal',
  },

  // Celestial — once-in-a-campaign
  {
    name: 'Crawl Legend',
    description: 'Reached 100 Popularity. Your name is a brand.',
    tier: 'celestial',
    reward: 'Celestial box',
  },
  {
    name: 'Death Cheater',
    description: 'Came back from a death the table had already accepted.',
    tier: 'celestial',
    reward: '+10 Popularity',
  },
  {
    name: 'The Showstopper',
    description: 'Ended a floor in a way that made the display feed go quiet.',
    tier: 'celestial',
    reward: 'Celestial box',
  },
]

export const SPONSOR_LIBRARY: SponsorTemplate[] = [
  {
    name: 'Borant Corporation',
    description: 'The production company behind the crawl. They own the cameras, the floors, and most of the fine print.',
    benefit: 'Benefactor box on floor entry; occasional rule clarification from the System.',
  },
  {
    name: 'Club Vanquisher',
    description: 'A dungeon guild with a taste for loud crawlers and louder merchandise.',
    benefit: 'Discounted weapons and armour; guild contacts on later floors.',
  },
  {
    name: 'The Syndicate',
    description: 'Interested parties from outside the dungeon who value a good return on a crawler.',
    benefit: 'Access to Syndicate lawyers and better exit-deal terms.',
  },
  {
    name: 'Krakaren Solutions',
    description: 'A logistics sponsor that specialises in moving things through places things should not go.',
    benefit: 'One free utility item per floor.',
  },
  {
    name: 'Stellar Snacks',
    description: 'A snack conglomerate that will put your face on a bag if you survive long enough.',
    benefit: '+1 Popularity whenever the crawler eats on camera.',
  },
  {
    name: 'Nexus Armory',
    description: 'Weapons for the discerning crawler who has already broken their first three.',
    benefit: 'One weapon repair or upgrade discount per floor.',
  },
  {
    name: 'The Gilded Page',
    description: 'A publishing house documenting the crawl in real time. They love a good quote.',
    benefit: '+2 Popularity for a memorable line in the session log.',
  },
  {
    name: 'Hollowpoint Insurance',
    description: 'They will absolutely pay out. Eventually. Probably. Read the clause.',
    benefit: 'One resurrection discount per campaign.',
  },
  {
    name: 'Moonlight Media',
    description: 'A PR firm that can make even a disastrous floor look intentional.',
    benefit: 'Once per session, reroll a bad Popularity result.',
  },
  {
    name: 'The Crawl Watchers',
    description: 'An anonymous collective of fans who bet on underdogs.',
    benefit: 'A Benefactor box after a standout underdog win.',
  },
  {
    name: 'Ironjaw Salvage',
    description: 'Scavengers who strip the dungeon between floors and sell it back to the crawlers.',
    benefit: 'Better salvage value on broken gear.',
  },
  {
    name: 'Aurora Biotech',
    description: 'Healing, performance, and a waiver you should definitely read.',
    benefit: 'One free healing consumable per floor.',
  },
]

export function buildAchievement(template: AchievementTemplate): Achievement {
  return {
    id: crypto.randomUUID(),
    name: template.name,
    description: template.description,
    tier: template.tier,
    reward: template.reward,
    unlockedAt: Date.now(),
    isNew: true,
  }
}

export function buildSponsor(template: SponsorTemplate): Sponsor {
  return {
    id: crypto.randomUUID(),
    name: template.name,
    description: template.description,
    benefit: template.benefit,
    isActive: true,
  }
}
