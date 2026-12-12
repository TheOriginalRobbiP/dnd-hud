import { useState } from 'react'
import type { ReactNode } from 'react'
import { BASIC_ACTIONS, COMBAT_ACTIONS, COMBAT_STEPS } from '../../../../server/src/shared/data/actions'
import { CONDITION_TEMPLATES } from '../../../../server/src/shared/data/conditions'
import { LOOT_TIERS, LOOT_TIER_LABELS, BOX_TYPE_LABELS } from '../../../../server/src/shared/rules/loot'

interface RulesModalProps {
  onClose: () => void
}

const SECTIONS = ['CORE', 'ACTIONS', 'COMBAT', 'CONDITIONS', 'REST', 'ADVANCEMENT', 'FAME', 'LOOT'] as const
type Section = typeof SECTIONS[number]

export function RulesModal({ onClose }: RulesModalProps) {
  const [section, setSection] = useState<Section>('CORE')

  return (
    <div className="fixed inset-0 bg-hud-bg/95 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[92vh] bg-hud-panel border border-hud-border flex flex-col">
        <div className="flex items-center justify-between border-b border-hud-border px-4 py-3">
          <div>
            <div className="font-hud text-hud-accent tracking-widest text-sm">SYSTEM RULES REFERENCE</div>
            <div className="font-hud text-xs text-hud-muted">Dungeon Crawler Carl RPG — Royal Court Edition</div>
          </div>
          <button onClick={onClose} className="font-hud text-hud-muted hover:text-red-400 px-2">✕</button>
        </div>

        <div className="flex gap-1 px-4 pt-3 flex-wrap">
          {SECTIONS.map((label) => (
            <button
              key={label}
              onClick={() => setSection(label)}
              className={`font-hud text-[10px] px-2 py-1 border transition-colors ${
                section === label ? 'border-hud-accent text-hud-accent' : 'border-hud-border text-hud-muted'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 font-hud text-sm text-hud-text">
          {section === 'CORE' && (
            <div className="flex flex-col gap-3">
              <H>THE CORE MECHANIC</H>
              <P>Roll 1d20 + Stat Mod + Skill Rank against a Difficulty. Meet or beat it to succeed.</P>
              <Table rows={[
                ['Stat Check', '10 + Floor'],
                ['Unopposed Skill Check', '10 + (Floor × 2)'],
                ['Opposed Skill Check', '10 + antagonist Stat Mod + Floor'],
                ['Mob Evade (attack target)', '10 + Dex Mod + Floor'],
                ['Crawler Evade Check', 'd20 + Dex Mod vs the Attack’s to-hit'],
              ]} />
              <H>DEGREES</H>
              <Table rows={[
                ['Natural 20', 'Critical Hit — double base damage dice'],
                ['Beat by 10+', 'Amazing Success — +Floor damage in combat'],
                ['Meet or beat', 'Standard Success'],
                ['Miss by 1–2', 'Near Miss — ally may Intervene'],
                ['Miss by 3–9', 'Standard Fail'],
                ['Miss by 10+', 'Major Fail — consequence'],
                ['Natural 1', 'Critical Fail — worst outcome'],
              ]} />
              <H>STAT MODS</H>
              <P>1–2 +1 · 3–5 +2 · 6–9 +3 · 10–19 +4 · 20–49 +5 · 50–99 +6 · 100–149 +7 · 150–199 +8 · 200–299 +9 · 300+ +10.</P>
            </div>
          )}

          {section === 'ACTIONS' && (
            <div className="flex flex-col gap-3">
              <H>BASIC ACTIONS</H>
              {BASIC_ACTIONS.map((action) => <Entry key={action.name} name={action.name} text={action.summary} />)}
              <H>COMBAT ACTIONS</H>
              {COMBAT_ACTIONS.map((action) => <Entry key={action.name} name={`${action.name}${action.interrupt ? ' (Interrupt)' : ''}`} text={action.summary} />)}
            </div>
          )}

          {section === 'COMBAT' && (
            <div className="flex flex-col gap-3">
              <H>ROUND STRUCTURE</H>
              <P>Each crawler gets 2 Actions per round. A round is 10 seconds. Mobs act first unless surprised.</P>
              {COMBAT_STEPS.map((step, index) => <Entry key={index} name={`STEP ${index + 1}`} text={step} />)}
              <H>MOVEMENT</H>
              <P>Move Action = 20ft. Every Action also includes a free 10ft Step. Two Move Actions = 60ft.</P>
              <H>DAMAGE</H>
              <P>Damage = weapon dice + Stat Mod. Apply DR, then elemental resistance, then vulnerability, then immunity. Mark Health Bar slots from right to left; damage below one slot’s value is ignored.</P>
            </div>
          )}

          {section === 'CONDITIONS' && (
            <div className="flex flex-col gap-2">
              {CONDITION_TEMPLATES.map((condition) => (
                <div key={condition.name} className="border border-hud-border p-2">
                  <div className="flex justify-between">
                    <span className="text-hud-text">{condition.name}</span>
                    <span className={`text-xs ${condition.kind === 'buff' ? 'text-green-400' : condition.kind === 'injury' ? 'text-amber-400' : 'text-red-400'}`}>{condition.kind.toUpperCase()}</span>
                  </div>
                  <div className="text-xs text-hud-muted mt-1">{condition.description}</div>
                  <div className="text-xs text-hud-muted mt-1">Duration: {condition.duration}{condition.stackable ? ' · Stackable' : ''}</div>
                </div>
              ))}
            </div>
          )}

          {section === 'REST' && (
            <div className="flex flex-col gap-3">
              <H>RESTING</H>
              <Table rows={[
                ['Short Rest (2h)', 'Heal 5 HB slots; regain half Mana (rounded down)'],
                ['Long Rest (8h)', 'Full Health Bar and Mana; remove Fatigued'],
                ['Full Day (30h)', 'Full recovery and long-term injuries'],
                ['Each hour outside combat', 'Heal 1 HB slot and 5 Mana'],
              ]} />
              <H>HEALING</H>
              <P>Healing is done by slots. The Heal Spell is Rank 1, costs 2 Mana, and restores 2 HB slots.</P>
            </div>
          )}

          {section === 'ADVANCEMENT' && (
            <div className="flex flex-col gap-3">
              <H>LEVELS</H>
              <P>At the end of every 2 hours of play, each crawler gains 1 Level. On the Third Floor or lower, each Level grants 3 Stat points.</P>
              <P>Quests grant at least 1 Level. Bosses grant 1–6 Levels by tier. Killing a crawler grants 1d6 Levels, modified by Level difference.</P>
              <H>SKILLS</H>
              <P>Mark a Skill whenever you use it. At Rank 4 or lower, make an Advancement Check (d20 vs Rank) every 2 hours; at Rank 5+, at the end of each floor. Success raises the Rank by 1, up to 15.</P>
              <H>GRINDING</H>
              <P>Grind hours equal to a Skill’s Rank to attempt an Advancement Check. Gain a Level after grinding hours equal to your current Level.</P>
            </div>
          )}

          {section === 'FAME' && (
            <div className="flex flex-col gap-3">
              <H>POPULARITY</H>
              <P>Starting Popularity = Cha Mod × 2. Popularity aggregates views, followers and favourites. Top ten and sponsors begin on the Fourth Floor.</P>
              <H>PLAYING TO THE CAMERAS</H>
              <Table rows={[
                ['Amazing / Critical', '+2 Popularity or AI Favor; Gold/Platinum Benefactor Box'],
                ['Standard Success', '+1 Popularity or AI Favor; Bronze/Silver Benefactor Box'],
                ['Near Miss', 'No effect'],
                ['Standard Fail', '−1 Popularity or AI Favor'],
                ['Major Fail', '−2 Popularity or AI Favor'],
                ['Critical Fail', 'Suffering may still earn +1 Popularity; AI withholds favor'],
              ]} />
              <H>SPONSORS</H>
              <P>Up to 3 Sponsors. One per Floor from the Fourth Floor. They send Benefactor Boxes and demand product placement.</P>
            </div>
          )}

          {section === 'LOOT' && (
            <div className="flex flex-col gap-3">
              <H>TIERS</H>
              <P>{LOOT_TIERS.map((tier) => LOOT_TIER_LABELS[tier]).join(' → ')}</P>
              <H>BOX TYPES</H>
              <div className="grid grid-cols-2 gap-1 text-xs">
                {Object.entries(BOX_TYPE_LABELS).map(([key, label]) => (
                  <div key={key} className="border border-hud-border px-2 py-1 text-hud-muted">{label}</div>
                ))}
              </div>
              <H>OPENING</H>
              <P>Boxes open in safe rooms, all at once, in tier order. Unopened boxes are bound to the crawler and cannot be sold, transferred, or looted.</P>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function H({ children }: { children: ReactNode }) {
  return <div className="font-hud text-xs text-hud-accent tracking-widest border-b border-hud-border pb-1">{children}</div>
}

function P({ children }: { children: ReactNode }) {
  return <p className="text-xs text-hud-muted leading-relaxed">{children}</p>
}

function Entry({ name, text }: { name: string; text: string }) {
  return (
    <div className="border border-hud-border p-2">
      <div className="text-sm text-hud-text">{name}</div>
      <div className="text-xs text-hud-muted mt-1">{text}</div>
    </div>
  )
}

function Table({ rows }: { rows: Array<[string, string]> }) {
  return (
    <div className="border border-hud-border">
      {rows.map(([left, right], index) => (
        <div key={index} className={`grid grid-cols-2 gap-2 px-2 py-1 text-xs ${index % 2 ? 'bg-hud-bg/40' : ''}`}>
          <span className="text-hud-muted">{left}</span>
          <span className="text-hud-text">{right}</span>
        </div>
      ))}
    </div>
  )
}
