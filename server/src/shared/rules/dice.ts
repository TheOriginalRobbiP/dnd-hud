export interface DiceRoll {
  formula: string
  rolls: number[]
  modifier: number
  total: number
}

/**
 * Roll a simple NdS+M formula. Count and sides are clamped to sane bounds so
 * a malformed condition cannot hang the server.
 */
export function rollDice(formula: string, modifier = 0): DiceRoll {
  const trimmed = formula.trim()

  if (/^\d+$/.test(trimmed)) {
    const flat = Number(trimmed) + modifier
    return { formula, rolls: [], modifier, total: flat }
  }

  const match = /^(\d{1,3})d(\d{1,4})(?:([+-])(\d{1,3}))?$/i.exec(trimmed)
  if (!match) throw new Error(`Invalid dice formula: ${formula}`)

  const count = Math.max(1, Math.min(100, Number(match[1])))
  const sides = Math.max(2, Math.min(1000, Number(match[2])))
  const sign = match[3] === '-' ? -1 : 1
  const parsedModifier = Number(match[4] ?? 0) * sign
  const rolls = Array.from({ length: count }, () => 1 + Math.floor(Math.random() * sides))
  const total = rolls.reduce((sum, roll) => sum + roll, 0) + parsedModifier + modifier

  return {
    formula,
    rolls,
    modifier: parsedModifier + modifier,
    total,
  }
}
