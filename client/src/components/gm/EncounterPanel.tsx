import type { Character, FloorState, WSMessage } from '../../types'

interface EncounterState {
  active: boolean
  round: number
  phase: 'declaration' | 'reaction' | 'resolution' | 'action' | 'cleanup'
  actions: Record<string, number>
  notes: string
}

const PHASES: EncounterState['phase'][] = ['declaration', 'reaction', 'resolution', 'action', 'cleanup']

const PHASE_LABELS: Record<EncounterState['phase'], string> = {
  declaration: 'MOB DECLARATION',
  reaction: 'CRAWLER REACTION',
  resolution: 'MOB RESOLUTION',
  action: 'CRAWLER ACTIONS',
  cleanup: 'CLEAN UP',
}

interface EncounterPanelProps {
  floor: FloorState
  characters: Character[]
  send: (msg: WSMessage) => void
}

export function EncounterPanel({ floor, characters, send }: EncounterPanelProps) {
  const raw = (floor.encounter ?? {}) as Partial<EncounterState>
  const encounter: EncounterState = {
    active: raw.active ?? false,
    round: raw.round ?? 1,
    phase: raw.phase ?? 'declaration',
    actions: raw.actions ?? {},
    notes: raw.notes ?? '',
  }

  const update = (patch: Partial<EncounterState>) => {
    send({ type: 'encounter_update', encounter: { ...encounter, ...patch } })
  }

  const start = () => {
    const actions: Record<string, number> = {}
    for (const character of characters) actions[character.id] = 2
    update({ active: true, round: 1, phase: 'declaration', actions, notes: '' })
  }

  const nextPhase = () => {
    const index = PHASES.indexOf(encounter.phase)
    const next = PHASES[(index + 1) % PHASES.length]
    if (next === 'declaration') {
      const actions: Record<string, number> = {}
      for (const character of characters) actions[character.id] = 2
      update({ phase: next, round: encounter.round + 1, actions })
    } else {
      update({ phase: next })
    }
  }

  const spendAction = (charId: string, delta: number) => {
    update({ actions: { ...encounter.actions, [charId]: Math.max(0, Math.min(2, (encounter.actions[charId] ?? 2) + delta)) } })
  }

  if (!encounter.active) {
    return (
      <div className="border-b border-hud-border bg-hud-panel px-4 py-2 flex items-center gap-3">
        <span className="font-hud text-xs text-hud-muted tracking-wider">ENCOUNTER</span>
        <span className="font-hud text-xs text-hud-muted italic">No active encounter.</span>
        <button onClick={start} className="ml-auto font-hud text-xs border border-red-800 text-red-400 px-3 py-1 hover:bg-red-950 transition-colors">
          START ENCOUNTER
        </button>
      </div>
    )
  }

  return (
    <div className="border-b border-hud-border bg-hud-panel px-4 py-2 flex flex-col gap-2">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="font-hud text-xs text-hud-muted tracking-wider">ROUND {encounter.round}</span>
        <span className="font-hud text-xs text-hud-accent border border-hud-accent px-2 py-0.5">{PHASE_LABELS[encounter.phase]}</span>
        <button onClick={nextPhase} className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent transition-colors">
          NEXT PHASE →
        </button>
        <button onClick={() => update({ active: false })} className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-red-600 hover:text-red-400 transition-colors ml-auto">
          END
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {characters.map((character) => {
          const actions = encounter.actions[character.id] ?? 2
          return (
            <div key={character.id} className="border border-hud-border px-2 py-1 flex items-center gap-2">
              <span className="font-hud text-xs text-hud-text">{character.crawlerName}</span>
              <div className="flex gap-1">
                {[1, 2].map((index) => (
                  <div key={index} className={`w-3 h-3 border ${index <= actions ? 'bg-hud-accent border-hud-accent' : 'border-hud-border'}`} />
                ))}
              </div>
              <button onClick={() => spendAction(character.id, -1)} className="font-hud text-xs text-hud-muted hover:text-red-400">−</button>
              <button onClick={() => spendAction(character.id, 1)} className="font-hud text-xs text-hud-muted hover:text-green-400">+</button>
            </div>
          )
        })}
      </div>

      <input
        value={encounter.notes}
        onChange={(event) => update({ notes: event.target.value })}
        placeholder="Declare mob actions, targets, and attacks..."
        className="w-full bg-hud-bg border border-hud-border text-hud-text font-hud text-xs px-2 py-1 focus:border-hud-accent outline-none"
      />
    </div>
  )
}
