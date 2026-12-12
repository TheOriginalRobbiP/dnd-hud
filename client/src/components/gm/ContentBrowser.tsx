import { useMemo, useState } from 'react'
import type { WSMessage } from '../../types'
import { OVERCITY_SECTIONS, statBlockToMob, type OvercitySection, type OvercityStatBlock } from '../../../../server/src/shared/data/overcity'

interface ContentBrowserProps {
  onClose: () => void
  send: (msg: WSMessage) => void
}

export function ContentBrowser({ onClose, send }: ContentBrowserProps) {
  const [filter, setFilter] = useState<'all' | 'neighborhood' | 'quest'>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<OvercitySection | null>(OVERCITY_SECTIONS[0] ?? null)

  const sections = useMemo(() => {
    return OVERCITY_SECTIONS.filter((section) => {
      if (filter !== 'all' && section.kind !== filter) return false
      if (!search.trim()) return true
      const needle = search.toLowerCase()
      return (
        section.name.toLowerCase().includes(needle) ||
        section.statBlocks.some((block) => block.name.toLowerCase().includes(needle))
      )
    })
  }, [filter, search])

  return (
    <div className="fixed inset-0 bg-hud-bg/95 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-6xl max-h-[92vh] bg-hud-panel border border-hud-border flex flex-col">
        <div className="flex items-center justify-between border-b border-hud-border px-4 py-3">
          <div>
            <div className="font-hud text-hud-accent tracking-widest text-sm">OVER CITY CONTENT</div>
            <div className="font-hud text-xs text-hud-muted">Floor 3 · neighbourhoods, quests, mobs, bosses</div>
          </div>
          <button onClick={onClose} className="font-hud text-hud-muted hover:text-red-400 px-2">✕</button>
        </div>

        <div className="flex border-b border-hud-border">
          {(['all', 'neighborhood', 'quest'] as const).map((value) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`flex-1 font-hud text-xs py-2 tracking-widest border-b-2 transition-colors ${
                filter === value ? 'text-hud-accent border-hud-accent' : 'text-hud-muted border-transparent'
              }`}
            >
              {value.toUpperCase()}
            </button>
          ))}
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className="w-64 border-r border-hud-border flex flex-col">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search..."
              className="m-2 bg-hud-bg border border-hud-border text-hud-text font-hud text-sm p-2 focus:border-hud-accent outline-none"
            />
            <div className="flex-1 overflow-y-auto">
              {sections.map((section) => (
                <button
                  key={`${section.kind}-${section.name}`}
                  onClick={() => setSelected(section)}
                  className={`w-full text-left px-3 py-2 border-b border-hud-border transition-colors ${
                    selected?.name === section.name ? 'bg-hud-bg text-hud-accent' : 'text-hud-muted hover:text-hud-text'
                  }`}
                >
                  <div className="font-hud text-xs tracking-wider">{section.kind.toUpperCase()}</div>
                  <div className="font-hud text-sm">{section.name}</div>
                  <div className="font-hud text-[10px] text-hud-muted">{section.statBlocks.length} stat blocks</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
            {selected ? (
              <>
                <div>
                  <div className="font-hud text-xs text-hud-muted tracking-widest">{selected.kind.toUpperCase()}</div>
                  <div className="font-hud text-2xl text-hud-accent">{selected.name}</div>
                  <div className="font-hud text-xs text-hud-muted mt-1">{selected.theme}</div>
                  {selected.description && (
                    <p className="font-hud text-xs text-hud-muted mt-2 leading-relaxed max-w-3xl">{selected.description}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {selected.statBlocks.map((block, index) => (
                    <StatBlockCard key={`${selected.name}-${block.name}-${index}`} block={block} send={send} />
                  ))}
                </div>
              </>
            ) : (
              <p className="font-hud text-sm text-hud-muted italic">Select a neighbourhood or quest.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function StatBlockCard({ block, send }: { block: OvercityStatBlock; send: (msg: WSMessage) => void }) {
  const [spawned, setSpawned] = useState(false)
  return (
    <div className="border border-hud-border p-3 flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-hud text-sm text-hud-text">{block.name}</div>
          <div className="font-hud text-[10px] text-hud-muted">{block.kind} · {block.type} · Level {block.level}</div>
        </div>
        <button
          onClick={() => {
            const mob = statBlockToMob(block, 3)
            send({
              type: 'mob_add',
              mob: { ...mob, posX: 20 + Math.random() * 60, posY: 20 + Math.random() * 60 },
            })
            setSpawned(true)
            setTimeout(() => setSpawned(false), 1200)
          }}
          className={`font-hud text-xs border px-2 py-1 transition-colors ${spawned ? 'border-green-700 text-green-400' : 'border-hud-border text-hud-muted hover:border-hud-accent hover:text-hud-accent'}`}
        >
          {spawned ? 'SPAWNED' : 'SPAWN'}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1 font-hud text-[10px] text-hud-muted">
        <span>HB {block.healthSlots}×{block.healthSlotValue}</span>
        <span>LVL {block.level}</span>
        <span>SIZE {block.sizeName}</span>
        <span>DR {block.dr}</span>
      </div>

      <div className="flex flex-col gap-1">
        {block.attacks.map((attack, index) => (
          <div key={index} className="font-hud text-xs text-hud-muted">
            <span className="text-hud-text">{attack.name}</span>: {attack.toHit} to hit, {attack.damage}, {attack.range}
          </div>
        ))}
      </div>

      {block.notes && <div className="font-hud text-[10px] text-hud-muted italic line-clamp-3">{block.notes}</div>}
    </div>
  )
}
