import { BASIC_ACTIONS, COMBAT_ACTIONS, COMBAT_STEPS } from '../../../../server/src/shared/data/actions'
import { CONDITION_TEMPLATES } from '../../../../server/src/shared/data/conditions'

export function RulesTab() {
  return (
    <div className="flex flex-col h-full bg-hud-bg text-hud-text font-hud overflow-y-auto p-4 space-y-6">
      <section className="border-b border-hud-border pb-4">
        <h2 className="font-hud text-[10px] text-hud-muted tracking-wider uppercase mb-2">Official Core Mechanic</h2>
        <div className="text-sm space-y-2 bg-hud-panel p-3 border border-hud-border">
          <p>Roll <span className="text-hud-accent">1d20 + Stat Mod + Skill Rank</span> and meet or beat the Difficulty.</p>
          <div className="grid grid-cols-1 gap-1 text-xs text-hud-muted mt-2">
            <div className="flex justify-between"><span>Stat Check</span><span>10 + Floor</span></div>
            <div className="flex justify-between"><span>Unopposed Skill</span><span>10 + (Floor × 2)</span></div>
            <div className="flex justify-between"><span>Opposed Skill</span><span>10 + antagonist Mod + Floor</span></div>
            <div className="flex justify-between"><span>Attack Target</span><span>Mob Evade (10 + Dex Mod + Floor)</span></div>
          </div>
        </div>
      </section>

      <section className="border-b border-hud-border pb-4">
        <h2 className="font-hud text-[10px] text-hud-muted tracking-wider uppercase mb-2">Degrees of Success</h2>
        <div className="text-xs space-y-1 bg-hud-panel p-3 border border-hud-border">
          <div className="flex justify-between"><span className="text-hud-accent">Natural 20</span><span>Critical Hit — double base damage dice</span></div>
          <div className="flex justify-between"><span className="text-hud-accent">Beat by 10+</span><span>Amazing Success — +Floor damage</span></div>
          <div className="flex justify-between"><span className="text-hud-accent">Meet or beat</span><span>Standard Success</span></div>
          <div className="flex justify-between"><span className="text-hud-muted">Miss by 1–2</span><span>Near Miss — ally may Intervene</span></div>
          <div className="flex justify-between"><span className="text-hud-muted">Miss by 3–9</span><span>Standard Fail</span></div>
          <div className="flex justify-between"><span className="text-red-400">Miss by 10+</span><span>Major Fail</span></div>
          <div className="flex justify-between"><span className="text-red-400">Natural 1</span><span>Critical Fail</span></div>
        </div>
      </section>

      <section className="border-b border-hud-border pb-4">
        <h2 className="font-hud text-[10px] text-hud-muted tracking-wider uppercase mb-2">Stat Mods</h2>
        <div className="text-xs text-hud-muted bg-hud-panel p-3 border border-hud-border leading-relaxed">
          1–2 +1 · 3–5 +2 · 6–9 +3 · 10–19 +4 · 20–49 +5 · 50–99 +6 · 100–149 +7 · 150–199 +8 · 200–299 +9 · 300+ +10.
        </div>
      </section>

      <section className="border-b border-hud-border pb-4">
        <h2 className="font-hud text-[10px] text-hud-muted tracking-wider uppercase mb-2">Health, Mana & Rest</h2>
        <div className="text-xs text-hud-muted bg-hud-panel p-3 border border-hud-border space-y-1">
          <p><span className="text-hud-text">Health Bar:</span> 10 slots, each worth your Con Mod. Damage below one slot is ignored.</p>
          <p><span className="text-hud-text">Dying:</span> at 0 slots, you last a number of rounds equal to Con Mod.</p>
          <p><span className="text-hud-text">Mana:</span> Max Mana = Int score. Heal costs 2 Mana and restores 2 slots.</p>
          <p><span className="text-hud-text">Short Rest:</span> 5 slots and half Mana. <span className="text-hud-text">Long Rest:</span> full recovery. <span className="text-hud-text">Full Day:</span> also clears long-term injuries.</p>
        </div>
      </section>

      <section className="border-b border-hud-border pb-4">
        <h2 className="font-hud text-[10px] text-hud-muted tracking-wider uppercase mb-2">Actions</h2>
        <div className="grid grid-cols-1 gap-1 text-xs">
          {BASIC_ACTIONS.map((action) => (
            <div key={action.name} className="bg-hud-panel border border-hud-border p-2">
              <span className="text-hud-text">{action.name}</span>
              <span className="text-hud-muted"> — {action.summary}</span>
            </div>
          ))}
          {COMBAT_ACTIONS.map((action) => (
            <div key={action.name} className="bg-hud-panel border border-hud-border p-2">
              <span className="text-hud-text">{action.name}{action.interrupt ? ' (Interrupt)' : ''}</span>
              <span className="text-hud-muted"> — {action.summary}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="border-b border-hud-border pb-4">
        <h2 className="font-hud text-[10px] text-hud-muted tracking-wider uppercase mb-2">Combat Round</h2>
        <div className="text-xs text-hud-muted bg-hud-panel p-3 border border-hud-border space-y-1">
          {COMBAT_STEPS.map((step, index) => (
            <p key={index}><span className="text-hud-accent">Step {index + 1}:</span> {step}</p>
          ))}
          <p className="pt-2 border-t border-hud-border">Each crawler gets <span className="text-hud-text">2 Actions</span> per round. Move = 20 ft; every Action includes a 10 ft Step.</p>
        </div>
      </section>

      <section className="border-b border-hud-border pb-4">
        <h2 className="font-hud text-[10px] text-hud-muted tracking-wider uppercase mb-2">Advancement</h2>
        <div className="text-xs text-hud-muted bg-hud-panel p-3 border border-hud-border space-y-1">
          <p>+1 Level at the end of every 2 hours of play. Third Floor or lower: +3 Stat points per Level.</p>
          <p>Mark a Skill when used. Rank 4 or lower: advancement check every 2 hours. Rank 5+: end of each floor.</p>
          <p>Quests grant at least 1 Level. Bosses grant 1–6 Levels by tier.</p>
        </div>
      </section>

      <section className="border-b border-hud-border pb-4">
        <h2 className="font-hud text-[10px] text-hud-muted tracking-wider uppercase mb-2">Conditions</h2>
        <div className="grid grid-cols-1 gap-1 text-xs">
          {CONDITION_TEMPLATES.map((condition) => (
            <div key={condition.name} className="bg-hud-panel border border-hud-border p-2">
              <div className="flex justify-between">
                <span className="text-hud-text">{condition.name}</span>
                <span className={condition.kind === 'buff' ? 'text-green-400' : condition.kind === 'injury' ? 'text-amber-400' : 'text-red-400'}>
                  {condition.kind.toUpperCase()}
                </span>
              </div>
              <div className="text-hud-muted mt-0.5">{condition.description}</div>
              <div className="text-hud-muted/70 mt-0.5">Duration: {condition.duration}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="font-hud text-[10px] text-hud-muted tracking-wider uppercase mb-2">Fame & Loot</h2>
        <div className="text-xs text-hud-muted bg-hud-panel p-3 border border-hud-border space-y-1">
          <p>Starting Popularity = Cha Mod × 2. Top ten and Sponsors begin on the Fourth Floor.</p>
          <p>Loot tiers: Bronze → Silver → Gold → Platinum → Legendary → Celestial. Boxes open in safe rooms, all at once, in tier order.</p>
        </div>
      </section>
    </div>
  )
}
