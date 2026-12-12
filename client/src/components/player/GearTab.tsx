import type { Crawler, GearItem, GearSlot, StatKey, WSMessage } from '../../types'
import { equippedDr, equippedStatBonuses } from '../../shared/rules/gear'
import { statMod } from '../../shared/rules/stats'

const GEAR_SLOTS: GearSlot[] = ['head', 'torso', 'arms', 'legs', 'feet', 'hands', 'accessories']
const STAT_KEYS: StatKey[] = ['STR', 'DEX', 'CON', 'INT', 'CHA']

function itemSummary(item: GearItem): string {
  const bits = [item.tier.toUpperCase()]
  if (item.dr) bits.push(`DR ${item.dr}`)
  if (item.damageDice) bits.push(`${item.damageDice} ${item.damageType ?? ''}`.trim())
  if (item.healSlots) bits.push(`Heals ${item.healSlots} HB`)
  if (item.restoreMana) bits.push(`+${item.restoreMana} Mana`)
  if (item.charges) bits.push(`${item.charges} charge(s)`)
  if (item.quantity && item.quantity > 1) bits.push(`x${item.quantity}`)
  if (item.statBonuses) {
    const bonuses = Object.entries(item.statBonuses).map(([stat, value]) => `${value >= 0 ? '+' : ''}${value} ${stat}`)
    if (bonuses.length > 0) bits.push(bonuses.join(' '))
  }
  if (item.skillBonuses) {
    const bonuses = Object.entries(item.skillBonuses).map(([skill, value]) => `${value >= 0 ? '+' : ''}${value} ${skill}`)
    if (bonuses.length > 0) bits.push(bonuses.join(' '))
  }
  return bits.join(' · ')
}

interface GearTabProps {
  crawler: Crawler
  send: (msg: WSMessage) => void
}

