import type { Crawler, WSMessage } from '../../types'

interface SponsorsTabProps {
  crawler: Crawler
  send: (msg: WSMessage) => void
}

export function SponsorsTab({ crawler, send }: SponsorsTabProps) {
  return (
    <div className="flex flex-col gap-3 max-w-4xl">
      <div className="font-hud text-xs text-hud-muted tracking-widest">SPONSORS · {crawler.sponsors.length}</div>
      {crawler.sponsors.length === 0 ? (
        <div className="border border-dashed border-hud-border p-8 text-center font-hud text-xs text-hud-muted italic">
          No sponsor deals yet. Popularity attracts attention.
        </div>
      ) : (
        crawler.sponsors.map((sponsor) => (
          <div key={sponsor.id} className="border border-hud-border bg-hud-panel p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-hud text-sm text-hud-accent">{sponsor.name}</div>
              <div className={`font-hud text-[10px] uppercase ${sponsor.isActive ? 'text-green-400' : 'text-hud-muted'}`}>
                {sponsor.isActive ? 'ACTIVE' : 'INACTIVE'}
              </div>
            </div>
            <div className="font-hud text-[10px] text-hud-muted mt-1">{sponsor.description}</div>
            <div className="font-hud text-[10px] text-yellow-400 mt-1">Benefit: {sponsor.benefit}</div>
            <button
              onClick={() => send({ type: 'sponsor_set', charId: crawler.id, sponsor: { ...sponsor, isActive: !sponsor.isActive } })}
              className="mt-2 font-hud text-[10px] border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
            >
              {sponsor.isActive ? 'DEACTIVATE' : 'ACTIVATE'}
            </button>
          </div>
        ))
      )}
    </div>
  )
}
