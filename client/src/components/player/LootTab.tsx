import { useEffect, useState } from 'react'
import type { AppState, Crawler, GearItem, LootBox, WSMessage } from '../../types'
import { BOX_TYPE_LABELS, LOOT_TIER_COLOURS, LOOT_TIER_LABELS } from '../../shared/rules/loot'

interface LootTabProps {
  crawler: Crawler
  state: AppState
  send: (msg: WSMessage) => void
}

export function LootTab({ crawler, state, send }: LootTabProps) {
  const boxes = state.lootQueue.filter((box) => box.assignedTo === crawler.id)
  const safeRoom = state.floor.safeRoom
  const [opening, setOpening] = useState<LootBox | null>(null)
  const [revealed, setRevealed] = useState<{ box: LootBox; contents: GearItem[] } | null>(null)

  // The server removes the box from the queue when the open succeeds.
  useEffect(() => {
    if (!opening) return
    if (!state.lootQueue.some((box) => box.id === opening.id)) {
      setRevealed({ box: opening, contents: opening.contents })
      setOpening(null)
    }
  }, [state.lootQueue, opening])

  const open = (box: LootBox) => {
    if (opening) return
    setOpening(box)
    send({ type: 'loot_opened', lootBoxId: box.id, charId: crawler.id })
  }

  return (
    <div className="flex flex-col gap-4 max-w-4xl">
      <div className={`border p-3 flex items-center justify-between ${safeRoom ? 'border-green-800 bg-green-950/10' : 'border-amber-900 bg-amber-950/10'}`}>
        <div>
          <div className="font-hud text-xs text-hud-muted tracking-widest">SAFE ROOM</div>
          <div className={`font-hud text-lg ${safeRoom ? 'text-green-400' : 'text-amber-400'}`}>
            {safeRoom ? 'ON — boxes can be opened' : 'OFF — boxes are locked'}
          </div>
        </div>
        <div className="font-hud text-[10px] text-hud-muted text-right max-w-[220px]">
          Official rule: loot boxes only open in a Safe Room. The GM controls the Safe Room from the CLOCK tab.
        </div>
      </div>

      <div className="font-hud text-xs text-hud-muted tracking-widest">
        ASSIGNED BOXES · {boxes.length}
      </div>

      {boxes.length === 0 ? (
        <div className="border border-dashed border-hud-border p-8 text-center font-hud text-xs text-hud-muted italic">
          No loot boxes assigned to {crawler.crawlerName}. The GM can create one from the LOOT tab.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {boxes.map((box) => {
            const isOpening = opening?.id === box.id
            return (
              <div key={box.id} className="border border-hud-border bg-hud-panel p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-hud text-sm" style={{ color: LOOT_TIER_COLOURS[box.tier] }}>
                    {LOOT_TIER_LABELS[box.tier]} {BOX_TYPE_LABELS[box.boxType] ?? box.boxType}
                  </div>
                  <div className="font-hud text-[10px] text-hud-muted">
                    {box.contents.length} item(s) · {box.state === 'pending' ? 'Awaiting GM authorisation' : box.state === 'authorised' ? 'Authorised' : 'Opened'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {box.state === 'pending' && (
                    <span className="font-hud text-[10px] text-hud-muted italic">Waiting for the GM…</span>
                  )}
                  {box.state === 'authorised' && (
                    <>
                      {!safeRoom && <span className="font-hud text-[10px] text-amber-400">Safe Room required</span>}
                      <button
                        onClick={() => open(box)}
                        disabled={!safeRoom || isOpening}
                        className="font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg disabled:opacity-40"
                      >
                        {isOpening ? 'OPENING...' : 'OPEN BOX'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="border border-hud-border/60 p-3">
        <div className="font-hud text-[10px] text-hud-muted tracking-widest mb-1">HOW LOOT WORKS</div>
        <ol className="list-decimal pl-4 font-hud text-[11px] text-hud-muted flex flex-col gap-1">
          <li>The GM assigns a box to your crawler.</li>
          <li>The GM authorises it.</li>
          <li>The GM turns on the Safe Room.</li>
          <li>You press OPEN BOX. The contents go straight into GEAR / INVENTORY.</li>
        </ol>
      </div>

      {revealed && (
        <div className="fixed inset-0 bg-hud-bg/90 z-[60] flex items-center justify-center p-4" onClick={() => setRevealed(null)}>
          <div className="w-full max-w-lg bg-hud-panel border border-hud-accent p-4 flex flex-col gap-3" onClick={(event) => event.stopPropagation()}>
            <div className="text-center">
              <div className="font-hud text-[10px] text-hud-muted tracking-widest">LOOT BOX OPENED</div>
              <div className="font-hud text-2xl" style={{ color: LOOT_TIER_COLOURS[revealed.box.tier] }}>
                {LOOT_TIER_LABELS[revealed.box.tier]} {BOX_TYPE_LABELS[revealed.box.boxType] ?? revealed.box.boxType}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              {revealed.contents.length === 0 ? (
                <div className="font-hud text-xs text-hud-muted italic text-center">The box is empty. The audience boos.</div>
              ) : (
                revealed.contents.map((item) => (
                  <div key={item.id} className="border border-hud-border p-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-hud text-sm text-hud-text">{item.name}</div>
                      <div className="font-hud text-[9px] uppercase" style={{ color: LOOT_TIER_COLOURS[item.tier] }}>{item.tier}</div>
                    </div>
                    <div className="font-hud text-[10px] text-hud-muted">{item.description}</div>
                    <div className="font-hud text-[9px] text-hud-muted mt-1">
                      {item.dr ? `DR ${item.dr} · ` : ''}
                      {item.damageDice ? `${item.damageDice} ${item.damageType ?? ''} · ` : ''}
                      {item.healSlots ? `Heals ${item.healSlots} HB · ` : ''}
                      {item.restoreMana ? `+${item.restoreMana} Mana · ` : ''}
                      {item.charges ? `${item.charges} charge(s)` : ''}
                    </div>
                    {item.statBonuses && Object.keys(item.statBonuses).length > 0 && (
                      <div className="font-hud text-[9px] text-hud-accent">
                        Bonuses while equipped: {Object.entries(item.statBonuses).map(([stat, value]) => `${value >= 0 ? '+' : ''}${value} ${stat}`).join(' ')}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
            <button
              onClick={() => setRevealed(null)}
              className="font-hud text-sm border border-hud-accent text-hud-accent py-2 hover:bg-hud-accent hover:text-hud-bg"
            >
              ADDED TO INVENTORY — CLOSE
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
