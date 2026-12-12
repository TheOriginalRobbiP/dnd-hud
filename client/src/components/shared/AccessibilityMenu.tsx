import { useState } from 'react'
import {
  saveA11ySettings,
  type A11ySettings,
  type TextSize,
} from '../../utils/accessibility'

const TEXT_OPTIONS: Array<{ id: TextSize; label: string }> = [
  { id: 'normal', label: 'NORMAL' },
  { id: 'large', label: 'LARGE' },
  { id: 'xl', label: 'XL' },
]

function currentSettings(): A11ySettings {
  const root = document.documentElement
  const text = root.dataset.textSize
  return {
    textSize: text === 'large' || text === 'xl' ? text : 'normal',
    highContrast: root.dataset.contrast === 'high',
    reduceMotion: root.dataset.motion === 'reduced',
  }
}

export function AccessibilityMenu({ floating = false }: { floating?: boolean }) {
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState<A11ySettings>(() => currentSettings())

  const update = (patch: Partial<A11ySettings>) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveA11ySettings(next)
  }

  return (
    <>
      <button
        onClick={() => {
          setSettings(currentSettings())
          setOpen((value) => !value)
        }}
        aria-label="Accessibility settings"
        aria-expanded={open}
        title="Text size, contrast, and motion"
        className={
          floating
            ? 'fixed bottom-4 right-4 z-[70] w-10 h-10 flex items-center justify-center border border-hud-border bg-hud-panel/90 text-hud-muted hover:text-hud-accent hover:border-hud-accent opacity-40 hover:opacity-100 transition-opacity font-hud text-sm'
            : 'h-9 px-2 flex items-center justify-center border border-hud-border text-hud-muted hover:border-hud-accent hover:text-hud-accent transition-colors font-hud text-sm'
        }
      >
        Aa
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-[75]" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-label="Accessibility settings"
            className={`fixed z-[80] w-[19rem] max-w-[calc(100vw-2rem)] border border-hud-border bg-hud-panel p-4 shadow-2xl ${
              floating ? 'bottom-16 right-4' : 'right-4 top-16'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="font-hud text-xs text-hud-accent tracking-widest">ACCESSIBILITY</div>
              <button
                onClick={() => setOpen(false)}
                className="font-hud text-xs text-hud-muted hover:text-hud-text px-1"
                aria-label="Close accessibility settings"
              >
                ✕
              </button>
            </div>

            <div className="font-hud text-[0.6875rem] text-hud-muted tracking-wider mb-1">TEXT SIZE</div>
            <div className="grid grid-cols-3 gap-1 mb-3">
              {TEXT_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  onClick={() => update({ textSize: option.id })}
                  aria-pressed={settings.textSize === option.id}
                  className={`font-hud text-xs border px-2 py-2 transition-colors ${
                    settings.textSize === option.id
                      ? 'border-hud-accent text-hud-accent bg-hud-accent/10'
                      : 'border-hud-border text-hud-muted hover:border-hud-accent hover:text-hud-accent'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => update({ highContrast: !settings.highContrast })}
                aria-pressed={settings.highContrast}
                className={`flex items-center justify-between font-hud text-xs border px-2 py-2 transition-colors ${
                  settings.highContrast
                    ? 'border-hud-accent text-hud-accent bg-hud-accent/10'
                    : 'border-hud-border text-hud-muted hover:border-hud-accent hover:text-hud-accent'
                }`}
              >
                <span>HIGH CONTRAST</span>
                <span>{settings.highContrast ? 'ON' : 'OFF'}</span>
              </button>

              <button
                onClick={() => update({ reduceMotion: !settings.reduceMotion })}
                aria-pressed={settings.reduceMotion}
                className={`flex items-center justify-between font-hud text-xs border px-2 py-2 transition-colors ${
                  settings.reduceMotion
                    ? 'border-hud-accent text-hud-accent bg-hud-accent/10'
                    : 'border-hud-border text-hud-muted hover:border-hud-accent hover:text-hud-accent'
                }`}
              >
                <span>REDUCE MOTION</span>
                <span>{settings.reduceMotion ? 'ON' : 'OFF'}</span>
              </button>
            </div>

            <p className="font-sans text-xs text-hud-muted mt-3 leading-relaxed">
              Saved on this device. The TV display also accepts{' '}
              <span className="font-hud text-hud-text">?text=large&amp;contrast=high</span>.
            </p>
          </div>
        </>
      )}
    </>
  )
}
