import { useMemo, useState } from 'react'
import type { AppState, WSMessage } from '../../types'
import { MISSION_BRIEFS, type MissionBrief } from '../../data/missionBriefs'
import { OVERCITY_SECTIONS, statBlockToMob } from '../../shared/data/overcity'

interface MissionPanelProps {
  state: AppState
  send: (msg: WSMessage) => void
}

export function MissionPanel({ state, send }: MissionPanelProps) {
  const current = (state.floor.encounter ?? {}) as { sectionName?: string; mission?: string }
  const [selectedName, setSelectedName] = useState(current.mission ?? current.sectionName ?? MISSION_BRIEFS[0]?.name ?? '')
  const [spawned, setSpawned] = useState<string[]>([])

  const brief = useMemo(
    () => MISSION_BRIEFS.find((entry) => entry.name === selectedName) ?? MISSION_BRIEFS[0],
    [selectedName],
  )
  const section = useMemo(
    () => OVERCITY_SECTIONS.find((entry) => entry.name === brief?.name),
    [brief?.name],
  )

  const neighborhoods = MISSION_BRIEFS.filter((entry) => entry.kind === 'neighborhood')
  const quests = MISSION_BRIEFS.filter((entry) => entry.kind === 'quest')

  const setCurrent = () => {
    if (!brief) return
    send({
      type: 'clock_update',
      floorNumber: 3,
      neighbourhoodName: brief.name,
      roomDescription: brief.premise,
      encounter: {
        sectionName: brief.name,
        kind: brief.kind,
        theme: brief.theme,
        mission: brief.name,
      },
    })
  }

  const spawnRecommended = () => {
    if (!brief || !section) return
    const names = brief.recommendedMobs.slice(0, 4)
    const mobs = names
      .map((name) => section.statBlocks.find((entry) => entry.name === name))
      .filter((block): block is NonNullable<typeof block> => Boolean(block))
      .map((block) => statBlockToMob(block, 3))
    if (mobs.length > 0) send({ type: 'mobs_add', mobs })
    setSpawned(names)
  }

  const spawnBlock = (name: string) => {
    if (!section) return
    const block = section.statBlocks.find((entry) => entry.name === name)
    if (block) send({ type: 'mob_add', mob: statBlockToMob(block, 3) })
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 min-h-[520px]">
      <div className="w-full lg:w-64 border border-hud-border bg-hud-panel flex flex-col overflow-hidden">
        <BriefGroup label="NEIGHBOURHOODS" entries={neighborhoods} selected={brief?.name} onSelect={setSelectedName} />
        <BriefGroup label="QUESTS" entries={quests} selected={brief?.name} onSelect={setSelectedName} />
      </div>

      <div className="flex-1 border border-hud-border bg-hud-panel p-4 flex flex-col gap-4 overflow-y-auto">
        {brief ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-hud text-xs text-hud-muted tracking-widest">{brief.kind.toUpperCase()}</div>
                <div className="font-hud text-2xl text-hud-accent">{brief.name}</div>
                <div className="font-hud text-xs text-hud-muted">{brief.theme}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={setCurrent} className="font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg">
                  SET AS CURRENT MISSION
                </button>
                <button onClick={spawnRecommended} className="font-hud text-xs border border-red-800 text-red-400 px-3 py-2 hover:bg-red-950/30">
                  START ENCOUNTER
                </button>
              </div>
            </div>

            <BriefBlock title="THE PITCH" body={brief.premise} />
            <BriefBlock title="READ ALOUD" body={brief.readAloud} accent />
            <BriefList title="OBJECTIVES" items={brief.objectives} />
            <BriefList title="KEY NPCS" items={brief.keyNpcs} />
            <BriefList title="ENCOUNTERS" items={brief.encounters} />
            <BriefList title="CLUES" items={brief.clues} />
            <BriefList title="REWARDS" items={brief.rewards} />

            <div className="border border-yellow-900/60 bg-yellow-950/10 p-3">
              <div className="font-hud text-xs text-yellow-400 tracking-widest mb-2">NEW GM TIPS</div>
              <ul className="list-disc pl-4 flex flex-col gap-1">
                {brief.gmTips.map((tip) => (
                  <li key={tip} className="font-hud text-[0.8125rem] text-hud-muted">{tip}</li>
                ))}
              </ul>
            </div>

            <div className="border border-hud-border p-3">
              <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">QUICK RULES</div>
              <div className="font-hud text-[0.8125rem] text-hud-muted grid grid-cols-1 md:grid-cols-2 gap-1">
                <span>Stat Check: 10 + Floor</span>
                <span>Unopposed Skill: 10 + (Floor × 2)</span>
                <span>Opposed Skill: 10 + antagonist Mod + Floor</span>
                <span>Mob Evade: 10 + Dex Mod + Floor</span>
                <span>Roll: d20 + Stat Mod + Skill Rank</span>
                <span>2 actions per round</span>
              </div>
            </div>

            <div>
              <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">
                STAT BLOCKS · {section?.statBlocks.length ?? 0}
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                {(section?.statBlocks ?? []).map((block, index) => (
                  <div key={`${block.name}-${index}`} className="border border-hud-border p-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-hud text-xs text-hud-text truncate">{block.name}</div>
                      <div className="font-hud text-[0.6875rem] text-hud-muted">
                        {block.kind} · {block.type} · Lvl {block.level} · HB {block.healthSlots}×{block.healthSlotValue} · DR {block.dr}
                      </div>
                    </div>
                    <button onClick={() => spawnBlock(block.name)} className="font-hud text-[0.6875rem] border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent flex-shrink-0">
                      SPAWN
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {spawned.length > 0 && (
              <div className="font-hud text-xs text-green-400">
                Spawned: {spawned.join(', ')}. Open the COMBAT tab to roll initiative.
              </div>
            )}
          </>
        ) : (
          <div className="font-hud text-xs text-hud-muted italic">No mission selected.</div>
        )}
      </div>
    </div>
  )
}

function BriefGroup({
  label,
  entries,
  selected,
  onSelect,
}: {
  label: string
  entries: MissionBrief[]
  selected?: string
  onSelect: (name: string) => void
}) {
  return (
    <div className="flex flex-col border-b border-hud-border last:border-b-0">
      <div className="font-hud text-xs text-hud-muted tracking-widest px-3 py-2 bg-hud-bg/40">{label}</div>
      {entries.map((entry) => (
        <button
          key={entry.name}
          onClick={() => onSelect(entry.name)}
          className={`text-left px-3 py-2 border-t border-hud-border/40 transition-colors ${
            selected === entry.name ? 'bg-hud-bg text-hud-accent' : 'text-hud-muted hover:text-hud-text'
          }`}
        >
          <div className="font-hud text-xs truncate">{entry.name}</div>
          <div className="font-hud text-[0.6875rem] text-hud-muted truncate">{entry.theme}</div>
        </button>
      ))}
    </div>
  )
}

function BriefBlock({ title, body, accent }: { title: string; body: string; accent?: boolean }) {
  return (
    <div>
      <div className="font-hud text-xs text-hud-muted tracking-widest mb-1">{title}</div>
      <p className={`font-hud text-xs leading-relaxed ${accent ? 'text-hud-accent italic' : 'text-hud-muted'}`}>{body}</p>
    </div>
  )
}

function BriefList({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className="font-hud text-xs text-hud-muted tracking-widest mb-1">{title}</div>
      <ul className="list-disc pl-4 flex flex-col gap-1">
        {items.map((item) => (
          <li key={item} className="font-hud text-[0.8125rem] text-hud-muted">{item}</li>
        ))}
      </ul>
    </div>
  )
}
