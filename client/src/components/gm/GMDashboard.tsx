import { useEffect, useMemo, useState } from 'react'
import type { AppState, BoxType, Condition, Crawler, LootTier, StatKey, WSMessage } from '../../types'
import { HealthSlots } from '../shared/HealthSlots'
import { CheckModal } from '../shared/CheckModal'
import { CharacterWizard } from './CharacterWizard'
import { CrawlerEditor } from './CrawlerEditor'
import { LocationPanel } from './LocationPanel'
import { MissionPanel } from './MissionPanel'
import { CombatCockpit } from './CombatCockpit'
import { AdvancementPanel } from './AdvancementPanel'
import { AwardLibraryModal } from './AwardLibraryModal'
import { ContentBrowser } from './ContentBrowser'
import { GMCampaignSettings } from './GMCampaignSettings'
import { SoundboardPanel } from './SoundboardPanel'
import { AccessibilityMenu } from '../shared/AccessibilityMenu'
import { GMReferencePanel } from './GMReferencePanel'
import { EncounterBuilder } from './EncounterBuilder'
import type { EncounterSeed } from '../../data/missionDossiers'
import { CONDITION_TEMPLATES } from '../../shared/data/conditions'
import { BOX_TYPE_LABELS, LOOT_TIERS, LOOT_TIER_LABELS } from '../../shared/rules/loot'
import { statMod } from '../../shared/rules/stats'
import { difficulty } from '../../shared/rules/checks'
import { generateLoot, CATALOGUE, toGearItem, type CatalogueEntry } from '../../data/officialLoot'
import { copyRecap, downloadRecap } from '../../utils/recap'

type Tab = 'roster' | 'reference' | 'mission' | 'encounters' | 'location' | 'combat' | 'advancement' | 'checks' | 'loot' | 'clock' | 'content' | 'sound' | 'settings' | 'log'

interface GMDashboardProps {
  state: AppState
  send: (msg: WSMessage) => void
  activeCrawlerIds: string[]
}

interface CheckTarget {
  crawler: Crawler
  label: string
  stat: 'STR' | 'DEX' | 'CON' | 'INT' | 'CHA'
  rank: number
  kind: 'unopposed' | 'opposed' | 'evade' | 'stat'
}

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'roster', label: 'ROSTER' },
  { id: 'reference', label: 'REFERENCE' },
  { id: 'mission', label: 'MISSION' },
  { id: 'encounters', label: 'ENCOUNTERS' },
  { id: 'location', label: 'LOCATION' },
  { id: 'combat', label: 'COMBAT' },
  { id: 'advancement', label: 'ADVANCEMENT' },
  { id: 'checks', label: 'CHECKS' },
  { id: 'loot', label: 'LOOT' },
  { id: 'clock', label: 'CLOCK' },
  { id: 'content', label: 'CONTENT' },
  { id: 'sound', label: 'SOUND' },
  { id: 'settings', label: 'SETTINGS' },
  { id: 'log', label: 'LOG' },
]