export function GearTab({ crawler, send }: GearTabProps) {
  const bonuses = equippedStatBonuses(crawler.gear)
  const hasBonuses = STAT_KEYS.some((stat) => (bonuses[stat] ?? 0) !== 0)
  const gearDr = equippedDr(crawler.gear)
  const baseDr = Math.max(0, Number(crawler.baseDr ?? crawler.dr ?? 0) || 0)

  return (
    <div className="flex flex-col gap-4 max-w-4xl">
      <section className="border border-hud-border bg-hud-panel p-4">
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-1">ENHANCED STATS</div>
        <div className="font-hud text-xs text-hud-muted mb-2">
          Equipped gear bonuses apply automatically while worn.
        </div>
        <div className="grid grid-cols-5 gap-1">
          {STAT_KEYS.map((stat) => {
            const effective = crawler.enhancedStats?.[stat] ?? crawler.stats[stat]
            const bonus = bonuses[stat] ?? 0
            return (
              <div key={stat} className="border border-hud-border/60 py-1 text-center">
                <div className="font-hud text-[0.6875rem] text-hud-muted">{stat}</div>
                <div className="font-hud text-sm text-hud-text">{effective}</div>
                <div className={`font-hud text-[0.625rem] ${bonus === 0 ? 'text-hud-muted' : 'text-cyan-400'}`}>
                  {bonus === 0 ? '—' : `gear ${bonus > 0 ? '+' : ''}${bonus}`}
                </div>
                <div className="font-hud text-[0.625rem] text-hud-accent">
                  mod {statMod(effective) >= 0 ? '+' : ''}{statMod(effective)}
                </div>
              </div>
            )
          })}
        </div>
        {!hasBonuses && (
          <div className="font-hud text-[0.6875rem] text-hud-muted italic mt-2">No equipped stat bonuses.</div>
        )}
        <div className="font-hud text-xs text-hud-muted mt-2">
          DR <span className="text-hud-text">{crawler.dr}</span>
          {gearDr > 0 && <span className="text-cyan-400"> · base {baseDr} + gear {gearDr}</span>}
        </div>
      </section>

      <section className="border border-hud-border bg-hud-panel p-4">
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">EQUIPPED GEAR</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {GEAR_SLOTS.map((slot) => {
            const item = crawler.gear[slot]
            return (
              <div key={slot} className="border border-hud-border/60 p-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-hud text-xs text-hud-muted uppercase">{slot}</div>
                  <div className="font-hud text-xs text-hud-text truncate">{item?.name ?? '— empty —'}</div>
                  {item && <div className="font-hud text-[0.6875rem] text-hud-muted truncate">{itemSummary(item)}</div>}
                </div>
                {item && (
                  <button
                    onClick={() => send({ type: 'unequip_item', charId: crawler.id, itemId: item.id })}
                    className="font-hud text-[0.6875rem] border border-hud-border text-hud-muted px-2 py-1 hover:border-red-700 hover:text-red-400 flex-shrink-0"
                  >
                    UNEQUIP
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <section className="border border-hud-border bg-hud-panel p-4">
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-2">INVENTORY</div>
        {crawler.inventory.length === 0 ? (
          <div className="font-hud text-xs text-hud-muted italic">No items.</div>
        ) : (
          <div className="flex flex-col gap-2">
            {crawler.inventory.map((item) => {
              const equipSlot = item.slot && item.slot !== 'hotlist' ? item.slot : null
              return (
                <div key={item.id} className="border border-hud-border/60 p-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-hud text-xs text-hud-text truncate">{item.name}</div>
                    <div className="font-hud text-[0.6875rem] text-hud-muted truncate">{itemSummary(item)}</div>
                    {item.description && <div className="font-hud text-[0.6875rem] text-hud-muted truncate">{item.description}</div>}
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    {equipSlot && (
                      <button
                        onClick={() => send({ type: 'equip_item', charId: crawler.id, itemId: item.id, slot: equipSlot })}
                        className="font-hud text-[0.6875rem] border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
                      >
                        EQUIP
                      </button>
                    )}
                    {(item.healSlots || item.restoreMana) && (
                      <button
                        onClick={() => send({ type: 'use_item', charId: crawler.id, itemId: item.id })}
                        className="font-hud text-[0.6875rem] border border-green-900 text-green-400 px-2 py-1 hover:bg-green-950/30"
                      >
                        USE
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

interface HotlistTabProps {
  crawler: Crawler
  send: (msg: WSMessage) => void
}

export function HotlistTab({ crawler, send }: HotlistTabProps) {
  return (
    <div className="flex flex-col gap-3 max-w-4xl">
      <div className="font-hud text-xs text-hud-muted tracking-widest">HOTLIST · 6 SLOTS</div>
      {Array.from({ length: 6 }).map((_, index) => {
        const item = crawler.hotlist[index] ?? null
        return (
          <div key={index} className="border border-hud-border bg-hud-panel p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-hud text-xs text-hud-muted uppercase">Slot {index + 1}</div>
              <div className="font-hud text-xs text-hud-text truncate">{item?.name ?? '— empty —'}</div>
              {item && <div className="font-hud text-[0.6875rem] text-hud-muted truncate">{itemSummary(item)}</div>}
            </div>
            <div className="flex gap-1 flex-shrink-0">
              <select
                value={item?.id ?? ''}
                onChange={(event) => {
                  if (event.target.value) {
                    send({ type: 'hotlist_set', charId: crawler.id, itemId: event.target.value, index })
                  } else {
                    send({ type: 'hotlist_set', charId: crawler.id, itemId: '__clear__', index })
                  }
                }}
                className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-1 outline-none max-w-[180px]"
              >
                <option value="">— empty —</option>
                {crawler.inventory.map((entry) => (
                  <option key={entry.id} value={entry.id}>{entry.name}</option>
                ))}
              </select>
              {item && (item.healSlots || item.restoreMana) && (
                <button
                  onClick={() => send({ type: 'use_item', charId: crawler.id, itemId: item.id })}
                  className="font-hud text-[0.6875rem] border border-green-900 text-green-400 px-2 py-1 hover:bg-green-950/30"
                >
                  USE
                </button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
