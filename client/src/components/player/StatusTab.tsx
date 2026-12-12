import type { Crawler, StatKey, WSMessage } from '../../types'
import { HealthSlots } from '../shared/HealthSlots'
import { statMod } from '../../shared/rules/stats'

interface CheckTarget {
  label: string
  stat: StatKey
  rank: number
  kind: 'unopposed' | 'opposed' | 'evade' | 'stat'
}

interface StatusTabProps {
  crawler: Crawler
  send: (msg: WSMessage) => void
  onCheck: (target: CheckTarget) => void
}

const STATS: StatKey[] = ['STR', 'DEX', 'CON', 'INT', 'CHA']

export function StatusTab({ crawler, send, onCheck }: StatusTabProps) {
  const remaining = crawler.health.filter((slot) => !slot.marked).length
  const hpRemaining = crawler.health.reduce((sum, slot) => (slot.marked ? sum : sum + slot.value), 0)
  const totalHp = crawler.health.reduce((sum, slot) => sum + slot.value, 0)

  return (
    <div className="flex flex-col gap-4 max-w-4xl">
      <section className="border border-hud-border bg-hud-panel p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="font-hud text-xs text-hud-muted tracking-widest">HEALTH BAR</div>
          <div className="font-hud text-xs text-hud-muted">
            {remaining}/{crawler.health.length} slots · {hpRemaining}/{totalHp} HP
          </div>
        </div>
        <HealthSlots health={crawler.health} showValues />
        {crawler.dyingRoundsRemaining != null && (
          <div className="mt-2 font-hud text-xs text-red-400">
            DYING — {crawler.dyingRoundsRemaining} round(s) remaining. Someone intervene.
          </div>
        )}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mt-3 font-hud text-xs text-hud-muted">
          <span>DR <span className="text-hud-text">{crawler.dr}</span></span>
          <span>MOVE <span className="text-hud-text">{crawler.move}</span></span>
          <span>STEP <span className="text-hud-text">{crawler.step}</span></span>
          <span>SIZE <span className="text-hud-text">{crawler.sizeName}</span></span>
          <span>MANA <span className="text-hud-text">{crawler.currentMana}/{crawler.maxMana}</span></span>
          <span>POP <span className="text-yellow-400">★ {crawler.popularity}</span></span>
        </div>
      </section>

      <section className="border border-hud-border bg-hud-panel p-4">
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">STATS & CHECKS</div>
        <div className="grid grid-cols-5 gap-2">
          {STATS.map((stat) => {
            const base = crawler.stats[stat]
            const effective = crawler.enhancedStats?.[stat] ?? base
            const gearBonus = effective - base
            const mod = statMod(effective)
            return (
              <button
                key={stat}
                onClick={() => onCheck({ label: `${stat} Check`, stat, rank: 0, kind: 'stat' })}
                className="border border-hud-border py-2 text-center hover:border-hud-accent transition-colors"
                title={gearBonus !== 0 ? `${base} base ${gearBonus >= 0 ? '+' : ''}${gearBonus} gear` : undefined}
              >
                <div className="font-hud text-[10px] text-hud-muted">{stat}</div>
                <div className="font-hud text-lg text-hud-text">{effective}</div>
                {gearBonus !== 0 && (
                  <div className="font-hud text-[8px] text-cyan-400">
                    gear {gearBonus >= 0 ? '+' : ''}{gearBonus}
                  </div>
                )}
                <div className="font-hud text-[10px] text-hud-accent">{mod >= 0 ? '+' : ''}{mod}</div>
              </button>
            )
          })}
        </div>
      </section>

      {crawler.statPoints > 0 && (
        <section className="border border-hud-accent bg-hud-accent/5 p-4">
          <div className="flex items-center justify-between mb-1">
            <div className="font-hud text-xs text-hud-accent tracking-widest">LEVEL UP — UNSPENT STAT POINTS</div>
            <div className="font-hud text-lg text-hud-accent font-bold">{crawler.statPoints}</div>
          </div>
          <div className="font-hud text-[10px] text-hud-muted mb-2">
            Spend your points to increase a stat. Each point raises the stat and its modifier by 1.
          </div>
          <div className="grid grid-cols-5 gap-1">
            {STATS.map((stat) => (
              <button
                key={stat}
                onClick={() => send({ type: 'spend_stat_point', charId: crawler.id, stat })}
                className="border border-hud-border py-2 font-hud text-xs text-hud-muted hover:border-hud-accent hover:text-hud-accent transition-colors"
              >
                +1 {stat}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="border border-hud-border bg-hud-panel p-4">
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">CONDITIONS</div>
        {crawler.conditions.length === 0 ? (
          <div className="font-hud text-xs text-hud-muted italic">No active conditions.</div>
        ) : (
          <div className="flex flex-col gap-2">
            {crawler.conditions.map((condition) => (
              <div key={condition.id} className={`border-l-4 p-2 ${condition.kind === 'buff' ? 'border-green-500 bg-green-500/5' : 'border-red-500 bg-red-500/5'}`}>
                <div className="font-hud text-xs text-hud-text font-bold">{condition.name}</div>
                <div className="font-hud text-[10px] text-hud-muted">{condition.description}</div>
                <div className="font-hud text-[10px] text-hud-muted italic">{condition.duration}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="border border-hud-border bg-hud-panel p-4">
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">REST</div>
        <div className="flex flex-wrap gap-1">
          {(['hour', 'short', 'long', 'fullDay'] as const).map((kind) => (
            <button
              key={kind}
              onClick={() => send({ type: 'rest', charId: crawler.id, kind })}
              className="font-hud text-[10px] border border-hud-border text-hud-muted px-2 py-1 hover:border-cyan-600 hover:text-cyan-400"
            >
              {kind === 'fullDay' ? 'FULL DAY' : kind.toUpperCase()} REST
            </button>
          ))}
        </div>
        <div className="font-hud text-[10px] text-hud-muted mt-2">
          Short Rest: 5 HB slots + half Mana. Long Rest: full recovery. Full Day: also clears long-term injuries.
        </div>
      </section>

      <section className="border border-hud-border bg-hud-panel p-4">
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">ATTACKS</div>
        {crawler.attacks.length === 0 ? (
          <div className="font-hud text-xs text-hud-muted italic">No attacks recorded.</div>
        ) : (
          <div className="flex flex-col gap-2">
            {crawler.attacks.map((attack) => (
              <div key={attack.id} className="border border-hud-border/50 p-2">
                <div className="font-hud text-xs text-hud-text">{attack.name}</div>
                <div className="font-hud text-[10px] text-hud-muted">
                  {attack.baseDamageDice} {attack.damageType} · {attack.range} · Rank {attack.rank}
                  {attack.manaCost ? ` · ${attack.manaCost} Mana` : ''}
                </div>
                {attack.notes && <div className="font-hud text-[10px] text-hud-muted italic mt-1">{attack.notes}</div>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
