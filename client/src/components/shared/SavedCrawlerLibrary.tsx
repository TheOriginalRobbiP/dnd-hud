import type { Crawler } from '../../types'
import { getCrawlerPortrait } from '../../utils/portraits'

interface SavedCrawlerLibraryProps {
  crawlers: Crawler[]
  onSelect: (crawler: Crawler) => void
  onCancel: () => void
}

export function SavedCrawlerLibrary({ crawlers, onSelect, onCancel }: SavedCrawlerLibraryProps) {
  const savedCrawlers = crawlers.filter((c) => c.slot === null || c.slot === undefined)

  return (
    <div className="bg-hud-panel border border-hud-border rounded-xl p-6 w-full max-w-lg flex flex-col overflow-hidden max-h-[80vh]">
      <div className="border-b border-hud-border pb-3 mb-4 flex justify-between items-center flex-shrink-0">
        <div>
          <h3 className="font-hud text-base text-hud-accent tracking-widest font-bold uppercase">📁 CRAWLER RECONSTRUCTION</h3>
          <p className="font-hud text-[10px] text-hud-muted tracking-wider uppercase mt-1">BORANT ARCHIVED CRAWLER BANK</p>
        </div>
        <button
          onClick={onCancel}
          className="font-hud text-[10px] border border-hud-border text-hud-muted px-2.5 py-1 hover:border-red-800 hover:text-red-400 transition-colors uppercase rounded"
        >
          ✕ CANCEL
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin">
        {savedCrawlers.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-hud-border/40 rounded-lg">
            <p className="font-hud text-xs text-hud-muted italic">No archived crawlers found in this sector's database.</p>
            <p className="font-hud text-[10px] text-hud-muted/50 mt-1 uppercase">Use the wizard to construct a fresh soul from scratch.</p>
          </div>
        ) : (
          savedCrawlers.map((crawler) => {
            const portrait = getCrawlerPortrait(crawler.crawlerName, crawler.portrait)
            const remaining = crawler.health.filter((slot) => !slot.marked).length
            return (
              <div
                key={crawler.id}
                className="border border-hud-border/60 bg-hud-bg/30 p-3 rounded-lg flex gap-4 hover:border-hud-accent/60 transition-colors group relative"
              >
                <div className="w-16 h-22 border border-hud-border overflow-hidden relative bg-black/40 flex-shrink-0 rounded-md">
                  {portrait ? (
                    <img src={portrait} alt={crawler.crawlerName} className="w-full h-full object-contain object-center opacity-85 group-hover:opacity-100 transition-opacity" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-hud text-2xl text-hud-muted">?</div>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-hud text-sm text-hud-accent tracking-widest font-extrabold uppercase truncate">
                        {crawler.crawlerName}
                      </span>
                      <span className="font-hud text-[9px] text-hud-muted bg-hud-panel px-1.5 py-0.5 border border-hud-border/20 rounded">
                        LVL {crawler.level} {crawler.className || 'CRAWLER'}
                      </span>
                    </div>
                    <div className="font-hud text-[11px] text-hud-muted mt-0.5">Player: {crawler.playerName}</div>
                  </div>

                  <div className="flex gap-2 text-[10px] font-mono opacity-80 mt-1 text-hud-muted">
                    <span>HB {remaining}/{crawler.health.length}</span>
                    <span>·</span>
                    <span>MANA {crawler.currentMana}/{crawler.maxMana}</span>
                    <span>·</span>
                    <span className="text-yellow-500">★ {crawler.popularity}</span>
                  </div>

                  <button
                    onClick={() => onSelect(crawler)}
                    className="mt-2 self-start font-hud text-[10px] border border-hud-accent text-hud-accent px-3 py-1 hover:bg-hud-accent hover:text-hud-bg transition-colors"
                  >
                    SELECT CRAWLER
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
