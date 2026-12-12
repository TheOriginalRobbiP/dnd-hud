export type TextSize = 'normal' | 'large' | 'xl'

export interface A11ySettings {
  textSize: TextSize
  highContrast: boolean
  reduceMotion: boolean
}

const TEXT_KEY = 'hud:text_size'
const CONTRAST_KEY = 'hud:high_contrast'
const MOTION_KEY = 'hud:reduce_motion'

export function loadA11ySettings(): A11ySettings {
  const stored = localStorage.getItem(TEXT_KEY)
  return {
    textSize: stored === 'large' || stored === 'xl' ? stored : 'normal',
    highContrast: localStorage.getItem(CONTRAST_KEY) === '1',
    reduceMotion: localStorage.getItem(MOTION_KEY) === '1',
  }
}

export function applyA11ySettings(settings: A11ySettings): void {
  const root = document.documentElement
  root.dataset.textSize = settings.textSize
  root.dataset.contrast = settings.highContrast ? 'high' : 'normal'
  root.dataset.motion = settings.reduceMotion ? 'reduced' : 'auto'
}

export function saveA11ySettings(settings: A11ySettings): void {
  localStorage.setItem(TEXT_KEY, settings.textSize)
  localStorage.setItem(CONTRAST_KEY, settings.highContrast ? '1' : '0')
  localStorage.setItem(MOTION_KEY, settings.reduceMotion ? '1' : '0')
  applyA11ySettings(settings)
}

/**
 * Apply saved settings at startup. URL parameters override localStorage so the
 * TV display can be opened with e.g. ?text=large&contrast=high.
 */
export function initAccessibility(): A11ySettings {
  const settings = loadA11ySettings()
  const params = new URLSearchParams(window.location.search)

  const text = params.get('text')
  if (text === 'normal' || text === 'large' || text === 'xl') settings.textSize = text
  if (params.get('contrast') === 'high') settings.highContrast = true
  if (params.get('motion') === 'reduced') settings.reduceMotion = true

  applyA11ySettings(settings)
  return settings
}
