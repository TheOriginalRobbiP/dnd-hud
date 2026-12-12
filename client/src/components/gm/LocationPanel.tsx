import { useMemo, useState } from 'react'
import type { AppState, WSMessage } from '../../types'
import { OVERCITY_SECTIONS, statBlockToMob, type OvercitySection } from '../../shared/data/overcity'

interface LocationPanelProps {
  state: AppState
  send: (msg: WSMessage) => void
}

export function LocationPanel({ state, send }: LocationPanelProps) {
  const current = (state.floor.encounter ?? {}) as { sectionName?: string; kind?: string; theme?: string }
  const [selectedName, setSelectedName] = useState<string>(current.sectionName ?? OVERCITY_SECTIONS[0]?.name ?? '')
  const [target, setTarget] = useState(state.floor.roomTarget)

  const selected = useMemo(
    () => OVERCITY_SECTIONS.find((section) => section.name === selectedName) ?? OVERCITY_SECTIONS[0],
    [selectedName],
  )

  const neighborhoods = OVERCITY_SECTIONS.filter((section) => section.kind === 'neighborhood')
  const quests = OVERCITY_SECTIONS.filter((section) => section.kind === 'quest')

  const setCurrent = () => {
    if (!selected) return
    send({
      type: 'clock_update',
      floorNumber: 3,
      neighbourhoodName: selected.name,
      roomDescription: selected.description,
      roomTarget: target,
      encounter: {
        sectionName: selected.name,
        kind: selected.kind,
        theme: selected.theme,
      },
    })
  }

  const clearCurrent = () => {
    send({
      type: 'clock_update',
      neighbourhoodName: 'The Over City',
      roomDescription: '',
      encounter: {},
    })
  }

  const spawn = (block: OvercitySection['statBlocks'][number]) => {
    send({ type: 'mob_add', mob: statBlockToMob(block, 3) })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="border border-hud-border bg-hud-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-hud text-xs text-hud-muted tracking-widest">CURRENT LOCATION</div>
          <div className="font-hud text-lg text-hud-accent">
            {current.sectionName ?? state.floor.neighbourhoodName}
          </div>
          <div className="font-hud text-xs text-hud-muted">
            FLOOR {state.floor.floorNumber} · {current.kind ? current.kind.toUpperCase() : 'OVER CITY'} · TARGET {state.floor.roomTarget}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
            TARGET
            <input
              type="number"
              value={target}
              onChange={(event) => setTarget(Number(event.target.value))}
              className="w-20 bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-1 outline-none"
            />
          </label>
          <button onClick={setCurrent} disabled={!selected} className="font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg disabled:opacity-40">
            SET CURRENT LOCATION
          </button>
          <button onClick={clearCurrent} className="font-hud text-xs border border-hud-border text-hud-muted px-3 py-2 hover:border-red-700 hover:text-red-400">
            CLEAR
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 min-h-[420px]">
        <div className="w-full lg:w-72 border border-hud-border bg-hud-panel flex flex-col overflow-hidden">
          <SectionGroup label="NEIGHBOURHOODS" sections={neighborhoods} selected={selected?.name} onSelect={setSelectedName} />
          <SectionGroup label="QUESTS" sections={quests} selected={selected?.name} onSelect={setSelectedName} />
        </div>

        <div className="flex-1 border border-hud-border bg-hud-panel p-4 flex flex-col gap-3 overflow-y-auto">
          {selected ? (
            <>
              <div>
                <div className="font-hud text-xs text-hud-muted tracking-widest">{selected.kind.toUpperCase()}</div>
                <div className="font-hud text-2xl text-hud-accent">{selected.name}</div>
                <div className="font-hud text-xs text-hud-muted mt-1">{selected.theme}</div>
              </div>

              {selected.description && (
                <p className="font-hud text-xs text-hud-muted leading-relaxed max-h-48 overflow-y-auto pr-1">
                  {selected.description}
                </p>
              )}

              <div>
                <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">
                  STAT BLOCKS · {selected.statBlocks.length}
                </div>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                  {selected.statBlocks.map((block, index) => (
                    <div key={`${block.name}-${index}`} className="border border-hud-border p-2 flex flex-col gap-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-hud text-xs text-hud-text truncate">{block.name}</div>
                          <div className="font-hud text-[0.6875rem] text-hud-muted">
                            {block.kind} · {block.type} · Lvl {block.level}
                          </div>
                        </div>
                        <button
                          onClick={() => spawn(block)}
                          className="font-hud text-[0.6875rem] border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent flex-shrink-0"
                        >
                          SPAWN
                        </button>
                      </div>
                      <div className="font-hud text-[0.6875rem] text-hud-muted">
                        HB {block.healthSlots}×{block.healthSlotValue} · DR {block.dr}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="font-hud text-xs text-hud-muted italic">No section selected.</div>
          )}
        </div>
      </div>
    </div>
  )
}

function SectionGroup({
  label,
  sections,
  selected,
  onSelect,
}: {
  label: string
  sections: OvercitySection[]
  selected?: string
  onSelect: (name: string) => void
}) {
  return (
    <div className="flex flex-col border-b border-hud-border last:border-b-0">
      <div className="font-hud text-xs text-hud-muted tracking-widest px-3 py-2 bg-hud-bg/40">{label}</div>
      <div className="flex flex-col">
        {sections.map((section) => (
          <button
            key={section.name}
            onClick={() => onSelect(section.name)}
            className={`text-left px-3 py-2 border-t border-hud-border/40 transition-colors ${
              selected === section.name ? 'bg-hud-bg text-hud-accent' : 'text-hud-muted hover:text-hud-text'
            }`}
          >
            <div className="font-hud text-xs truncate">{section.name}</div>
            <div className="font-hud text-[0.6875rem] text-hud-muted truncate">{section.theme}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
