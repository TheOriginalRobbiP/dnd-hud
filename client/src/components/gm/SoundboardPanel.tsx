import { useState } from 'react'
import type { WSMessage } from '../../types'

interface SoundboardPanelProps {
  send: (msg: WSMessage) => void
}

interface SoundLine {
  id: string
  label: string
  category: string
}

const INITIAL_LINES: SoundLine[] = [
  { id: 'session_start',       label: 'Session Start',    category: 'Session' },
  { id: 'session_stop',        label: 'Session Stop',     category: 'Session' },
  { id: 'announcement_seizure',label: 'Syndicate Seizure',category: 'Announcements' },
  { id: 'announcement_floor1', label: 'Floor 1 Entry',      category: 'Announcements' },
  { id: 'room_generic',        label: 'Room Enter',       category: 'Room' },
  { id: 'room_boss',           label: 'Boss Room',        category: 'Room' },
  { id: 'room_trap',           label: 'Trap Room',        category: 'Room' },
  { id: 'room_loot',           label: 'Loot Room',        category: 'Room' },
  { id: 'room_safe',           label: 'Safe Room',        category: 'Room' },
  { id: 'room_narrative',      label: 'Narrative Room',   category: 'Room' },
  { id: 'achievement_standard',label: 'Achievement',      category: 'Achievement' },
  { id: 'achievement_rare',    label: 'Rare Achievement', category: 'Achievement' },
  { id: 'loot_box',            label: 'Loot Box',         category: 'Loot' },
  { id: 'loot_legendary',      label: 'Legendary Drop',   category: 'Loot' },
  { id: 'timer_30s',           label: '30s Warning',      category: 'Timer' },
  { id: 'timer_expired',       label: 'Timer Expired',    category: 'Timer' },
  { id: 'ai_favour',           label: 'Favour Granted',   category: 'AI Favor' },
  { id: 'ai_favour_spent',     label: 'Favour Spent',     category: 'AI Favor' },
]

const CATEGORY_COLOURS: Record<string, string> = {
  'Session':       'border-hud-accent text-hud-accent',
  'Announcements': 'border-pink-400 text-pink-400',
  'Room':          'border-blue-400 text-blue-400',
  'Achievement':   'border-yellow-400 text-yellow-400',
  'Loot':          'border-green-400 text-green-400',
  'Timer':         'border-red-400 text-red-400',
  'AI Favor':     'border-purple-400 text-purple-400',
  'Dynamic AI':    'border-amber-400 text-amber-400',
}

const KOKORO_SPEAKERS = [
  { value: 'bm_george',   label: 'George (UK Male Announcer)' },
  { value: 'bm_lewis',    label: 'Lewis (UK Male Warm)' },
  { value: 'bf_emma',     label: 'Emma (UK Female)' },
  { value: 'bf_isabella', label: 'Isabella (UK Female)' },
  { value: 'am_adam',     label: 'Adam (US Male)' },
  { value: 'am_michael',  label: 'Michael (US Male)' },
  { value: 'af_bella',    label: 'Bella (US Female Display)' },
  { value: 'af_sarah',    label: 'Sarah (US Female Standard)' },
]

