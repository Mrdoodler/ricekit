import type { Theme } from './data'

export const esc = (s: unknown): string => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
export const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
export const hex = (a: number[]) => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i]! - v) * t)) }
const ch = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
export const lum = (h: string) => { const [r, g, b] = rgb(h); return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b) }
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
export const rgba = (h: string, a: number) => `rgba(${rgb(h).join(',')},${a})`
export const A = (t: Theme, n: number) => t.colors.ansi[n]!

/** a muted text color that still reads on this theme's background */
export const muted = (t: Theme) => {
  const { fg, bg } = t.colors, c8 = A(t, 8)
  if (contrast(c8, bg) >= 4.5) return c8
  for (let k = 0.45; k > 0; k -= 0.05) { const m = mix(fg, bg, k); if (contrast(m, bg) >= 4.5) return m }
  return fg
}
export const accentOf = (t: Theme) => { const a = t.colors.tab_active_bg; return contrast(a, t.colors.bg) >= 2.2 ? a : A(t, 5) }

/** the CSS variables a page needs to wear a theme */
export const themeVars = (t: Theme): Record<string, string> => {
  const c = t.colors, acc = accentOf(t)
  const v: Record<string, string> = {
    '--bg': c.bg, '--fg': c.fg, '--acc': acc, '--mut': muted(t), '--surf': mix(c.bg, c.fg, 0.045), '--sel': c.selection_bg, '--selfg': c.selection_fg,
    '--bar': c.tab_bar_bg, '--tabbg': acc, '--tabfg': contrast(c.tab_active_fg, acc) >= 3 ? c.tab_active_fg : c.bg,
  }
  for (let i = 1; i <= 6; i++) v['--c' + i] = A(t, i)
  return v
}

export const DEFAULT_THEME = 'hacker-hud'
export const STORE_KEY = 'ricekit.theme'
