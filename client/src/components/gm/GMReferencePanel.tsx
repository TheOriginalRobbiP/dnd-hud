import { useState, type ReactNode } from 'react'
import { BASIC_ACTIONS, COMBAT_ACTIONS, COMBAT_STEPS } from '../../shared/data/actions'
import { CONDITION_TEMPLATES, conditionTickLabel } from '../../shared/data/conditions'

interface GMReferencePanelProps {
  floor: number
}

const FLOORS = Array.from({ length: 12 }, (_, index) => index + 1)

function Rule({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="border border-hud-border/60 p-2">
      <dt className="font-hud text-xs text-hud-accent tracking-wide">{term}</dt>
      <dd className="font-sans text-sm text-hud-muted mt-1 leading-relaxed">{children}</dd>
    </div>
  )
}

function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="border border-hud-border bg-hud-panel p-4">
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <h2 className="font-hud text-xs text-hud-muted tracking-widest">{title}</h2>
        {count != null && <span className="font-hud text-xs text-hud-muted">{count}</span>}
      </div>
      {children}
    </section>
  )
}

export function GMReferencePanel({ floor }: GMReferencePanelProps) {
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()

  const matches = (...values: Array<string | number | undefined>) =>
    !needle || values.some((value) => String(value ?? '').toLowerCase().includes(needle))

  const conditions = CONDITION_TEMPLATES.filter((condition) =>
    matches(
      condition.name,
      condition.description,
      condition.duration,
      condition.kind,
      conditionTickLabel(condition, floor) ?? '',
    ),
  )
  const actions = [...BASIC_ACTIONS, ...COMBAT_ACTIONS].filter((action) =>
    matches(action.name, action.summary),
  )
  const steps = COMBAT_STEPS.filter((step) => matches(step))

  const showDifficulty = matches(
    'difficulty', 'floor', 'check', 'stat', 'unopposed', 'opposed', 'evade', 'degree', 'success', 'crit',
  )
  const showHealth = matches(
    'health', 'mana', 'rest', 'dying', 'death', 'injury', 'recovery', 'slot', 'dr', 'damage', 'armour', 'armor',
  )
  const showCombat = matches(
    'combat', 'round', 'action', 'move', 'step', 'initiative', 'turn', 'advantage', 'disadvantage', 'party', 'intervene',
  )
  const showAdvancement = matches(
    'advance', 'level', 'skill', 'stat point', 'quest', 'boss', 'xp', 'progress', 'grind',
  )
  const showFame = matches(
    'popularity', 'fame', 'loot', 'sponsor', 'tier', 'benefactor', 'box', 'camera', 'safe room',
  )

  const hasResults = Boolean(
    showDifficulty || showHealth || showCombat || showAdvancement || showFame ||
    conditions.length || actions.length || steps.length,
  )

  return (
    <div className="flex flex-col gap-4 max-w-6xl">
      <div className="border border-hud-border bg-hud-panel p-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="font-hud text-xs text-hud-muted tracking-widest">GM QUICK REFERENCE</div>
          <div className="font-sans text-sm text-hud-muted mt-1">
            Current floor is <span className="text-hud-accent">Floor {floor}</span>. Search conditions, actions, or a ruling.
          </div>
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search rules..."
            className="flex-1 md:w-72 bg-hud-bg border border-hud-border text-hud-text font-hud text-sm p-2 outline-none focus:border-hud-accent"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-2 hover:border-hud-accent hover:text-hud-accent"
            >
              CLEAR
            </button>
          )}
        </div>
      </div>

      {!hasResults && (
        <div className="border border-hud-border bg-hud-panel p-6 text-center font-sans text-sm text-hud-muted">
          No rules match “{query.trim()}”.
        </div>
      )}

      {showDifficulty && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <Section title="DIFFICULTY BY FLOOR">
            <div className="overflow-x-auto">
              <table className="w-full font-hud text-sm">
                <thead className="text-xs text-hud-muted">
                  <tr className="border-b border-hud-border">
                    <th className="text-left py-1 pr-2">FLOOR</th>
                    <th className="text-right py-1 px-2">STAT</th>
                    <th className="text-right py-1 px-2">UNOPPOSED</th>
                    <th className="text-right py-1 px-2">OPPOSED*</th>
                    <th className="text-right py-1 pl-2">EVADE*</th>
                  </tr>
                </thead>
                <tbody>
                  {FLOORS.map((value) => {
                    const current = value === floor
                    return (
                      <tr
                        key={value}
                        className={current ? 'bg-hud-accent/10 text-hud-accent' : 'text-hud-text border-b border-hud-border/20'}
                      >
                        <td className="py-1 pr-2">{value}</td>
                        <td className="text-right px-2">{10 + value}</td>
                        <td className="text-right px-2">{10 + value * 2}</td>
                        <td className="text-right px-2">{10 + value}</td>
                        <td className="text-right pl-2">{10 + value}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="font-sans text-xs text-hud-muted mt-2 leading-relaxed">
              Roll 1d20 + Stat Mod + Skill Rank.
              *Add the antagonist's relevant Stat Mod; Evade also adds the defender's Dex Mod.
              A crawler's Evade is 10 + Dex Mod + Floor.
            </div>
          </Section>

          <Section title="DEGREES OF SUCCESS">
            <div className="flex flex-col gap-1 font-sans text-sm">
              <div className="flex justify-between gap-2"><span className="text-yellow-400 font-hud">Natural 20</span><span className="text-hud-muted">Critical Hit — double base damage dice</span></div>
              <div className="flex justify-between gap-2"><span className="text-green-400 font-hud">Beat by 10+</span><span className="text-hud-muted">Amazing Success — +Floor damage</span></div>
              <div className="flex justify-between gap-2"><span className="text-cyan-400 font-hud">Meet or beat</span><span className="text-hud-muted">Standard Success</span></div>
              <div className="flex justify-between gap-2"><span className="text-amber-400 font-hud">Miss by 1–2</span><span className="text-hud-muted">Near Miss — an ally may Intervene</span></div>
              <div className="flex justify-between gap-2"><span className="text-hud-muted font-hud">Miss by 3–9</span><span className="text-hud-muted">Standard Fail</span></div>
              <div className="flex justify-between gap-2"><span className="text-red-400 font-hud">Miss by 10+</span><span className="text-hud-muted">Major Fail</span></div>
              <div className="flex justify-between gap-2"><span className="text-red-400 font-hud">Natural 1</span><span className="text-hud-muted">Critical Fail</span></div>
            </div>
            <div className="font-sans text-xs text-hud-muted mt-3 pt-2 border-t border-hud-border leading-relaxed">
              Party Skill Check: half or more of the party must succeed (round up).
              Advantage/Disadvantage: roll 2d20 and take the higher/lower.
              A Mob with Advantage or Disadvantage adjusts its Difficulty by ±5.
            </div>
          </Section>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {showHealth && (
          <Section title="HEALTH, MANA & REST">
            <dl className="grid grid-cols-1 gap-2">
              <Rule term="Health Bar">
                10 slots. Each slot is worth your Con Mod. Damage below one slot is ignored.
              </Rule>
              <Rule term="Dying">
                At 0 slots you are Dying. You last a number of rounds equal to your Con Mod; subtract 1 at the end of each round and whenever you take damage.
              </Rule>
              <Rule term="Mana">
                Max Mana equals your Enhanced Int score. Heal costs 2 Mana and restores 2 Health Bar slots.
              </Rule>
              <Rule term="Damage Reduction">
                Subtract DR from damage before converting it to slot loss. Equipped armour adds its DR automatically.
              </Rule>
              <Rule term="Rests">
                Short Rest: 5 slots and half Mana. Long Rest: full Health and Mana. Full Day: also clears long-term injuries.
              </Rule>
            </dl>
          </Section>
        )}

        {showCombat && (
          <Section title="COMBAT & MOVEMENT">
            <dl className="grid grid-cols-1 gap-2">
              <Rule term="Actions">
                Each crawler gets 2 Actions per round. Move is 20 ft; every Action includes a 10 ft Step.
              </Rule>
              <Rule term="Turn Order">
                Highest initiative goes first.
              </Rule>
              <Rule term="Evade">
                Attacks target Evade: 10 + Dex Mod + Floor. A Mob's Evade is printed in its stat block.
              </Rule>
            </dl>
          </Section>
        )}
      </div>

      {steps.length > 0 && (
        <Section title="COMBAT ROUND" count={steps.length}>
          <div className="flex flex-col gap-1 font-sans text-sm">
            {steps.map((step, index) => (
              <div key={index} className="flex gap-2">
                <span className="font-hud text-hud-accent flex-shrink-0">Step {index + 1}</span>
                <span className="text-hud-muted">{step}</span>
              </div>
            ))}
          </div>
          <div className="font-sans text-xs text-hud-muted mt-3 pt-2 border-t border-hud-border">
            Conditions with ↻ deal their listed damage automatically at the end of the round.
          </div>
        </Section>
      )}

      {conditions.length > 0 && (
        <Section title="CONDITIONS" count={conditions.length}>
          <div className="font-sans text-xs text-hud-muted mb-2">
            ↻ marks a condition whose damage is applied automatically at the end of the round.
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {conditions.map((condition) => {
              const tick = conditionTickLabel(condition, floor)
              const colour = condition.kind === 'buff'
                ? 'text-green-400'
                : condition.kind === 'injury'
                  ? 'text-amber-400'
                  : 'text-red-400'
              return (
                <div key={condition.name} className="border border-hud-border/60 p-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-hud text-sm text-hud-text">{condition.name}</span>
                    <span className={`font-hud text-xs uppercase ${colour}`}>{condition.kind}</span>
                  </div>
                  <div className="font-sans text-sm text-hud-muted mt-1 leading-relaxed">{condition.description}</div>
                  <div className="flex flex-wrap justify-between gap-2 font-sans text-xs text-hud-muted mt-1">
                    <span>Duration: {condition.duration}</span>
                    {tick && <span className="font-hud text-amber-400" title="Applied automatically at the end of the round">↻ {tick}</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </Section>
      )}

      {actions.length > 0 && (
        <Section title="ACTIONS" count={actions.length}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {actions.map((action) => (
              <div key={`${action.name}-${action.summary}`} className="border border-hud-border/60 p-2">
                <div className="font-hud text-sm text-hud-text">
                  {action.name}{'interrupt' in action && action.interrupt ? ' (Interrupt)' : ''}
                </div>
                <div className="font-sans text-sm text-hud-muted mt-1 leading-relaxed">{action.summary}</div>
              </div>
            ))}
          </div>
        </Section>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {showAdvancement && (
          <Section title="ADVANCEMENT">
            <dl className="grid grid-cols-1 gap-2">
              <Rule term="Levels">
                Gain 1 Level at the end of every 2 hours of play. Third Floor or lower: +3 Stat Points per Level.
              </Rule>
              <Rule term="Skills">
                Mark a Skill when it is used. Rank 4 or lower: advancement check every 2 hours. Rank 5+: check at the end of each floor.
              </Rule>
              <Rule term="Quests & Bosses">
                Quests grant at least 1 Level. Bosses grant 1–6 Levels by tier.
              </Rule>
            </dl>
          </Section>
        )}

        {showFame && (
          <Section title="FAME, LOOT & SPONSORS">
            <dl className="grid grid-cols-1 gap-2">
              <Rule term="Popularity">
                Starting Popularity = Cha Mod × 2. The top ten and Sponsors begin on the Fourth Floor.
              </Rule>
              <Rule term="Loot Tiers">
                Bronze → Silver → Gold → Platinum → Legendary → Celestial. Boxes open all at once, in tier order, in a Safe Room.
              </Rule>
              <Rule term="Sponsors">
                Crawlers can have up to 3 Sponsors, acquired at the start of Floors 4, 5, and 6. Popular crawlers receive Benefactor Boxes.
              </Rule>
              <Rule term="Safe Rooms">
                Loot boxes can only be opened while the Safe Room is on. The GM controls it in the CLOCK tab.
              </Rule>
            </dl>
          </Section>
        )}
      </div>
    </div>
  )
}