export function SoundboardPanel({ send }: SoundboardPanelProps) {
  const [playing, setPlaying] = useState<string | null>(null)
  const [volume, setVolume] = useState(0.8)
  
  // Custom generation inputs
  const [ttsText, setTtsText] = useState('')
  const [speaker, setSpeaker] = useState('bm_george')
  const [label, setLabel] = useState('')
  const [generating, setGenerating] = useState(false)
  const [genStatus, setGenStatus] = useState<string | null>(null)
  
  // Dynamic lines generated during this session
  const [dynamicLines, setDynamicLines] = useState<SoundLine[]>([])

  const allLines = [...INITIAL_LINES, ...dynamicLines]
  const categories = Array.from(new Set(allLines.map(l => l.category)))

  const play = (lineId: string) => {
    // Broadcast to all clients via WS so display screen plays it too
    send({ type: 'play_sound', soundId: lineId } as WSMessage)

    // Also play locally for GM preview
    const audio = new Audio(`/audio/${lineId}.mp3`)
    audio.volume = volume
    setPlaying(lineId)
    audio.play()
    audio.onended = () => setPlaying(null)
    audio.onerror = () => setPlaying(null)
  }

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ttsText.trim()) return

    setGenerating(true)
    setGenStatus('GENERATING...')

    const safeLabel = label.trim() || `AI Line ${dynamicLines.length + 1}`
    const safeFilename = `dynamic_${safeLabel.toLowerCase().replace(/[^a-z0-9_]/g, '_')}`

    try {
      const token = localStorage.getItem('hud:gm_token')
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (token) headers.Authorization = `Bearer ${token}`
      const response = await fetch('/api/audio/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: ttsText,
          speaker,
          filename: safeFilename
        })
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate')
      }

      setGenStatus('SUCCESS!')
      
      // Add to dynamic list so it shows up in the soundboard list
      const newSound: SoundLine = {
        id: safeFilename,
        label: safeLabel,
        category: 'Dynamic AI'
      }
      setDynamicLines(prev => [...prev.filter(l => l.id !== safeFilename), newSound])

      // Automatically play the newly generated sound!
      setTimeout(() => {
        play(safeFilename)
        setGenStatus(null)
        setTtsText('')
        setLabel('')
      }, 500)

    } catch (error: any) {
      console.error(error)
      setGenStatus(`ERROR: ${error.message || 'Generation failed'}`)
      setTimeout(() => setGenStatus(null), 4000)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 p-4 flex-1 overflow-y-auto pb-12">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="font-hud text-hud-accent tracking-widest text-sm">SYSTEM AI — SOUNDBOARD</h2>
        <div className="flex items-center gap-2">
          <span className="font-hud text-hud-muted text-xs">VOL</span>
          <input
            type="range"
            min={0} max={1} step={0.05}
            value={volume}
            onChange={e => setVolume(Number(e.target.value))}
            className="w-20 accent-hud-accent"
          />
          <span className="font-hud text-hud-muted text-xs w-6">{Math.round(volume * 100)}</span>
        </div>
      </div>

      {/* Local AI voice generator */}
      <form onSubmit={handleGenerate} className="border border-hud-border border-opacity-40 p-3 bg-white/5 flex flex-col gap-3 rounded">
        <p className="font-hud text-xs tracking-widest text-hud-accent uppercase">
          Local AI Voice Generator (Kokoro)
        </p>

        <textarea
          value={ttsText}
          onChange={e => setTtsText(e.target.value)}
          placeholder="Enter lines for the AI announcer to speak..."
          className="bg-black/40 border border-hud-border border-opacity-30 p-2 font-mono text-xs text-white rounded resize-none h-16 focus:border-hud-accent focus:outline-none"
          disabled={generating}
        />

        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label className="font-hud text-[10px] text-hud-muted">SPEAKER</label>
            <select
              value={speaker}
              onChange={e => setSpeaker(e.target.value)}
              className="bg-black/60 border border-hud-border border-opacity-30 p-1.5 font-hud text-xs text-white rounded focus:border-hud-accent focus:outline-none"
              disabled={generating}
            >
              {KOKORO_SPEAKERS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-hud text-[10px] text-hud-muted">LABEL (ID)</label>
            <input
              type="text"
              value={label}
              onChange={e => setLabel(e.target.value)}
              placeholder="e.g. Warning Room 5"
              className="bg-black/60 border border-hud-border border-opacity-30 p-1.5 font-hud text-xs text-white rounded focus:border-hud-accent focus:outline-none"
              disabled={generating}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={generating || !ttsText.trim()}
          className={`font-hud text-xs py-2 px-3 border transition-all rounded uppercase tracking-wider
            ${generating 
              ? 'border-hud-accent text-hud-accent bg-hud-accent/10 animate-pulse'
              : !ttsText.trim()
                ? 'border-hud-border border-opacity-20 text-hud-muted cursor-not-allowed'
                : 'border-hud-accent text-hud-accent hover:bg-hud-accent/10'
            }`}
        >
          {genStatus || 'Generate & Play Line'}
        </button>
      </form>

      {/* Categories */}
      {categories.map(cat => (
        <div key={cat} className="mt-2">
          <p className={`font-hud text-xs tracking-widest mb-2 ${CATEGORY_COLOURS[cat] ?? 'text-hud-muted'}`}>
            {cat.toUpperCase()}
          </p>
          <div className="flex flex-wrap gap-2">
            {allLines.filter(l => l.category === cat).map(line => {
              const isPlaying = playing === line.id
              const colour = CATEGORY_COLOURS[cat] ?? 'border-hud-border text-hud-muted'
              return (
                <button
                  key={line.id}
                  onClick={() => play(line.id)}
                  disabled={isPlaying}
                  className={`px-3 py-2 border font-hud text-xs tracking-wider transition-all rounded
                    ${isPlaying
                      ? 'border-hud-accent text-hud-accent bg-hud-accent/10 animate-pulse cursor-not-allowed'
                      : `${colour} border-opacity-40 hover:border-opacity-100 hover:bg-white/5`
                    }`}
                >
                  {isPlaying ? '▶ PLAYING' : line.label}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
