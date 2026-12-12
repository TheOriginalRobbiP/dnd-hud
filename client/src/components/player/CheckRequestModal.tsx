import { useState } from 'react'
import type { CheckRequest, Crawler, WSMessage } from '../../types'
import { statMod } from '../../shared/rules/stats'
import { DEGREE_COLOURS, DEGREE_LABELS, resolveCheck } from '../../shared/rules/checks'

interface CheckRequestModalProps {
  request: CheckRequest
  crawler: Crawler
  send: (msg: WSMessage) => void
  onClose: () => void
}

export function CheckRequestModal({ request, crawler, send, onClose }: CheckRequestModalProps) {
  const modifier = statMod((crawler.enhancedStats ?? crawler.stats)[request.stat] ?? 4)
  const [natural, setNatural] = useState<number | null>(null)
  const [sent, setSent] = useState(false)

  const result = natural == null
    ? null
    : resolveCheck({ natural, statMod: modifier, rank: request.rank, difficulty: request.difficulty })

  const roll = () => {
    setNatural(1 + Math.floor(Math.random() * 20))
    setSent(false)
  }

  const sendResult = () => {
    if (!result || sent) return
    send({
      type: 'check_roll',
      result: {
        id: crypto.randomUUID(),
        at: Date.now(),
        actor: crawler.crawlerName,
        label: request.label,
        formula: `d20 ${modifier >= 0 ? '+' : ''}${modifier}${request.rank ? ` + ${request.rank}` : ''}`,
        natural: result.natural,
        total: result.total,
        difficulty: result.difficulty,
        degree: result.degree,
        notes: `GM-requested ${request.kind} check`,
      },
    })
    setSent(true)
  }

  return (
    <div className="fixed inset-0 bg-hud-bg/90 z-[70] flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-hud-panel border border-hud-accent p-4 flex flex-col gap-4" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <div className="font-hud text-[10px] text-hud-muted tracking-widest">GM CHECK REQUEST</div>
            <div className="font-hud text-lg text-hud-accent">{request.label}</div>
            <div className="font-hud text-xs text-hud-muted">
              {crawler.crawlerName} · {request.stat} {modifier >= 0 ? '+' : ''}{modifier}{request.rank ? ` · Rank ${request.rank}` : ''}
            </div>
          </div>
          <button onClick={onClose} className="font-hud text-hud-muted hover:text-red-400">✕</button>
        </div>

        <div className="border border-hud-border p-3 flex items-center justify-between">
          <div>
            <div className="font-hud text-[10px] text-hud-muted tracking-wider">DIFFICULTY</div>
            <div className="font-hud text-3xl text-hud-accent">{request.difficulty}</div>
          </div>
          <div className="text-right">
            <div className="font-hud text-[10px] text-hud-muted">ROLL</div>
            <div className="font-hud text-sm text-hud-text">
              d20 {modifier >= 0 ? '+' : ''}{modifier}{request.rank ? ` + ${request.rank}` : ''}
            </div>
          </div>
        </div>

        {result && (
          <div className="border p-3" style={{ borderColor: DEGREE_COLOURS[result.degree] }}>
            <div className="flex items-center justify-between">
              <div className="font-hud text-lg" style={{ color: DEGREE_COLOURS[result.degree] }}>
                {DEGREE_LABELS[result.degree]}
              </div>
              <div className="font-hud text-3xl text-hud-text">{result.total}</div>
            </div>
            <div className="font-hud text-xs text-hud-muted mt-1">
              d20 {result.natural} + {modifier} {request.rank ? `+ ${request.rank}` : ''} vs {request.difficulty} ({result.margin >= 0 ? '+' : ''}{result.margin})
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <button onClick={roll} className={primaryButton}>{result ? 'ROLL AGAIN' : 'ROLL d20'}</button>
          <button onClick={sendResult} disabled={!result || sent} className={secondaryButton}>
            {sent ? 'SENT TO TABLE' : 'SEND RESULT'}
          </button>
        </div>
      </div>
    </div>
  )
}

const primaryButton = 'flex-1 border border-hud-accent text-hud-accent font-hud text-sm py-2 hover:bg-hud-accent hover:text-hud-bg transition-colors'
const secondaryButton = 'flex-1 border border-hud-border text-hud-muted font-hud text-sm py-2 hover:border-hud-accent hover:text-hud-accent transition-colors disabled:opacity-40'
