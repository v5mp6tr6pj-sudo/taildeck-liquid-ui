export type ThemeId = 'dark' | 'light'
export type AppearancePref = 'auto' | 'dark' | 'light'

export type ThemeSpec = {
  id: ThemeId
  name: string
  dark: boolean
  /** 4 hex colors for WebGL2 sweepPage transition wave */
  waveColors: readonly [string, string, string, string]
  baseColor: string
  gradOverlay: string
  sparkPrimary: string
  sparkSecondary: string
  switchColor: string
  mutedClass: string
  subtleClass: string
  subPanelClass: string
  chipClass: string
}

export const THEMES: Record<ThemeId, ThemeSpec> = {
  dark: {
    id: 'dark',
    name: '深邃黑夜',
    dark: true,
    waveColors: ['#07070a', '#18181b', '#27272a', '#71717a'],
    baseColor: '#07070a',
    /** Calm monochrome studio light pools so translucent Liquid Glass visibly refracts depth */
    gradOverlay:
      'radial-gradient(62% 48% at 18% 12%, rgba(255,255,255,0.105), transparent 64%), radial-gradient(56% 46% at 84% 24%, rgba(212,212,216,0.08), transparent 66%), radial-gradient(65% 48% at 50% 94%, rgba(161,161,170,0.075), transparent 68%)',
    sparkPrimary: '#f4f4f5',
    sparkSecondary: '#71717a',
    switchColor: '#34d399',
    mutedClass: 'text-zinc-400',
    subtleClass: 'text-zinc-500',
    subPanelClass: 'bg-white/[0.035] border-white/[0.08]',
    chipClass: 'bg-white/[0.07] text-zinc-200 border-white/[0.1]',
  },
  light: {
    id: 'light',
    name: '纯净白天',
    dark: false,
    waveColors: ['#cbd5e1', '#e2e8f0', '#f1f5f9', '#ffffff'],
    baseColor: '#eaedf3',
    /** Soft monochrome platinum/cloud studio depth so Light Liquid Glass shimmers clearly */
    gradOverlay:
      'radial-gradient(64% 50% at 16% 12%, rgba(255,255,255,0.92), transparent 66%), radial-gradient(58% 48% at 86% 20%, rgba(148,163,184,0.28), transparent 66%), radial-gradient(62% 46% at 45% 92%, rgba(203,213,225,0.45), transparent 68%)',
    sparkPrimary: '#18181b',
    sparkSecondary: '#a1a1aa',
    switchColor: '#10b981',
    mutedClass: 'text-zinc-500',
    subtleClass: 'text-zinc-400',
    subPanelClass: 'bg-white/[0.45] border-black/[0.06]',
    chipClass: 'bg-black/[0.05] text-zinc-700 border-black/[0.08]',
  },
}

/** Daytime in user's local timezone: 06:00 – 18:59 */
export function isLocalDaytime(date = new Date()): boolean {
  const h = date.getHours()
  return h >= 6 && h < 19
}

export function resolveThemeId(pref: AppearancePref, now = new Date()): ThemeId {
  if (pref === 'auto') return isLocalDaytime(now) ? 'light' : 'dark'
  return pref
}

export function getTheme(id: ThemeId): ThemeSpec {
  return THEMES[id]
}
