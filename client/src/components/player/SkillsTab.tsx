import type { Crawler, StatKey, WSMessage } from '../../types'

interface CheckTarget {
  label: string
  stat: StatKey
  rank: number
  kind: 'unopposed' | 'opposed' | 'evade' | 'stat'
}

interface SkillsTabProps {
  crawler: Crawler
  send: (msg: WSMessage) => void
  onCheck: (target: CheckTarget) => void
}

const CATEGORY_STYLES: Record<string, string> = {
  attack: 'border-red-800 text-red-400',
  spell: 'border-cyan-800 text-cyan-400',
  utility: 'border-hud-border text-hud-muted',
  passive: 'border-purple-800 text-purple-400',
}

export function SkillsTab({ crawler, send, onCheck }: SkillsTabProps) {
  return (
    <div className="flex flex-col gap-3 max-w-4xl">
      <div className="font-hud text-xs text-hud-muted tracking-widest">
        SKILLS · {crawler.skills.length} · ROLL d20 + STAT MOD + RANK
      </div>

      {crawler.skills.length === 0 ? (
        <div className="border border-dashed border-hud-border p-8 text-center font-hud text-xs text-hud-muted italic">
          No skills recorded. The GM can add them during crawler intake.
        </div>
      ) : (
        crawler.skills
          .slice()
          .sort((a, b) => b.rank - a.rank)
          .map((skill) => {
            const stat = skill.stat ?? 'INT'
            const kind = skill.category === 'attack' ? 'evade' : skill.category === 'spell' ? 'opposed' : 'unopposed'
            return (
              <div key={skill.id} className={`border bg-hud-panel p-3 flex flex-col gap-2 ${CATEGORY_STYLES[skill.category] ?? CATEGORY_STYLES.utility}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-hud text-sm text-hud-text">{skill.name}</div>
                    <div className="font-hud text-[10px] text-hud-muted uppercase">
                      {skill.category} · {stat} · Rank {skill.rank}{skill.maxRank ? ` / ${skill.maxRank}` : ''}
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button
                      onClick={() => onCheck({ label: skill.name, stat, rank: skill.rank, kind })}
                      className="font-hud text-[10px] border border-hud-accent text-hud-accent px-2 py-1 hover:bg-hud-accent hover:text-hud-bg"
                    >
                      CHECK
                    </button>
                    <button
                      onClick={() => send({ type: 'skill_mark', charId: crawler.id, skillId: skill.id })}
                      className={`font-hud text-[10px] border px-2 py-1 ${skill.marked ? 'border-yellow-600 text-yellow-400' : 'border-hud-border text-hud-muted'}`}
                      title="Mark this skill for advancement"
                    >
                      {skill.marked ? 'MARKED' : 'MARK'}
                    </button>
                    <button
                      onClick={() => send({ type: 'skill_advance', charId: crawler.id, skillId: skill.id, roll: 1 + Math.floor(Math.random() * 20) })}
                      className="font-hud text-[10px] border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
                      title="Roll 1d20 against the current rank"
                    >
                      ADVANCE
                    </button>
                  </div>
                </div>
                {skill.description && <div className="font-hud text-[10px] text-hud-muted">{skill.description}</div>}
                <div className="flex gap-1">
                  {Array.from({ length: Math.min(15, skill.maxRank ?? 15) }).map((_, index) => (
                    <div key={index} className={`h-1.5 flex-1 ${index < skill.rank ? 'bg-hud-accent' : 'bg-hud-border'}`} />
                  ))}
                </div>
              </div>
            )
          })
      )}
    </div>
  )
}
