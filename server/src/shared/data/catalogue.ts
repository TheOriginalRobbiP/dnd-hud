import racesJson from './races.generated.json'
import classesJson from './classes.generated.json'

export interface RaceEntry {
  name: string
  description: string
  prerequisites: string
  benefits: string[]
}

export interface ClassEntry {
  name: string
  classType: string
  description: string
  prerequisites: string
  benefits: string[]
}

export const RACES = racesJson as RaceEntry[]

function cleanClassType(raw: string): string {
  const cleaned = raw
    .split(/This limited|Prerequisites?:|•|Must have/i)[0]
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned
}

const CLASS_TYPE_FIXES: Record<string, string> = {
  Shieldmaiden: 'Barbarian, Fighter',
  NecroBard: 'Bard, Necromancer',
  'Compensated Anarchist': 'Rogue',
}

export const CLASSES: ClassEntry[] = (classesJson as ClassEntry[]).map((entry) => {
  const cleaned = cleanClassType(entry.classType)
  const classType = cleaned && !/^this limited|^must have/i.test(cleaned)
    ? cleaned
    : (CLASS_TYPE_FIXES[entry.name] ?? '')
  return { ...entry, classType }
})

export function findRace(name: string): RaceEntry | undefined {
  return RACES.find((race) => race.name.toLowerCase() === name.toLowerCase())
}

export function findClass(name: string): ClassEntry | undefined {
  return CLASSES.find((entry) => entry.name.toLowerCase() === name.toLowerCase())
}

export function classCategories(): string[] {
  return [...new Set(CLASSES.flatMap((entry) => entry.classType.split(',').map((part) => part.trim())))]
    .filter(Boolean)
    .sort()
}