export function GMDashboard({ state, send, activeCrawlerIds }: GMDashboardProps) {
  const [tab, setTab] = useState<Tab>('roster')
  const [showWizard, setShowWizard] = useState(false)
  const [checkTarget, setCheckTarget] = useState<CheckTarget | null>(null)
  const [editingCrawler, setEditingCrawler] = useState<Crawler | null>(null)
  const [rosterSearch, setRosterSearch] = useState('')
  const [broadcastLabel, setBroadcastLabel] = useState('SYSTEM')
  const [broadcastText, setBroadcastText] = useState('')
  const [encounterSeed, setEncounterSeed] = useState<EncounterSeed | null>(null)
  const [lastHealthAction, setLastHealthAction] = useState<{ charId: string; name: string; health: Crawler['health'] } | null>(null)

  const sessionActive = state.floor.sessionActive
  const activeCrawlers = state.crawlers.filter((crawler) => crawler.isActive !== false)
  const searchNeedle = rosterSearch.trim().toLowerCase()
  const visibleCrawlers = searchNeedle
    ? activeCrawlers.filter((crawler) =>
        [crawler.crawlerName, crawler.playerName, crawler.className, crawler.race].some((value) =>
          value?.toLowerCase().includes(searchNeedle),
        ),
      )
    : activeCrawlers
  const campaignId = state.campaign?.id

  return (
    <div className="min-h-screen flex flex-col bg-hud-bg font-sans" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      {showWizard && (
        <CharacterWizard
          campaignId={campaignId}
          onClose={() => setShowWizard(false)}
          onCreated={() => {
            send({ type: 'full_state_sync_request' })
            setShowWizard(false)
          }}
        />
      )}

      {checkTarget && (
        <CheckModal
          crawler={checkTarget.crawler}
          label={checkTarget.label}
          stat={checkTarget.stat}
          rank={checkTarget.rank}
          kind={checkTarget.kind}
          defaultTarget={10 + checkTarget.crawler.floor + statMod(checkTarget.crawler.enhancedStats?.DEX ?? checkTarget.crawler.stats.DEX)}
          onClose={() => setCheckTarget(null)}
          send={send}
        />
      )}

      {editingCrawler && (
        <CrawlerEditor
          crawler={editingCrawler}
          onClose={() => setEditingCrawler(null)}
          onSaved={() => setEditingCrawler(null)}
          send={send}
        />
      )}

      <header className="border-b border-hud-border px-4 py-3 flex items-center justify-between bg-hud-panel gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              localStorage.removeItem('hud:active_campaign_id')
              window.location.pathname = '/'
            }}
            title="Return to campaign selector"
            aria-label="Return to campaign selector"
            className="w-8 h-8 flex items-center justify-center border border-hud-border rounded text-hud-muted hover:border-hud-accent hover:text-hud-accent transition-colors font-bold"
          >
            ←
          </button>
          <div>
            <div className="text-[22px] font-extrabold leading-none tracking-tight text-hud-text">THE HUD</div>
            <div className="text-hud-accent text-[0.8125rem] font-bold mt-1 tracking-widest uppercase">
              {state.campaign?.name ?? 'GAME MASTER'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <AccessibilityMenu />
          <button
            onClick={() => setShowWizard(true)}
            className="font-hud text-xs border border-hud-border text-hud-muted px-3 py-1.5 hover:border-hud-accent hover:text-hud-accent transition-colors"
          >
            + ADD CRAWLER
          </button>
          <button
            onClick={() => send({ type: sessionActive ? 'session_stop' : 'session_start' })}
            className={`font-hud text-xs border px-3 py-1.5 transition-colors ${
              sessionActive
                ? 'border-green-700 text-green-400 hover:bg-green-950/30'
                : 'border-red-800 text-red-400 hover:bg-red-950/30'
            }`}
          >
            {sessionActive ? '● SESSION ACTIVE' : '○ START SESSION'}
          </button>
        </div>
      </header>

      <div className="md:hidden border-b border-hud-border bg-hud-panel px-3 py-2">
        <select
          value={tab}
          onChange={(event) => setTab(event.target.value as Tab)}
          className="w-full bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none focus:border-hud-accent"
        >
          {TABS.map((entry) => (
            <option key={entry.id} value={entry.id}>{entry.label}</option>
          ))}
        </select>
      </div>

      <nav className="hidden md:flex border-b border-hud-border bg-hud-panel px-3 gap-1 overflow-x-auto">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            onClick={() => setTab(entry.id)}
            className={`font-hud text-[0.8125rem] tracking-widest px-3 py-2 border-b-2 transition-colors whitespace-nowrap ${
              tab === entry.id ? 'text-hud-accent border-hud-accent' : 'text-hud-muted border-transparent hover:text-hud-text'
            }`}
          >
            {entry.label}
          </button>
        ))}
      </nav>

      <main className="flex-1 overflow-y-auto p-4">
        {tab === 'roster' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="font-hud text-sm text-hud-muted tracking-widest">
                FLOOR {state.floor.floorNumber} — {state.floor.neighbourhoodName.toUpperCase()}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  value={rosterSearch}
                  onChange={(event) => setRosterSearch(event.target.value)}
                  placeholder="Search crawlers..."
                  className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-1.5 outline-none focus:border-hud-accent w-40"
                />
                {lastHealthAction && (
                  <button
                    onClick={() => {
                      send({ type: 'health_set', charId: lastHealthAction.charId, health: lastHealthAction.health })
                      setLastHealthAction(null)
                    }}
                    className="font-hud text-xs border border-amber-800 text-amber-400 px-2 py-1 hover:bg-amber-950/30"
                  >
                    UNDO {lastHealthAction.name} HP
                  </button>
                )}
                <div className="font-hud text-xs text-hud-muted">
                  {activeCrawlers.length} CRAWLERS · {activeCrawlerIds.length} ONLINE
                </div>
              </div>
            </div>

            {activeCrawlers.length === 0 ? (
              <div className="border border-dashed border-hud-border p-10 text-center font-hud text-sm text-hud-muted">
                No crawlers in this campaign yet. Use + ADD CRAWLER to run the Level 10 intake.
              </div>
            ) : visibleCrawlers.length === 0 ? (
              <div className="border border-dashed border-hud-border p-10 text-center font-hud text-sm text-hud-muted">
                No crawlers match “{rosterSearch}”.
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                {visibleCrawlers.map((crawler) => (
                  <CrawlerCard
                    key={crawler.id}
                    crawler={crawler}
                    online={activeCrawlerIds.includes(crawler.id)}
                    send={send}
                    onCheck={setCheckTarget}
                    onEdit={() => setEditingCrawler(crawler)}
                    onHealthAction={(target) => setLastHealthAction({
                      charId: target.id,
                      name: target.crawlerName,
                      health: target.health.map((slot) => ({ ...slot })),
                    })}
                  />
                ))}
              </div>
            )}

            <MobsPanel mobs={state.floor.activeMobs} send={send} />
          </div>
        )}

        {tab === 'checks' && <ChecksPanel state={state} send={send} onCheck={setCheckTarget} />}
        {tab === 'location' && <LocationPanel state={state} send={send} />}
        {tab === 'reference' && <GMReferencePanel floor={state.floor.floorNumber} />}
        {tab === 'mission' && (
          <MissionPanel
            state={state}
            send={send}
            onBuildEncounter={(scene) => {
              if (!scene.encounter) return
              setEncounterSeed(scene.encounter)
              setTab('encounters')
            }}
          />
        )}
        {tab === 'encounters' && (
          <EncounterBuilder
            state={state}
            send={send}
            seed={encounterSeed}
            onSeedConsumed={() => setEncounterSeed(null)}
          />
        )}
        {tab === 'combat' && <CombatCockpit state={state} send={send} />}
        {tab === 'advancement' && <AdvancementPanel state={state} send={send} />}
        {tab === 'loot' && <LootPanel state={state} send={send} />}
        {tab === 'clock' && <ClockPanel state={state} send={send} />}
        {tab === 'content' && <ContentBrowser send={send} onClose={() => setTab('roster')} />}
        {tab === 'sound' && <SoundboardPanel send={send} />}
        {tab === 'settings' && <GMCampaignSettings campaign={state.campaign} onUpdateCampaign={() => {}} />}
        {tab === 'log' && (
          <div className="flex flex-col gap-4">
            <div className="border border-hud-border bg-hud-panel p-4 flex flex-col gap-2">
              <div className="font-hud text-xs text-hud-muted tracking-widest">BROADCAST TO TABLE</div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={broadcastLabel}
                  onChange={(event) => setBroadcastLabel(event.target.value)}
                  className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none"
                >
                  <option value="SYSTEM">SYSTEM</option>
                  <option value="ANNOUNCEMENT">ANNOUNCEMENT</option>
                  <option value="GM">GM</option>
                  <option value="WARNING">WARNING</option>
                </select>
                <input
                  value={broadcastText}
                  onChange={(event) => setBroadcastText(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return
                    const text = broadcastText.trim()
                    if (!text) return
                    send({ type: 'announcement', label: broadcastLabel, text })
                    setBroadcastText('')
                  }}
                  placeholder="Message to all players..."
                  className="flex-1 min-w-[220px] bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none focus:border-hud-accent"
                />
                <button
                  onClick={() => {
                    const text = broadcastText.trim()
                    if (!text) return
                    send({ type: 'announcement', label: broadcastLabel, text })
                    setBroadcastText('')
                  }}
                  className="font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg"
                >
                  SEND
                </button>
              </div>
              <div className="font-hud text-xs text-hud-muted">
                Players see this as a toast. It also appears in the session log and on the display feed.
              </div>
            </div>

            <div className="border border-hud-border bg-hud-panel p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="font-hud text-xs text-hud-muted tracking-widest">SESSION LOG</div>
                <RecapActions state={state} />
              </div>
              {state.gmLog.length === 0 ? (
                <div className="font-hud text-xs text-hud-muted italic">No events logged yet.</div>
              ) : (
                <div className="flex flex-col gap-1 font-mono text-[0.8125rem] text-hud-text">
                  {state.gmLog.map((entry, index) => (
                    <div key={`${index}-${entry.slice(0, 12)}`} className="border-b border-hud-border/20 pb-1">
                      {entry}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

// ── Session recap ─────────────────────────────────────────────
function RecapActions({ state }: { state: AppState }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex gap-2">
      <button
        onClick={() => downloadRecap(state)}
        className="font-hud text-xs border border-hud-accent text-hud-accent px-2 py-1 hover:bg-hud-accent hover:text-hud-bg"
      >
        DOWNLOAD RECAP
      </button>
      <button
        onClick={() => {
          void copyRecap(state).then((ok) => {
            if (!ok) return
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
          })
        }}
        className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
      >
        {copied ? 'COPIED' : 'COPY RECAP'}
      </button>
    </div>
  )
}

// ── Crawler card ──────────────────────────────────────────────
function CrawlerCard({
  crawler,
  online,
  send,
  onCheck,
  onEdit,
  onHealthAction,
}: {
  crawler: Crawler
  online: boolean
  send: (msg: WSMessage) => void
  onCheck: (target: CheckTarget) => void
  onEdit: () => void
  onHealthAction: (crawler: Crawler) => void
}) {
  const [damage, setDamage] = useState(10)
  const [conditionName, setConditionName] = useState(CONDITION_TEMPLATES[0]?.name ?? '')
  const [awardMode, setAwardMode] = useState<'achievement' | 'sponsor' | null>(null)

  const applyDamage = (amount: number) => {
    onHealthAction(crawler)
    send({ type: 'hb_damage', charId: crawler.id, damage: amount })
  }
  const applyHeal = (slots: number) => {
    onHealthAction(crawler)
    send({ type: 'hb_heal', charId: crawler.id, slots })
  }
  const revive = () => {
    onHealthAction(crawler)
    send({ type: 'revive', charId: crawler.id })
  }

  const addCondition = () => {
    const template = CONDITION_TEMPLATES.find((entry) => entry.name === conditionName)
    if (!template) return
    const condition: Condition = {
      id: crypto.randomUUID(),
      name: template.name,
      kind: template.kind,
      description: template.description,
      duration: template.duration,
      stackable: template.stackable,
      tickDamage: template.tickDamage,
    }
    send({ type: 'condition_add', charId: crawler.id, condition })
  }

  const skillCheck = (skillId: string) => {
    const skill = crawler.skills.find((entry) => entry.id === skillId)
    if (!skill) return
    onCheck({
      crawler,
      label: skill.name,
      stat: skill.stat ?? 'INT',
      rank: skill.rank,
      kind: skill.category === 'attack' ? 'evade' : skill.category === 'spell' ? 'opposed' : 'unopposed',
    })
  }

  return (
    <div className={`border bg-hud-panel p-4 flex flex-col gap-3 rounded-lg ${online ? 'border-hud-border' : 'border-red-900/50'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-hud text-base text-hud-accent tracking-wider uppercase truncate">{crawler.crawlerName}</div>
          <div className="font-hud text-xs text-hud-muted truncate">
            {crawler.playerName} · LVL {crawler.level} {crawler.className || 'CRAWLER'} · {crawler.race || 'UNKNOWN'}
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <div className={`font-hud text-[0.6875rem] tracking-widest ${online ? 'text-green-400' : 'text-red-400'}`}>
            {online ? '● ONLINE' : '○ OFFLINE'}
          </div>
          <div className="font-hud text-xs text-yellow-400">★ {crawler.popularity}</div>
        </div>
      </div>

      <div>
        <div className="flex justify-between font-hud text-xs text-hud-muted mb-1">
          <span>HEALTH BAR</span>
        </div>
        <HealthSlots health={crawler.health} showValues />
      </div>

      <div className="grid grid-cols-4 gap-1 font-hud text-xs text-hud-muted">
        <span>DR {crawler.dr}</span>
        <span>MOVE {crawler.move}</span>
        <span>MANA {crawler.currentMana}/{crawler.maxMana}</span>
        <span>{crawler.sizeName}</span>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <input
          type="number"
          value={damage}
          onChange={(event) => setDamage(Number(event.target.value))}
          className="w-16 bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-1 outline-none"
        />
        <button
          onClick={() => applyDamage(damage)}
          className="font-hud text-xs border border-red-900 text-red-400 px-2 py-1 hover:bg-red-950/30"
        >
          DAMAGE
        </button>
        {[1, 5, 10].map((amount) => (
          <button
            key={amount}
            onClick={() => applyDamage(amount)}
            className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-red-700 hover:text-red-400"
          >
            -{amount}
          </button>
        ))}
        {[1, 2].map((slots) => (
          <button
            key={slots}
            onClick={() => applyHeal(slots)}
            className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-green-700 hover:text-green-400"
          >
            +{slots}
          </button>
        ))}
        <button
          onClick={revive}
          className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
        >
          REVIVE
        </button>
      </div>

      <div className="flex flex-wrap gap-1">
        {(['hour', 'short', 'long', 'fullDay'] as const).map((kind) => (
          <button
            key={kind}
            onClick={() => send({ type: 'rest', charId: crawler.id, kind })}
            className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-cyan-600 hover:text-cyan-400"
          >
            {kind === 'fullDay' ? 'FULL DAY' : kind.toUpperCase()} REST
          </button>
        ))}
        <button
          onClick={() => send({ type: 'level_up', charId: crawler.id, levels: 1 })}
          className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-yellow-600 hover:text-yellow-400"
        >
          LEVEL UP
        </button>
      </div>

      <div>
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-1">CONDITIONS</div>
        <div className="flex flex-wrap gap-1 mb-2">
          {crawler.conditions.length === 0 && <span className="font-hud text-xs text-hud-muted italic">None</span>}
          {crawler.conditions.map((condition) => (
            <button
              key={condition.id}
              onClick={() => send({ type: 'condition_remove', charId: crawler.id, conditionId: condition.id })}
              title={`${condition.description} (${condition.duration})`}
              className={`font-hud text-xs border px-2 py-0.5 ${
                condition.kind === 'buff' ? 'border-green-800 text-green-400' : 'border-red-900 text-red-400'
              }`}
            >
              {condition.name} ✕
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          <select
            value={conditionName}
            onChange={(event) => setConditionName(event.target.value)}
            className="flex-1 bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-1 outline-none"
          >
            {CONDITION_TEMPLATES.map((template) => (
              <option key={template.name} value={template.name}>{template.name}</option>
            ))}
          </select>
          <button
            onClick={addCondition}
            className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
          >
            ADD
          </button>
        </div>
      </div>

      <div>
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-1">SKILLS</div>
        <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
          {crawler.skills.map((skill) => (
            <div key={skill.id} className="flex items-center gap-1">
              <button
                onClick={() => skillCheck(skill.id)}
                className="flex-1 text-left font-hud text-[0.8125rem] text-hud-text hover:text-hud-accent truncate"
                title="Roll a check"
              >
                {skill.name} <span className="text-hud-muted">R{skill.rank}</span>
              </button>
              <button
                onClick={() => send({ type: 'skill_mark', charId: crawler.id, skillId: skill.id })}
                className={`font-hud text-[0.6875rem] border px-1 ${skill.marked ? 'border-yellow-600 text-yellow-400' : 'border-hud-border text-hud-muted'}`}
                title="Mark for advancement"
              >
                {skill.marked ? '●' : '○'}
              </button>
              <button
                onClick={() => send({ type: 'skill_advance', charId: crawler.id, skillId: skill.id, roll: 1 + Math.floor(Math.random() * 20) })}
                className="font-hud text-[0.6875rem] border border-hud-border text-hud-muted px-1 hover:border-hud-accent hover:text-hud-accent"
                title="Roll advancement (d20)"
              >
                ADV
              </button>
            </div>
          ))}
          {crawler.skills.length === 0 && <span className="font-hud text-xs text-hud-muted italic">No skills</span>}
        </div>
      </div>

      <div>
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-1">ATTACKS</div>
        {crawler.attacks.length === 0 ? (
          <span className="font-hud text-xs text-hud-muted italic">No attacks</span>
        ) : (
          crawler.attacks.map((attack) => (
            <div key={attack.id} className="font-hud text-xs text-hud-muted">
              <span className="text-hud-text">{attack.name}</span> · {attack.baseDamageDice} {attack.damageType} · {attack.range}
            </div>
          ))
        )}
      </div>

      <div className="flex flex-wrap gap-1 border-t border-hud-border/40 pt-2">
        {(['STR', 'DEX', 'CON', 'INT', 'CHA'] as const).map((stat) => (
          <button
            key={stat}
            onClick={() => onCheck({ crawler, label: `${stat} Check`, stat, rank: 0, kind: 'stat' })}
            className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
          >
            {stat} {statMod(crawler.enhancedStats?.[stat] ?? crawler.stats[stat]) >= 0 ? '+' : ''}{statMod(crawler.enhancedStats?.[stat] ?? crawler.stats[stat])}
          </button>
        ))}
        <button
          onClick={() => setAwardMode('achievement')}
          className="font-hud text-xs border border-yellow-900 text-yellow-500 px-2 py-1 hover:bg-yellow-950/30"
        >
          AWARD
        </button>
        <button
          onClick={() => setAwardMode('sponsor')}
          className="font-hud text-xs border border-cyan-900 text-cyan-400 px-2 py-1 hover:bg-cyan-950/30"
        >
          SPONSOR
        </button>
        <button
          onClick={() => send({ type: 'popularity_update', charId: crawler.id, delta: -1 })}
          className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-yellow-700 hover:text-yellow-400"
        >
          ★ −1
        </button>
        <button
          onClick={() => send({ type: 'popularity_update', charId: crawler.id, delta: 1 })}
          className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-yellow-700 hover:text-yellow-400"
        >
          ★ +1
        </button>
        <button
          onClick={onEdit}
          className="font-hud text-xs border border-hud-accent text-hud-accent px-2 py-1 hover:bg-hud-accent hover:text-hud-bg"
        >
          EDIT
        </button>
      </div>

      {awardMode && (
        <AwardLibraryModal
          crawler={crawler}
          mode={awardMode}
          onClose={() => setAwardMode(null)}
          send={send}
        />
      )}
    </div>
  )
}

// ── Mobs ──────────────────────────────────────────────────────
function MobsPanel({ mobs, send }: { mobs: AppState['floor']['activeMobs']; send: (msg: WSMessage) => void }) {
  return (
    <div className="border border-hud-border bg-hud-panel p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="font-hud text-xs text-hud-muted tracking-widest">ACTIVE MOBS</div>
        <div className="font-hud text-xs text-hud-muted">Spawn from CONTENT</div>
      </div>
      {mobs.length === 0 ? (
        <div className="font-hud text-xs text-hud-muted italic">No mobs active.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {mobs.map((mob) => {
            const remaining = Math.max(0, mob.healthSlots - mob.markedSlots)
            return (
              <div key={mob.id} className="border border-hud-border/60 p-2 flex flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-hud text-xs text-hud-text truncate">{mob.name}</div>
                    <div className="font-hud text-[0.6875rem] text-hud-muted">
                      {mob.kind} · {mob.type} · LVL {mob.level} · DR {mob.dr}
                    </div>
                  </div>
                  <div className="font-hud text-xs text-hud-accent flex-shrink-0">
                    {remaining}/{mob.healthSlots} HB
                  </div>
                </div>
                <div className="font-hud text-[0.6875rem] text-hud-muted">
                  {mob.attacks.map((attack) => `${attack.name} ${attack.toHit} ${attack.damage}`).join(' · ') || 'No attacks'}
                </div>
                <div className="flex flex-wrap gap-1">
                  {[1, 5, 10].map((amount) => (
                    <button
                      key={amount}
                      onClick={() => send({ type: 'mob_damage', mobId: mob.id, damage: amount })}
                      className="font-hud text-[0.6875rem] border border-hud-border text-hud-muted px-1.5 py-0.5 hover:border-red-700 hover:text-red-400"
                    >
                      -{amount}
                    </button>
                  ))}
                  <button
                    onClick={() => send({ type: 'mob_heal', mobId: mob.id, slots: 1 })}
                    className="font-hud text-[0.6875rem] border border-hud-border text-hud-muted px-1.5 py-0.5 hover:border-green-700 hover:text-green-400"
                  >
                    +1
                  </button>
                  <button
                    onClick={() => send({ type: 'mob_remove', mobId: mob.id })}
                    className="font-hud text-[0.6875rem] border border-hud-border text-hud-muted px-1.5 py-0.5 hover:border-red-700 hover:text-red-400"
                  >
                    REMOVE
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Checks ────────────────────────────────────────────────────
function ChecksPanel({
  state,
  send,
  onCheck,
}: {
  state: AppState
  send: (msg: WSMessage) => void
  onCheck: (target: CheckTarget) => void
}) {
  const [crawlerId, setCrawlerId] = useState(state.crawlers[0]?.id ?? '')
  const [stat, setStat] = useState<StatKey>('INT')
  const [source, setSource] = useState('stat')
  const [kind, setKind] = useState<'stat' | 'unopposed' | 'opposed' | 'evade'>('stat')
  const [opposedMod, setOpposedMod] = useState(0)
  const [dcOverride, setDcOverride] = useState('')

  const crawler = state.crawlers.find((entry) => entry.id === crawlerId) ?? state.crawlers[0]
  const sourceSkill = source === 'stat' ? null : crawler?.skills.find((entry) => entry.id === source)
  const requestStat = sourceSkill?.stat ?? stat
  const rank = sourceSkill?.rank ?? 0
  const label = sourceSkill?.name ?? `${requestStat} Check`
  const computedDc = difficulty({ kind, floor: crawler?.floor ?? 3, antagonistMod: opposedMod })
  const difficultyValue = dcOverride.trim() === '' ? computedDc : Number(dcOverride) || computedDc

  const rolls = useMemo(() => [...state.rolls].reverse(), [state.rolls])

  const sendRequest = () => {
    if (!crawler) return
    send({
      type: 'check_request',
      request: {
        charId: crawler.id,
        label,
        stat: requestStat,
        rank,
        kind,
        difficulty: difficultyValue,
      },
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="border border-hud-border bg-hud-panel p-4 flex flex-col gap-3">
        <div className="font-hud text-xs text-hud-muted tracking-widest">ROLL OR REQUEST A CHECK</div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
            CRAWLER
            <select
              value={crawlerId}
              onChange={(event) => setCrawlerId(event.target.value)}
              className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none"
            >
              {state.crawlers.map((entry) => (
                <option key={entry.id} value={entry.id}>{entry.crawlerName}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
            SOURCE
            <select
              value={source}
              onChange={(event) => setSource(event.target.value)}
              className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none"
            >
              <option value="stat">Stat Check</option>
              {(crawler?.skills ?? []).map((skill) => (
                <option key={skill.id} value={skill.id}>{skill.name} (Rank {skill.rank})</option>
              ))}
            </select>
          </label>
          {source === 'stat' && (
            <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
              STAT
              <select
                value={stat}
                onChange={(event) => setStat(event.target.value as StatKey)}
                className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none"
              >
                {(['STR', 'DEX', 'CON', 'INT', 'CHA'] as const).map((key) => (
                  <option key={key} value={key}>{key}</option>
                ))}
              </select>
            </label>
          )}
          <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
            TYPE
            <select
              value={kind}
              onChange={(event) => setKind(event.target.value as typeof kind)}
              className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none"
            >
              <option value="stat">Stat (10 + Floor)</option>
              <option value="unopposed">Unopposed (10 + 2×Floor)</option>
              <option value="opposed">Opposed</option>
              <option value="evade">Evade</option>
            </select>
          </label>
          {kind === 'opposed' && (
            <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
              OPPOSED MOD
              <input
                type="number"
                value={opposedMod}
                onChange={(event) => setOpposedMod(Number(event.target.value))}
                className="w-20 bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none"
              />
            </label>
          )}
          <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
            DIFFICULTY
            <input
              type="number"
              value={dcOverride}
              placeholder={String(computedDc)}
              onChange={(event) => setDcOverride(event.target.value)}
              className="w-20 bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            disabled={!crawler}
            onClick={() => crawler && onCheck({ crawler, label, stat: requestStat, rank, kind })}
            className={secondaryButton}
          >
            ROLL FOR THEM
          </button>
          <button disabled={!crawler} onClick={sendRequest} className={primaryButton}>
            SEND CHECK REQUEST
          </button>
          <span className="font-hud text-xs text-hud-muted">
            The player must be online. Their result appears in the roll log.
          </span>
        </div>
      </div>

      <div className="border border-hud-border bg-hud-panel p-4">
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-3">ROLL LOG</div>
        {rolls.length === 0 ? (
          <div className="font-hud text-xs text-hud-muted italic">No checks rolled yet.</div>
        ) : (
          <div className="flex flex-col gap-1">
            {rolls.map((roll) => (
              <div key={roll.id} className="font-hud text-[0.8125rem] text-hud-text border-b border-hud-border/20 pb-1 flex justify-between gap-2">
                <span>{roll.actor} — {roll.label}</span>
                <span className="text-hud-muted">{roll.total} vs {roll.difficulty} · {roll.degree}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Loot ──────────────────────────────────────────────────────
function LootPanel({ state, send }: { state: AppState; send: (msg: WSMessage) => void }) {
  const [tier, setTier] = useState<LootTier>('bronze')
  const [boxType, setBoxType] = useState<BoxType>('adventurer')
  const [assignedTo, setAssignedTo] = useState(state.crawlers[0]?.id ?? '')
  const [catalogueTier, setCatalogueTier] = useState<LootTier>('bronze')
  const [grantTarget, setGrantTarget] = useState(state.crawlers[0]?.id ?? '')

  const createBox = () => {
    if (!assignedTo) return
    send({
      type: 'loot_assign',
      lootBox: {
        id: crypto.randomUUID(),
        tier,
        boxType,
        contents: generateLoot(tier, boxType),
        state: 'pending',
        assignedTo,
        assignedAt: Date.now(),
      },
    })
  }

  const grant = (entry: CatalogueEntry) => {
    if (!grantTarget) return
    send({ type: 'grant_item', charId: grantTarget, item: toGearItem(entry) })
  }

  const catalogueItems = CATALOGUE.filter((entry) => entry.tier === catalogueTier)

  return (
    <div className="flex flex-col gap-4">
      <div className="border border-hud-border bg-hud-panel p-4 flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
          TIER
          <select value={tier} onChange={(event) => setTier(event.target.value as LootTier)} className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none">
            {LOOT_TIERS.map((value) => <option key={value} value={value}>{LOOT_TIER_LABELS[value]}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
          BOX TYPE
          <select value={boxType} onChange={(event) => setBoxType(event.target.value as BoxType)} className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none">
            {Object.entries(BOX_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
          ASSIGN TO
          <select value={assignedTo} onChange={(event) => setAssignedTo(event.target.value)} className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none">
            {state.crawlers.map((crawler) => <option key={crawler.id} value={crawler.id}>{crawler.crawlerName}</option>)}
          </select>
        </label>
        <button onClick={createBox} disabled={!assignedTo} className="font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg disabled:opacity-40">
          CREATE BOX
        </button>
      </div>

      <div className="border border-hud-border bg-hud-panel p-4">
        <div className="font-hud text-xs text-hud-muted tracking-widest mb-1">PENDING BOXES</div>
        <div className="font-hud text-xs text-hud-muted mb-3">
          Official rule: boxes open only in a Safe Room. Safe Room is currently {state.floor.safeRoom ? 'ON' : 'OFF'}.
        </div>
        {state.lootQueue.length === 0 ? (
          <div className="font-hud text-xs text-hud-muted italic">No boxes in the queue.</div>
        ) : (
          <div className="flex flex-col gap-2">
            {state.lootQueue.map((box) => {
              const owner = state.crawlers.find((crawler) => crawler.id === box.assignedTo)
              return (
                <div key={box.id} className="border border-hud-border p-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-hud text-xs text-hud-text">{LOOT_TIER_LABELS[box.tier]} {BOX_TYPE_LABELS[box.boxType] ?? box.boxType}</div>
                    <div className="font-hud text-xs text-hud-muted">{owner?.crawlerName ?? 'Unassigned'} · {box.state}</div>
                    <details className="mt-1">
                      <summary className="font-hud text-xs text-hud-muted cursor-pointer select-none">
                        {box.contents.length} item(s)
                      </summary>
                      <ul className="list-disc pl-4 font-hud text-xs text-hud-muted">
                        {box.contents.map((item) => <li key={item.id}>{item.name}</li>)}
                      </ul>
                    </details>
                  </div>
                  <div className="flex gap-1">
                    {box.state === 'pending' && (
                      <button onClick={() => send({ type: 'loot_authorise', lootBoxId: box.id })} className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent">
                        AUTHORISE
                      </button>
                    )}
                    <button
                      onClick={() => send({ type: 'loot_opened', lootBoxId: box.id, charId: box.assignedTo })}
                      disabled={!state.floor.safeRoom}
                      className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-green-600 hover:text-green-400 disabled:opacity-40"
                    >
                      OPEN
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="border border-hud-border bg-hud-panel p-4">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
          <div>
            <div className="font-hud text-xs text-hud-muted tracking-widest">LOOT CATALOGUE</div>
            <div className="font-hud text-xs text-hud-muted">
              Browse the official-tier table. Grant a specific item directly to a crawler.
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
              TIER
              <select value={catalogueTier} onChange={(event) => setCatalogueTier(event.target.value as LootTier)} className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none">
                {LOOT_TIERS.map((value) => <option key={value} value={value}>{LOOT_TIER_LABELS[value]}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
              GRANT TO
              <select value={grantTarget} onChange={(event) => setGrantTarget(event.target.value)} className="bg-hud-bg border border-hud-border text-hud-text font-hud text-xs p-2 outline-none">
                {state.crawlers.map((crawler) => <option key={crawler.id} value={crawler.id}>{crawler.crawlerName}</option>)}
              </select>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-2 max-h-[520px] overflow-y-auto pr-1">
          {catalogueItems.map((entry) => (
            <div key={entry.name} className="border border-hud-border/60 p-2 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-hud text-xs text-hud-text">{entry.name}</div>
                <div className="font-hud text-[0.6875rem] text-hud-muted uppercase">
                  {entry.category}{entry.slot ? ` · ${entry.slot}` : ''}
                </div>
                <div className="font-hud text-xs text-hud-muted">{entry.description}</div>
              </div>
              <button
                onClick={() => grant(entry)}
                disabled={!grantTarget}
                className="font-hud text-[0.6875rem] border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent disabled:opacity-40 flex-shrink-0"
              >
                GRANT
              </button>
            </div>
          ))}
        </div>
        <div className="font-hud text-xs text-hud-muted mt-2">
          Granting bypasses the box and Safe Room flow and adds the item straight to the crawler's inventory.
        </div>
      </div>
    </div>
  )
}

// ── Clock / session ───────────────────────────────────────────
function ClockPanel({ state, send }: { state: AppState; send: (msg: WSMessage) => void }) {
  const [day, setDay] = useState(state.floor.dungeonDay)
  const [hour, setHour] = useState(state.floor.dungeonHour)
  const [duration, setDuration] = useState(state.floor.floorDurationHours)
  const [snapshots, setSnapshots] = useState<Array<{ id: string; name: string; createdAt: string }>>([])
  const [snapshotError, setSnapshotError] = useState<string | null>(null)
  const campaignId = state.campaign?.id

  const loadSnapshots = async () => {
    if (!campaignId) return
    const token = localStorage.getItem('hud:gm_token')
    if (!token) {
      setSnapshotError('GM login required to list snapshots.')
      return
    }
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/snapshots`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error(`Could not load snapshots (${res.status}).`)
      setSnapshots(await res.json())
      setSnapshotError(null)
    } catch (error) {
      setSnapshotError(error instanceof Error ? error.message : 'Could not load snapshots.')
    }
  }

  useEffect(() => {
    void loadSnapshots()
  }, [campaignId])

  const saveSnapshot = () => {
    const name = prompt('Snapshot name?')
    if (!name?.trim()) return
    send({ type: 'session_snapshot_save', name: name.trim() })
    setTimeout(() => void loadSnapshots(), 800)
  }

  const restoreSnapshot = (snapshot: { id: string; name: string }) => {
    if (!confirm(`Restore "${snapshot.name}"? This overwrites the current crawler sheets and floor state.`)) return
    send({ type: 'session_snapshot_load', snapshotId: snapshot.id })
    setTimeout(() => void loadSnapshots(), 800)
  }

  const deleteSnapshot = async (snapshot: { id: string; name: string }) => {
    if (!campaignId) return
    if (!confirm(`Delete snapshot "${snapshot.name}"? This cannot be undone.`)) return
    const token = localStorage.getItem('hud:gm_token')
    if (!token) {
      setSnapshotError('GM login required to delete snapshots.')
      return
    }
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/snapshots/${snapshot.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error(`Could not delete snapshot (${res.status}).`)
      await loadSnapshots()
    } catch (error) {
      setSnapshotError(error instanceof Error ? error.message : 'Could not delete snapshot.')
    }
  }

  return (
    <div className="flex flex-col gap-4 max-w-2xl">
      <div className="border border-hud-border bg-hud-panel p-4 flex flex-col gap-3">
        <div className="font-hud text-xs text-hud-muted tracking-widest">DUNGEON CLOCK</div>
        <div className="grid grid-cols-3 gap-2">
          <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
            DAY
            <input type="number" value={day} onChange={(event) => setDay(Number(event.target.value))} className="bg-hud-bg border border-hud-border text-hud-text font-hud text-sm p-2 outline-none" />
          </label>
          <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
            HOUR
            <input type="number" value={hour} onChange={(event) => setHour(Number(event.target.value))} className="bg-hud-bg border border-hud-border text-hud-text font-hud text-sm p-2 outline-none" />
          </label>
          <label className="flex flex-col gap-1 font-hud text-xs text-hud-muted">
            FLOOR HOURS
            <input type="number" value={duration} onChange={(event) => setDuration(Number(event.target.value))} className="bg-hud-bg border border-hud-border text-hud-text font-hud text-sm p-2 outline-none" />
          </label>
        </div>
        <button
          onClick={() => send({ type: 'clock_update', dungeonDay: day, dungeonHour: hour, floorDurationHours: duration })}
          className="font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg"
        >
          SET CLOCK
        </button>
      </div>

      <div className="border border-hud-border bg-hud-panel p-4 flex flex-col gap-3">
        <div className="font-hud text-xs text-hud-muted tracking-widest">SAFE ROOM</div>
        <button
          onClick={() => send({ type: 'clock_update', safeRoom: !state.floor.safeRoom })}
          className={`font-hud text-xs border px-3 py-2 ${state.floor.safeRoom ? 'border-green-600 text-green-400' : 'border-hud-border text-hud-muted'}`}
        >
          {state.floor.safeRoom ? 'SAFE ROOM ON' : 'SAFE ROOM OFF'}
        </button>
        <div className="font-hud text-xs text-hud-muted">Loot boxes can only be opened while the Safe Room is on.</div>
      </div>

      <div className="border border-hud-border bg-hud-panel p-4 flex flex-col gap-3">
        <div className="font-hud text-xs text-hud-muted tracking-widest">SESSION</div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => send({ type: 'session_start' })} className="font-hud text-xs border border-green-700 text-green-400 px-3 py-2 hover:bg-green-950/30">START</button>
          <button onClick={() => send({ type: 'session_stop' })} className="font-hud text-xs border border-red-800 text-red-400 px-3 py-2 hover:bg-red-950/30">STOP</button>
          <button onClick={() => send({ type: 'session_reset' })} className="font-hud text-xs border border-amber-800 text-amber-400 px-3 py-2 hover:bg-amber-950/30">RESET</button>
          <button
            onClick={saveSnapshot}
            className="font-hud text-xs border border-hud-border text-hud-muted px-3 py-2 hover:border-hud-accent hover:text-hud-accent"
          >
            SAVE SNAPSHOT
          </button>
        </div>
      </div>

      <div className="border border-hud-border bg-hud-panel p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="font-hud text-xs text-hud-muted tracking-widest">SNAPSHOTS</div>
          <button
            onClick={() => void loadSnapshots()}
            className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
          >
            REFRESH
          </button>
        </div>

        {snapshotError && (
          <div className="font-hud text-xs text-red-400 border border-red-900 px-2 py-1">{snapshotError}</div>
        )}

        {snapshots.length === 0 ? (
          <div className="font-hud text-xs text-hud-muted italic">
            No saved snapshots yet. Save one before a risky scene.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {snapshots.map((snapshot) => (
              <div key={snapshot.id} className="border border-hud-border/60 p-2 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-hud text-xs text-hud-text truncate">{snapshot.name}</div>
                  <div className="font-hud text-[0.6875rem] text-hud-muted">
                    {new Date(snapshot.createdAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button
                    onClick={() => restoreSnapshot(snapshot)}
                    className="font-hud text-[0.6875rem] border border-hud-accent text-hud-accent px-2 py-1 hover:bg-hud-accent hover:text-hud-bg"
                  >
                    LOAD
                  </button>
                  <button
                    onClick={() => void deleteSnapshot(snapshot)}
                    className="font-hud text-[0.6875rem] border border-red-900 text-red-400 px-2 py-1 hover:bg-red-950/30"
                  >
                    DELETE
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="font-hud text-xs text-hud-muted">
          Loading a snapshot restores crawler sheets, Health Bars, conditions, popularity, the floor, and the roll log.
          Loot boxes and deleted crawlers are not restored.
        </div>
      </div>

      <div className="border border-hud-border bg-hud-panel p-4 flex flex-col gap-3">
        <div className="font-hud text-xs text-hud-muted tracking-widest">TABLE LINKS</div>
        <TableLink label="PLAYER LOBBY" value={`${window.location.origin}/c/${state.campaign?.slug ?? ''}`} />
        <TableLink label="DISPLAY FEED" value={`${window.location.origin}/display?campaignId=${state.campaign?.id ?? ''}`} />
      </div>
    </div>
  )
}

function TableLink({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex flex-col gap-1">
      <div className="font-hud text-xs text-hud-muted">{label}</div>
      <div className="flex gap-1">
        <input
          readOnly
          value={value}
          className="flex-1 bg-hud-bg border border-hud-border text-hud-text font-mono text-xs p-2 outline-none"
        />
        <button
          onClick={() => {
            navigator.clipboard?.writeText(value).then(() => {
              setCopied(true)
              setTimeout(() => setCopied(false), 1200)
            }).catch(() => {})
          }}
          className="font-hud text-xs border border-hud-border text-hud-muted px-2 py-1 hover:border-hud-accent hover:text-hud-accent"
        >
          {copied ? 'COPIED' : 'COPY'}
        </button>
      </div>
    </div>
  )
}

const primaryButton = 'font-hud text-xs border border-hud-accent text-hud-accent px-3 py-2 hover:bg-hud-accent hover:text-hud-bg disabled:opacity-40'
const secondaryButton = 'font-hud text-xs border border-hud-border text-hud-muted px-3 py-2 hover:border-hud-accent hover:text-hud-accent disabled:opacity-40'
