import { useMemo, useState } from 'react'
import type { Crawler, StatKey, WSMessage } from '../../types'
import { statMod } from '../../shared/rules/stats'
import { DEGREE_COLOURS, DEGREE_LABELS, difficulty, pickRoll, resolveCheck } from '../../shared/rules/checks'
import type { CheckKind, RollMode } from '../../shared/rules/checks'

interface CheckModalProps {
  crawler: Crawler
  label: string
  stat: StatKey
  rank?: number
  kind: CheckKind
  defaultTarget?: number
  targetLabel?: string
  onClose: () => void
  send: (msg: WSMessage) => void
}

export function CheckModal({
  crawler,
  label,
  stat,
  rank = 0,
  kind,
  defaultTarget = 0,
  targetLabel = 'Target Evade',
  onClose,
  send,
}: CheckModalProps) {
  const floor = crawler.floor ?? 3
  const [opposedMod, setOpposedMod] = useState(0)
  const [target, setTarget] = useState(defaultTarget)
  const [mode, setMode] = useState<RollMode>('normal')
  const [first, setFirst] = useState<number | null>(null)
  const [second, setSecond] = useState<number | null>(null)
  const [sent, setSent] = useState(false)

  const modifier = statMod((crawler.enhancedStats ?? crawler.stats)[stat] ?? 4)
  const targetNumber = useMemo(() => {
    if (kind === 'evade') return target
    return difficulty({ kind, floor, antagonistMod: opposedMod })
  }, [kind, floor, opposedMod, target])

  const natural = first == null ? null : pickRoll(first, second ?? first, mode)
  const result = natural == null ? null : resolveCheck({ natural, statMod: modifier, rank, difficulty: targetNumber })

  const roll = () => {
    setFirst(1 + Math.floor(Math.random() * 20))
    setSecond(1 + Math.floor(Math.random() * 20))
    setSent(false)
  }

  const sendResult = () => {
    if (!result) return
    send({
      type: 'check_roll',
      result: {
        id: crypto.randomUUID(),
        at: Date.now(),
        actor: crawler.crawlerName,
        label,
        formula: `d20 ${modifier >= 0 ? '+' : ''}${modifier}${rank ? ` + ${rank}` : ''}`,
        natural: result.natural,
        total: result.total,
        difficulty: result.difficulty,
        degree: result.degree,
        notes: `Stat ${stat}${rank ? ` · Rank ${rank}` : ''}`,
      },
    })
    setSent(true)
  }

  return (
    <div className="fixed inset-0 bg-hud-bg/90 z-[60] flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-hud-panel border border-hud-border p-4 flex flex-col gap-4" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between">
          <div>
            <div className="font-hud text-hud-accent tracking-widest text-sm">{label}</div>
            <div className="font-hud text-xs text-hud-muted">{crawler.crawlerName} · {stat} {modifier >= 0 ? '+' : ''}{modifier} · Rank {rank}</div>
          </div>
          <button onClick={onClose} className="font-hud text-hud-muted hover:text-red-400">✕</button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {kind === 'opposed' && (
            <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
              OPPOSED MOD
              <input type="number" value={opposedMod} onChange={(event) => setOpposedMod(Number(event.target.value))} className={inputClass} />
            </label>
          )}
          {kind === 'evade' && (
            <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
              {targetLabel.toUpperCase()}
              <input type="number" value={target} onChange={(event) => setTarget(Number(event.target.value))} className={inputClass} />
            </label>
          )}
          <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
            ROLL MODE
            <select value={mode} onChange={(event) => setMode(event.target.value as RollMode)} className={inputClass}>
              <option value="normal">Normal</option>
              <option value="advantage">Advantage</option>
              <option value="disadvantage">Disadvantage</option>
            </select>
          </label>
        </div>

        <div className="border border-hud-border p-3 flex items-center justify-between">
          <div>
            <div className="font-hud text-xs text-hud-muted tracking-wider">DIFFICULTY</div>
            <div className="font-hud text-3xl text-hud-accent">{targetNumber}</div>
          </div>
          <div className="text-right">
            <div className="font-hud text-xs text-hud-muted">FORMULA</div>
            <div className="font-hud text-sm text-hud-text">d20 {modifier >= 0 ? '+' : ''}{modifier} {rank ? `+ ${rank}` : ''}</div>
          </div>
        </div>

        {result && (
          <div className="border p-3" style={{ borderColor: DEGREE_COLOURS[result.degree] }}>
            <div className="flex items-center justify-between">
              <div className="font-hud text-lg" style={{ color: DEGREE_COLOURS[result.degree] }}>{DEGREE_LABELS[result.degree]}</div>
              <div className="font-hud text-3xl text-hud-text">{result.total}</div>
            </div>
            <div className="font-hud text-xs text-hud-muted mt-1">
              d20 {result.natural} + {modifier} {rank ? `+ ${rank}` : ''} vs {targetNumber} ({result.margin >= 0 ? '+' : ''}{result.margin})
            </div>
            {mode !== 'normal' && <div className="font-hud text-xs text-hud-muted mt-1">Rolled {first} and {second}; kept {result.natural}.</div>}
          </div>
        )}

        <div className="flex gap-2">
          <button onClick={roll} className={primaryButton}>{result ? 'ROLL AGAIN' : 'ROLL d20'}</button>
          <button onClick={sendResult} disabled={!result || sent} className={secondaryButton}>
            {sent ? 'SENT' : 'SEND TO TABLE'}
          </button>
        </div>
      </div>
    </div>
  )
}

const inputClass = 'w-full bg-hud-bg border border-hud-border text-hud-text font-hud text-sm p-2 focus:border-hud-accent outline-none'
const primaryButton = 'flex-1 border border-hud-accent text-hud-accent font-hud text-sm py-2 hover:bg-hud-accent hover:text-hud-bg transition-colors'
const secondaryButton = 'flex-1 border border-hud-border text-hud-muted font-hud text-sm py-2 hover:border-hud-accent hover:text-hud-accent transition-colors disabled:opacity-40'
