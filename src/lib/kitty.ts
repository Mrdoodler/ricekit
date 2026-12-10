// Parse a pasted kitty color theme into ricekit's Theme shape, and write one back out for the CLI.
import type { Theme } from './data'
import { lum, mix } from './color'

const KEYS = ['foreground', 'background', 'selection_foreground', 'selection_background', 'cursor', 'cursor_text_color', 'url_color',
  'active_border_color', 'inactive_border_color', 'active_tab_foreground', 'active_tab_background', 'inactive_tab_foreground',
  'inactive_tab_background', 'tab_bar_background', ...Array.from({ length: 16 }, (_, i) => `color${i}`)]

export type ParseResult = { ok: true; colors: Theme['colors']; variant: 'dark' | 'light'; conf: string } | { ok: false; error: string }

export function parseKittyTheme (text: string): ParseResult {
  if (text.length > 20000) return { ok: false, error: 'that is too long for a color theme' }
  const kv: Record<string, string> = {}
  for (const line of text.split('\n')) {
    const m = /^\s*([a-z_0-9]+)\s+(#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?)\s*$/.exec(line)
    if (!m || !KEYS.includes(m[1]!)) continue
    let v = m[2]!.toLowerCase()
    if (v.length === 4) v = '#' + [...v.slice(1)].map(c => c + c).join('')
    kv[m[1]!] = v
  }
  const missing = ['foreground', 'background', ...Array.from({ length: 16 }, (_, i) => `color${i}`)].filter(k => !kv[k])
  if (missing.length) return { ok: false, error: `missing ${missing.slice(0, 4).join(', ')}${missing.length > 4 ? ` and ${missing.length - 4} more` : ''}. every theme needs foreground, background and color0 to color15` }
  const bg = kv.background!, fg = kv.foreground!, c4 = kv.color4!
  const d = (k: string, v: string) => { kv[k] ??= v }
  d('cursor', fg); d('cursor_text_color', bg); d('selection_background', mix(bg, c4, 0.35)); d('selection_foreground', fg)
  d('url_color', kv.color6!); d('active_border_color', c4); d('inactive_border_color', mix(bg, fg, 0.2))
  d('active_tab_background', c4); d('active_tab_foreground', bg); d('inactive_tab_background', mix(bg, fg, 0.1))
  d('inactive_tab_foreground', mix(bg, fg, 0.6)); d('tab_bar_background', mix(bg, '#000000', 0.15))
  const colors: Theme['colors'] = {
    fg, bg, cursor: kv.cursor!, selection_bg: kv.selection_background!, selection_fg: kv.selection_foreground!,
    tab_active_bg: kv.active_tab_background!, tab_active_fg: kv.active_tab_foreground!, tab_inactive_bg: kv.inactive_tab_background!,
    tab_inactive_fg: kv.inactive_tab_foreground!, tab_bar_bg: kv.tab_bar_background!, ansi: Array.from({ length: 16 }, (_, i) => kv[`color${i}`]!),
  }
  return { ok: true, colors, variant: lum(bg) > 0.5 ? 'light' : 'dark', conf: KEYS.map(k => `${k} ${kv[k]}`).join('\n') + '\n' }
}

export function themeConf (name: string, author: string, conf: string): string {
  const safe = (s: string) => s.replace(/[\r\n]/g, ' ')
  return `# name: ${safe(name)}\n# credit: @${safe(author)} via ricekit community\n# license: MIT (the author agreed when submitting)\n${conf}`
}
