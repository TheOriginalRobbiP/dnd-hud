import type { Degree } from '../types.js'

export type CameraTarget = 'audience' | 'ai' | 'sponsors'

export interface CameraOutcome {
  popularity: number
  aiFavor: number
  sponsor: string
}

/**
 * Table 52: Playing to the Cameras (p. 281).
 * The crawler rolls with Disadvantage, then consults this table.
 */
export function cameraPlayOutcome(degree: Degree, target: CameraTarget): CameraOutcome {
  const table: Record<Degree, CameraOutcome> = {
    critical: {
      popularity: 2,
      aiFavor: 2,
      sponsor: 'Gold or Platinum Benefactor Box, or an interested Sponsor bids',
    },
    amazing: {
      popularity: 2,
      aiFavor: 2,
      sponsor: 'Gold or Platinum Benefactor Box, or an interested Sponsor bids',
    },
    standard: {
      popularity: 1,
      aiFavor: 1,
      sponsor: 'Bronze or Silver Benefactor Box',
    },
    nearMiss: { popularity: 0, aiFavor: 0, sponsor: 'No effect' },
    fail: {
      popularity: -1,
      aiFavor: -1,
      sponsor: 'Next Benefactor Box reduced one tier',
    },
    majorFail: {
      popularity: -2,
      aiFavor: -2,
      sponsor: 'No Benefactor Box this Floor',
    },
    criticalFail: {
      popularity: 1,
      aiFavor: 0,
      sponsor: 'Sponsor embarrassed and drops the crawler, or an interested Sponsor bids',
    },
  }

  const result = table[degree]
  if (target === 'audience') return { ...result, aiFavor: 0, sponsor: 'No effect' }
  if (target === 'ai') return { ...result, popularity: 0, sponsor: 'No effect' }
  return result
}

/** p. 280: Popularity gains and losses outside interviews. */
export const POPULARITY_GAINS = {
  perTwoHourSession: [
    'Critical Hit or Critical Fail during a fight or life-or-death Check',
    'Performed a courageous act (not just using Catcher)',
    'Came up with an original, entertaining solution that worked',
  ],
  perDay: ['Appeared on the end-of-day recap episode'],
  endOfFloor: [
    'Pet did something cute on the Floor',
    'Charisma is 5 × Floor or higher',
    'Used an original catchphrase just enough to be memorable',
  ],
} as const

export const POPULARITY_LOSSES = {
  perTwoHourSession: ['Avoided a fight', 'Was boring (hid in a saferoom for hours) or gross'],
  endOfFloor: [
    'Used a big, boring d10+ damage Attack as the primary Attack on the Floor',
    'Charisma is only 2 × Floor or lower',
    'Entered the stairwell more than 30 hours early',
    'Grinded for more than 15 of the final 30 hours before descending',
  ],
} as const

/** p. 280: Fan boxes are awarded at popularity milestones and for big daily jumps. */
export const FAN_BOX_MILESTONES = [25, 50, 100, 150, 200, 300, 500, 1000]

export function crossedFanBoxMilestone(before: number, after: number): number | null {
  const crossed = FAN_BOX_MILESTONES.find((milestone) => before < milestone && after >= milestone)
  return crossed ?? null
}

export const MAX_SPONSORS = 3

/** p. 284: Sponsors begin bidding on the Fourth Floor, one per Floor. */
export const SPONSORS_START_FLOOR = 4

/** p. 282: Top ten infractions and accomplishments. */
export const TOP_TEN_INFRACTIONS = [
  'Gained less than 3 Popularity (move down 2 if Popularity dropped)',
  'Showed weakness such as sobbing or a breakdown (move down 2)',
  'Did anything that angered viewers (GM discretion)',
  'Avoided a fight',
  'Was boring for 2 or more hours (not downtime)',
  'Descended more than 30 hours early',
  'Was placed in an administrative time-out',
] as const

export const TOP_TEN_ACCOMPLISHMENTS = [
  'Gained 6+ Popularity (move up 2 for 10+)',
  'Completed a Quest',
  'Killed a Borough Boss (move up 2 for a City Boss or higher)',
  'Gained Floor-number Levels',
  'Earned more than 5,000 × Floor gold (move up 2 for 10,000 × Floor)',
] as const

/** p. 282: Bounties by place, starting on the Fourth Floor. */
export const TOP_TEN_BOUNTIES: Record<number, number> = {
  1: 1_000_000,
  2: 500_000,
  3: 400_000,
  4: 300_000,
  5: 200_000,
  6: 100_000,
  7: 100_000,
  8: 100_000,
  9: 100_000,
  10: 100_000,
}

export function bountyForPlace(place: number, floor: number): number {
  const base = TOP_TEN_BOUNTIES[place] ?? 0
  const multiplier = Math.max(1, floor - 3)
  return base * multiplier
}
