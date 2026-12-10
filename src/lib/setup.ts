// A "setup" is everything the builder picks. It becomes one shell command and can be shared.
import { claude, looks, makeovers, prompts, themes } from './data'

export const SITE = 'https://ricekit.vercel.app'
export const OS = [['any', 'any linux'], ['debian', 'debian / ubuntu'], ['arch', 'arch']] as const
export type Os = (typeof OS)[number][0]
export const METERS = ['band', 'toast', 'off'] as const

export type Setup = {
  os: Os
  mode: 'makeover' | 'custom'
  makeover: string
  theme: string
  look: string
  prompt: string
  tools: boolean
  claude: boolean
  layout: string
  palette: string
  status: string
  meter: (typeof METERS)[number]
  style: string
}

export const DEFAULT_SETUP: Setup = {
  os: 'any', mode: 'makeover', makeover: 'hacker-hud', theme: 'tokyo-night', look: 'cockpit', prompt: 'powerline', tools: true,
  claude: true, layout: 'hud', palette: 'terminal', status: 'hud', meter: 'band', style: '',
}

/** Community themes are referenced as community/<slug>; the CLI (0.2.0+) downloads them from /c/<slug>.conf.
 *  Community makeovers are only presets: picking one fills in the custom theme, look and prompt. */
export const isCommunity = (id: string) => /^community\/[a-z0-9-]{2,40}$/.test(id)
const has = (list: { id: string }[], id: unknown) => typeof id === 'string' && (list.some(x => x.id === id) || isCommunity(id))

/** Accepts anything (a query string, a JSON body) and returns a valid setup, or null. */
export function normalize (raw: Partial<Record<keyof Setup, unknown>>): Setup | null {
  const s: Setup = { ...DEFAULT_SETUP }
  if (typeof raw.os === 'string' && OS.some(o => o[0] === raw.os)) s.os = raw.os as Os
  if (raw.mode === 'custom') {
    if (!has(themes, raw.theme) || !looks.some(x => x.id === raw.look) || !prompts.some(x => x.id === raw.prompt)) return null
    Object.assign(s, { mode: 'custom', theme: raw.theme, look: raw.look, prompt: raw.prompt, tools: raw.tools === true || raw.tools === '1' })
  } else {
    if (raw.makeover !== undefined && !makeovers.some(x => x.id === raw.makeover)) return null
    if (typeof raw.makeover === 'string') s.makeover = raw.makeover
  }
  s.claude = !(raw.claude === false || raw.claude === '0')
  if (claude.layouts.some(x => x.id === raw.layout)) s.layout = raw.layout as string
  if (typeof raw.palette === 'string' && Object.hasOwn(claude.palettes, raw.palette)) s.palette = raw.palette
  if (claude.statuslines.some(x => x.id === raw.status)) s.status = raw.status as string
  if (METERS.includes(raw.meter as Setup['meter'])) s.meter = raw.meter as Setup['meter']
  if (raw.style === '' || claude.outputStyles.some(x => x.id === raw.style)) s.style = (raw.style as string | undefined) ?? ''
  return s
}

export function steps (s: Setup): string[][] {
  const st: string[][] = s.mode === 'makeover' ? [['makeover', s.makeover]]
    : [['theme', s.theme], ['look', s.look], ['prompt', s.prompt], ...(s.tools ? [['tools']] : [])]
  if (s.claude) {
    const pal = s.palette === 'terminal' ? [] : ['--palette', s.palette]
    st.push(['claude', 'layout', s.layout, ...pal])
    if (s.meter !== 'band') st.push(['claude', 'meter', s.meter])
    st.push(['claude', 'statusline', s.status, ...pal])
    if (s.style) st.push(['claude', 'style', s.style])
  }
  return st
}

/** The command to paste. With a short code, the "any" command fetches a script that already knows the setup. */
export function command (s: Setup, code?: string | null): string {
  const st = steps(s)
  if (s.os === 'any') return code ? `curl -fsSL ${SITE}/s/${code}/install | bash` : `curl -fsSL ${SITE}/install | bash -s -- ${st.map(x => x.join(' ')).join(' + ')}`
  const run = st.map(x => 'ricekit ' + x.join(' ')).join(' && ')
  if (s.os === 'debian') return `curl -fsSLO https://github.com/Mrdoodler/ricekit/releases/latest/download/ricekit_all.deb && sudo apt install -y ./ricekit_all.deb && ${run}`
  return `d=$(mktemp -d) && git clone -q --depth 1 https://github.com/Mrdoodler/ricekit "$d" && (cd "$d/packaging/arch" && makepkg -si --noconfirm) && ${run}`
}

/** A stable key: the same setup always gets the same short code. */
export const canonical = (s: Setup) => JSON.stringify(s.mode === 'makeover'
  ? { ...s, theme: '', look: '', prompt: '', tools: false }
  : { ...s, makeover: '' })

/** The long, database-free share URL (used when there is no database). */
export function longUrl (s: Setup): string {
  const q = new URLSearchParams({ os: s.os })
  if (s.mode === 'makeover') q.set('m', s.makeover)
  else { q.set('t', s.theme); q.set('l', s.look); q.set('p', s.prompt); if (s.tools) q.set('tools', '1') }
  if (s.claude) { q.set('cl', s.layout); q.set('cp', s.palette); q.set('cs', s.status); q.set('cm', s.meter); if (s.style) q.set('st', s.style) } else q.set('c', '0')
  return `${SITE}/?${q}#setup`
}
export function fromQuery (q: URLSearchParams): Setup | null {
  if (!q.has('os') && !q.has('m') && !q.has('t')) return null
  return normalize({
    os: q.get('os') ?? undefined, mode: q.has('t') ? 'custom' : 'makeover', makeover: q.get('m') ?? undefined,
    theme: q.get('t') ?? undefined, look: q.get('l') ?? undefined, prompt: q.get('p') ?? undefined, tools: q.get('tools') ?? undefined,
    claude: q.get('c') ?? undefined, layout: q.get('cl') ?? undefined, palette: q.get('cp') ?? undefined, status: q.get('cs') ?? undefined,
    meter: q.get('cm') ?? undefined, style: q.get('st') ?? undefined,
  })
}
