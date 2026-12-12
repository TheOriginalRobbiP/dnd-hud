import { useState } from 'react'
import type { AppState, CheckRequest, Crawler, StatKey, WSMessage } from '../../types'
import type { DirectMessage } from '../../hooks/useWebSocket'
import { StatusTab } from './StatusTab'
import { SkillsTab } from './SkillsTab'
import { GearTab, HotlistTab } from './GearTab'
import { LootTab } from './LootTab'
import { RulesTab } from './RulesTab'
import { JournalEditor } from './JournalEditor'
import { AchievementsTab } from './AchievementsTab'
import { SponsorsTab } from './SponsorsTab'
import { CheckModal } from '../shared/CheckModal'
import { CheckRequestModal } from './CheckRequestModal'
import { AccessibilityMenu } from '../shared/AccessibilityMenu'

type Tab = 'status' | 'skills' | 'gear' | 'loot' | 'hotlist' | 'rules' | 'journal' | 'achievements' | 'sponsors'

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'status', label: 'STATUS' },
  { id: 'skills', label: 'SKILLS' },
  { id: 'gear', label: 'GEAR' },
  { id: 'loot', label: 'LOOT' },
  { id: 'hotlist', label: 'HOTLIST' },
  { id: 'rules', label: 'RULES' },
  { id: 'journal', label: 'JOURNAL' },
  { id: 'achievements', label: 'ACHIEVEMENTS' },
  { id: 'sponsors', label: 'SPONSORS' },
]

interface CheckTarget {
  label: string
  stat: StatKey
  rank: number
  kind: 'unopposed' | 'opposed' | 'evade' | 'stat'
}

interface PlayerHUDProps {
  crawler: Crawler
  state: AppState
  send: (msg: WSMessage) => void
  activeCrawlerIds: string[]
  dmMessages?: DirectMessage[]
  onDMRead?: () => void
  onDMEcho?: (dm: DirectMessage) => void
  checkRequest?: CheckRequest | null
  onCheckRequestClose?: () => void
}

export function PlayerHUD({ crawler, state, send, checkRequest, onCheckRequestClose }: PlayerHUDProps) {
  const [tab, setTab] = useState<Tab>('status')
  const [checkTarget, setCheckTarget] = useState<CheckTarget | null>(null)

  const remaining = crawler.health.filter((slot) => !slot.marked).length
  const lootCount = state.lootQueue.filter((box) => box.assignedTo === crawler.id).length
  const lootReady = state.lootQueue.some(
    (box) => box.assignedTo === crawler.id && box.state === 'authorised' && state.floor.safeRoom,
  )

  return (
    <div className="h-screen flex flex-col bg-hud-bg font-sans overflow-hidden">
      {checkTarget && (
        <CheckModal
          crawler={crawler}
          label={checkTarget.label}
          stat={checkTarget.stat}
          rank={checkTarget.rank}
          kind={checkTarget.kind}
          defaultTarget={10 + crawler.floor + crawler.statMods.DEX}
          onClose={() => setCheckTarget(null)}
          send={send}
        />
      )}

      {checkRequest && (
        <CheckRequestModal
          request={checkRequest}
          crawler={crawler}
          send={send}
          onClose={() => onCheckRequestClose?.()}
        />
      )}

      <header className="border-b border-hud-border bg-hud-panel px-4 py-3 flex items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => {
              localStorage.removeItem('hud:role')
              window.location.pathname = `/c/${state.campaign?.slug ?? ''}`
            }}
            title="Leave crawler"
            aria-label="Leave crawler"
            className="w-8 h-8 flex items-center justify-center border border-hud-border rounded text-hud-muted hover:border-hud-accent hover:text-hud-accent transition-colors"
          >
            ⏏
          </button>
          <div className="min-w-0">
            <div className="font-hud text-lg text-hud-accent tracking-widest uppercase truncate">{crawler.crawlerName}</div>
            <div className="font-hud text-[0.8125rem] text-hud-muted truncate">
              LVL {crawler.level} {crawler.className || 'CRAWLER'} · {crawler.race || 'UNKNOWN'} · {crawler.playerName}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0">
          <AccessibilityMenu />
          <div className="text-right">
            <div className="font-hud text-xs text-hud-muted tracking-widest">HEALTH</div>
            <div className="font-hud text-sm text-hud-text">{remaining}/{crawler.health.length}</div>
          </div>
          <div className="text-right">
            <div className="font-hud text-xs text-hud-muted tracking-widest">POP</div>
            <div className="font-hud text-sm text-yellow-400">★ {crawler.popularity}</div>
          </div>
        </div>
      </header>

      <div className="md:hidden border-b border-hud-border bg-hud-panel px-2 py-1.5 flex-shrink-0">
        <select
          value={tab}
          onChange={(event) => setTab(event.target.value as Tab)}
          className="w-full bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none focus:border-hud-accent"
        >
          {TABS.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.label}{entry.id === 'loot' && lootCount > 0 ? ` (${lootCount})` : ''}
            </option>
          ))}
        </select>
      </div>

      <nav className="hidden md:flex border-b border-hud-border bg-hud-panel px-2 gap-1 overflow-x-auto flex-shrink-0">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            onClick={() => setTab(entry.id)}
            className={`font-hud text-[0.8125rem] tracking-widest px-3 py-2 border-b-2 transition-colors whitespace-nowrap ${
              tab === entry.id
                ? 'text-hud-accent border-hud-accent'
                : entry.id === 'loot' && lootReady
                  ? 'text-yellow-400 border-transparent hover:text-yellow-300'
                  : 'text-hud-muted border-transparent hover:text-hud-text'
            }`}
          >
            {entry.label}{entry.id === 'loot' && lootCount > 0 ? ` (${lootCount})` : ''}
          </button>
        ))}
      </nav>

      <main className="flex-1 overflow-y-auto p-4">
        {tab === 'status' && <StatusTab crawler={crawler} send={send} onCheck={setCheckTarget} />}
        {tab === 'skills' && <SkillsTab crawler={crawler} send={send} onCheck={setCheckTarget} />}
        {tab === 'gear' && <GearTab crawler={crawler} send={send} />}
        {tab === 'loot' && <LootTab crawler={crawler} state={state} send={send} />}
        {tab === 'hotlist' && <HotlistTab crawler={crawler} send={send} />}
        {tab === 'rules' && <RulesTab />}
        {tab === 'journal' && (
          <JournalEditor
            characterId={crawler.id}
            crawlerName={crawler.crawlerName}
            initialNotes={crawler.playerNotes}
            send={send}
          />
        )}
        {tab === 'achievements' && <AchievementsTab crawler={crawler} />}
        {tab === 'sponsors' && <SponsorsTab crawler={crawler} send={send} />}
      </main>
    </div>
  )
}
