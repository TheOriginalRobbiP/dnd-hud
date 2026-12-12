import { useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { AppState, WSMessage } from '../../types'
import { MISSION_BRIEFS, type MissionBrief } from '../../data/missionBriefs'
import { missionDossier, type MissionDossier, type DossierScene } from '../../data/missionDossiers'
import { OVERCITY_SECTIONS, statBlockToMob } from '../../shared/data/overcity'

interface MissionPanelProps {
  state: AppState
  send: (msg: WSMessage) => void
  onBuildEncounter?: (scene: DossierScene) => void
}

export function MissionPanel({ state, send, onBuildEncounter }: MissionPanelProps) {
  const current = (state.floor.encounter ?? {}) as { sectionName?: string; mission?: string }
  const [selectedName, setSelectedName] = useState(current.mission ?? current.sectionName ?? MISSION_BRIEFS[0]?.name ?? '')
  const [spawned, setSpawned] = useState<string[]>([])

  const brief = useMemo(
    () => MISSION_BRIEFS.find((entry) => entry.name === selectedName) ?? MISSION_BRIEFS[0],
    [selectedName],
  )
  const dossier = brief ? missionDossier(brief.name) : undefined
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
                {dossier && (
                  <div className="font-hud text-xs text-cyan-400 mt-1">
                    FULL DOSSIER · {dossier.pageRef}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={setCurrent} className="font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg">
                  SET AS CURRENT MISSION
                </button>
                <button onClick={spawnRecommended} className="font-hud text-xs border border-red-800 text-red-400 px-3 py-2 hover:bg-red-950/30">
                  {dossier ? 'SPAWN RECOMMENDED MOBS' : 'START ENCOUNTER'}
                </button>
              </div>
            </div>

            {dossier ? (
              <DossierView dossier={dossier} onBuildEncounter={onBuildEncounter} />
            ) : (
              <>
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
              </>
            )}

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

// ── Full mission dossier ──────────────────────────────────────
function DossierSection({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="border border-hud-border bg-hud-bg/30 p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <div className="font-hud text-xs text-hud-accent tracking-widest">{title}</div>
        {hint && <div className="font-sans text-xs text-hud-muted">{hint}</div>}
      </div>
      {children}
    </section>
  )
}

function DossierView({
  dossier,
  onBuildEncounter,
}: {
  dossier: MissionDossier
  onBuildEncounter?: (scene: DossierScene) => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="border border-cyan-900 bg-cyan-950/10 p-3">
        <div className="font-hud text-xs text-cyan-400 tracking-widest">SOURCE DOSSIER</div>
        <div className="font-sans text-sm text-hud-muted mt-1">
          {dossier.source} · {dossier.pageRef}. Summarised for the table; short quotes are from the source.
        </div>
      </div>

      <DossierSection title="OVERVIEW">
        <p className="font-sans text-sm text-hud-muted leading-relaxed">{dossier.overview}</p>
      </DossierSection>

      <DossierSection title="FACTIONS">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {dossier.factions.map((faction) => (
            <div key={faction.name} className="border border-hud-border/60 p-2">
              <div className="font-hud text-sm text-hud-text">{faction.name}</div>
              <div className="font-sans text-sm text-hud-muted mt-1 leading-relaxed">{faction.description}</div>
            </div>
          ))}
        </div>
      </DossierSection>

      <DossierSection title="KEY LOCATIONS">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {dossier.locations.map((location) => (
            <div key={location.name} className="border border-hud-border/60 p-2">
              <div className="font-hud text-sm text-hud-text">{location.name}</div>
              <div className="font-sans text-sm text-hud-muted mt-1 leading-relaxed">{location.description}</div>
              <ul className="list-disc pl-4 mt-1 flex flex-col gap-0.5">
                {location.hooks.map((hook) => (
                  <li key={hook} className="font-sans text-xs text-hud-muted">{hook}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DossierSection>

      <DossierSection title="NPCS">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {dossier.npcs.map((npc) => (
            <div key={npc.name} className="border border-hud-border/60 p-2">
              <div className="font-hud text-sm text-hud-text">{npc.name}</div>
              <div className="font-sans text-xs text-hud-accent mt-0.5">{npc.role}</div>
              <div className="font-sans text-xs text-hud-muted mt-1"><span className="text-hud-text">Wants:</span> {npc.want}</div>
              <div className="font-sans text-xs text-hud-muted"><span className="text-hud-text">Secret:</span> {npc.secret}</div>
            </div>
          ))}
        </div>
      </DossierSection>

      <DossierSection
        title="SCENE SPINE"
        hint="Skip, reorder, or replace scenes"
      >
        <div className="flex flex-col gap-2">
          {dossier.scenes.map((scene, index) => {
            const count = scene.encounter?.mobs.reduce((sum, mob) => sum + mob.count, 0) ?? 0
            return (
              <div key={scene.title} className="border border-hud-border/60 p-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-hud text-sm text-hud-text">
                      <span className="text-hud-accent">Scene {index + 1}:</span> {scene.title}
                    </div>
                    <div className="font-sans text-xs text-hud-muted">{scene.location}</div>
                  </div>
                  {scene.encounter && onBuildEncounter && (
                    <button
                      onClick={() => onBuildEncounter(scene)}
                      className="font-hud text-xs border border-hud-accent text-hud-accent px-2 py-1 hover:bg-hud-accent hover:text-hud-bg flex-shrink-0"
                    >
                      BUILD ENCOUNTER ({count})
                    </button>
                  )}
                </div>
                <p className="font-sans text-sm text-hud-muted mt-1 leading-relaxed">{scene.summary}</p>
                {scene.clues && scene.clues.length > 0 && (
                  <ul className="list-disc pl-4 mt-1 flex flex-col gap-0.5">
                    {scene.clues.map((clue) => (
                      <li key={clue} className="font-sans text-xs text-hud-muted">{clue}</li>
                    ))}
                  </ul>
                )}
                {scene.ifSkipped && (
                  <p className="font-sans text-xs text-amber-400/90 mt-1">
                    <span className="font-hud">If skipped:</span> {scene.ifSkipped}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </DossierSection>

      {dossier.boss && (
        <DossierSection title="BOSS">
          <div className="border border-red-900/60 bg-red-950/10 p-2">
            <div className="font-hud text-sm text-red-400">{dossier.boss.name}</div>
            <p className="font-sans text-sm text-hud-muted mt-1 leading-relaxed">{dossier.boss.summary}</p>
            <ul className="list-disc pl-4 mt-2 flex flex-col gap-0.5">
              {dossier.boss.clues.map((clue) => (
                <li key={clue} className="font-sans text-xs text-hud-muted">{clue}</li>
              ))}
            </ul>
          </div>
        </DossierSection>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <DossierSection title="TRAPS & ENVIRONMENT">
          <ul className="list-disc pl-4 flex flex-col gap-1">
            {dossier.traps.map((trap) => (
              <li key={trap} className="font-sans text-sm text-hud-muted">{trap}</li>
            ))}
          </ul>
        </DossierSection>
        <DossierSection title="ITEMS">
          <ul className="list-disc pl-4 flex flex-col gap-1">
            {dossier.items.map((item) => (
              <li key={item} className="font-sans text-sm text-hud-muted">{item}</li>
            ))}
          </ul>
        </DossierSection>
      </div>

      <DossierSection title="ACHIEVEMENTS & REWARDS">
        <div className="flex flex-col gap-2">
          {dossier.rewards.map((reward) => (
            <div key={reward.name} className="border border-hud-border/60 p-2">
              <div className="font-hud text-sm text-yellow-400">{reward.name}</div>
              <div className="font-sans text-xs text-hud-muted mt-0.5">{reward.requirement}</div>
              <div className="font-sans text-xs text-hud-muted"><span className="text-hud-text">Reward:</span> {reward.reward}</div>
            </div>
          ))}
        </div>
      </DossierSection>

      <DossierSection title="GRINDING COMPLICATIONS" hint="Roll 1d6 or choose">
        <ol className="list-decimal pl-4 flex flex-col gap-1">
          {dossier.grinding.map((entry) => (
            <li key={entry} className="font-sans text-sm text-hud-muted">{entry}</li>
          ))}
        </ol>
      </DossierSection>

      <div className="border border-hud-accent/60 bg-hud-accent/5 p-3">
        <div className="font-hud text-xs text-hud-accent tracking-widest mb-1">READ ALOUD</div>
        <p className="font-sans text-sm text-hud-text italic leading-relaxed">{dossier.readAloud}</p>
      </div>

      <div className="border border-yellow-900/60 bg-yellow-950/10 p-3">
        <div className="font-hud text-xs text-yellow-400 tracking-widest mb-2">GM TIPS</div>
        <ul className="list-disc pl-4 flex flex-col gap-1">
          {dossier.gmTips.map((tip) => (
            <li key={tip} className="font-sans text-sm text-hud-muted">{tip}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}
