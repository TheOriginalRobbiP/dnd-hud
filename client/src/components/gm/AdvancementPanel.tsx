import type { AppState, Crawler, StatKey, WSMessage } from '../../types'
import { skillAdvancementCadence } from '../../shared/rules/advancement'
import { statMod } from '../../shared/rules/stats'

interface AdvancementPanelProps {
  state: AppState
  send: (msg: WSMessage) => void
}

const STATS: StatKey[] = ['STR', 'DEX', 'CON', 'INT', 'CHA']

export function AdvancementPanel({ state, send }: AdvancementPanelProps) {
  const crawlers = state.crawlers.filter((crawler) => crawler.isActive !== false)
  const recent = state.gmLog
    .filter((entry) => entry.startsWith('[ADVANCE]') || entry.startsWith('[LEVEL]') || entry.startsWith('[REST]') || entry.startsWith('[SKILL]'))
    .slice(0, 12)

  return (
    <div className="flex flex-col gap-4">
      <div className="border border-hud-border bg-hud-panel p-4 flex flex-col gap-3">
        <div>
          <div className="font-hud text-xs text-hud-muted tracking-widest">ADVANCEMENT &amp; CLOCK</div>
          <div className="font-hud text-2xl text-hud-accent mt-1">Day {state.floor.dungeonDay} · {String(state.floor.dungeonHour).padStart(2, '0')}:00</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => send({ type: 'two_hours_pass' })} className={primaryButton}>
            2 HOURS PASS
          </button>
          <button onClick={() => send({ type: 'end_of_floor' })} className={primaryButton}>
            END OF FLOOR
          </button>
          <button onClick={() => send({ type: 'party_rest', kind: 'short' })} className={secondaryButton}>
            PARTY SHORT REST
          </button>
          <button onClick={() => send({ type: 'party_rest', kind: 'long' })} className={secondaryButton}>
            PARTY LONG REST
          </button>
          <button onClick={() => send({ type: 'party_rest', kind: 'fullDay' })} className={secondaryButton}>
            PARTY FULL DAY
          </button>
        </div>
        <div className="font-hud text-[10px] text-hud-muted leading-relaxed">
          2 hours: advance the clock, give every active crawler +1 Level and +3 Stat Points, and roll marked Rank 1–4 skills.
          End of floor: roll marked Rank 5+ skills. Party rest: apply a rest to every active crawler at once.
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {crawlers.map((crawler) => (
          <CrawlerAdvancement key={crawler.id} crawler={crawler} send={send} />
        ))}
        {crawlers.length === 0 && (
          <div className="border border-dashed border-hud-border p-8 text-center font-hud text-xs text-hud-muted italic">
            No active crawlers.
          </div>
        )}
      </div>

      <div className="border border-hud-border bg-hud-panel p-4">
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">RECENT ADVANCEMENT</div>
        {recent.length === 0 ? (
          <div className="font-hud text-xs text-hud-muted italic">No advancement events yet.</div>
        ) : (
          <div className="flex flex-col gap-1">
            {recent.map((entry, index) => (
              <div key={`${index}-${entry.slice(0, 16)}`} className="font-mono text-[11px] text-hud-text border-b border-hud-border/20 pb-1">
                {entry}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function CrawlerAdvancement({ crawler, send }: { crawler: Crawler; send: (msg: WSMessage) => void }) {
  const marked = crawler.skills.filter((skill) => skill.marked)

  return (
    <div className="border border-hud-border bg-hud-panel p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-hud text-base text-hud-accent uppercase tracking-wider">{crawler.crawlerName}</div>
          <div className="font-hud text-[10px] text-hud-muted">
            LEVEL {crawler.level} · {crawler.statPoints} unspent Stat Point{crawler.statPoints === 1 ? '' : 's'}
          </div>
        </div>
        <button
          onClick={() => send({ type: 'level_up', charId: crawler.id, levels: 1 })}
          className="font-hud text-[10px] border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
        >
          +1 LEVEL
        </button>
      </div>

      <div className="grid grid-cols-5 gap-1">
        {STATS.map((stat) => (
          <div key={stat} className="border border-hud-border p-1 text-center">
            <div className="font-hud text-[9px] text-hud-muted">{stat}</div>
            <div className="font-hud text-sm text-hud-text">{crawler.stats[stat]}</div>
            <div className="font-hud text-[9px] text-hud-accent">{statMod(crawler.stats[stat]) >= 0 ? '+' : ''}{statMod(crawler.stats[stat])}</div>
            <button
              onClick={() => send({ type: 'spend_stat_point', charId: crawler.id, stat })}
              disabled={crawler.statPoints <= 0}
              className="mt-1 w-full font-hud text-[9px] border border-hud-border text-hud-muted hover:border-hud-accent hover:text-hud-accent disabled:opacity-25"
            >
              +
            </button>
          </div>
        ))}
      </div>

      <div>
        <div className="font-hud text-[10px] text-hud-muted tracking-widest mb-1">MARKED SKILLS ({marked.length})</div>
        {marked.length === 0 ? (
          <div className="font-hud text-[10px] text-hud-muted italic">No skills marked. Mark them on the ROSTER card or player SKILLS tab.</div>
        ) : (
          <div className="flex flex-col gap-1">
            {marked.map((skill) => (
              <div key={skill.id} className="flex items-center justify-between gap-2 font-hud text-[10px]">
                <span className="text-hud-text">{skill.name} <span className="text-hud-muted">Rank {skill.rank}</span></span>
                <span className="text-hud-muted">
                  {skillAdvancementCadence(skill.rank) === 'every2Hours' ? '2-hour check' : 'end-of-floor check'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const primaryButton = 'font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg'
const secondaryButton = 'font-hud text-xs border border-hud-border text-hud-muted px-3 py-2 hover:border-hud-accent hover:text-hud-accent'
