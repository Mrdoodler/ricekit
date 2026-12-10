// Reads share/ and writes src/data/*.json (the website imports them) plus the plugin's palettes.ts. Run: node scripts/build-data.mjs
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const S = p => join(ROOT, 'share', p)
const ids = (dir, ext) => readdirSync(S(dir)).filter(f => f.endsWith(ext) && !f.startsWith('_')).map(f => f.slice(0, -ext.length)).sort()
const header = text => Object.fromEntries([...text.matchAll(/^#\s*([a-z]+):\s*(.+)$/gm)].map(m => [m[1], m[2].trim()]))
const fail = msg => { console.error('build-data: ' + msg); process.exit(1) }
const HEX = /^#[0-9a-f]{6}$/

const themes = ids('kitty/themes', '.conf').map(id => {
  const txt = readFileSync(S(`kitty/themes/${id}.conf`), 'utf8')
  const h = header(txt)
  const kv = Object.fromEntries(txt.split('\n').filter(l => /^[a-z_0-9]+ #/.test(l)).map(l => l.split(/\s+/)))
  const ansi = Array.from({ length: 16 }, (_, i) => kv[`color${i}`])
  if (ansi.some(c => !HEX.test(c ?? '')) || !h.name) fail(`theme ${id} is missing colors or a name`)
  return {
    id, name: h.name, variant: h.variant, tags: (h.tags ?? '').split(',').map(s => s.trim()).filter(Boolean),
    credit: h.credit, license: h.license, accent: h.accent ?? kv.color4,
    colors: {
      fg: kv.foreground, bg: kv.background, cursor: kv.cursor, selection_bg: kv.selection_background, selection_fg: kv.selection_foreground,
      tab_active_bg: kv.active_tab_background, tab_active_fg: kv.active_tab_foreground, tab_inactive_bg: kv.inactive_tab_background,
      tab_inactive_fg: kv.inactive_tab_foreground, tab_bar_bg: kv.tab_bar_background, ansi,
    },
  }
})

const tabbars = ids('kitty/tabbars', '.py').map(id => {
  const doc = readFileSync(S(`kitty/tabbars/${id}.py`), 'utf8').match(/^"""ricekit \w+: (.+?)"""/m)
  if (!doc) fail(`tabbar ${id} has no docstring`)
  return { id, description: doc[1] }
})

const looks = ids('kitty/looks', '.conf').map(id => {
  const txt = readFileSync(S(`kitty/looks/${id}.conf`), 'utf8')
  const h = header(txt)
  const settings = Object.fromEntries(txt.split('\n').filter(l => l && !l.startsWith('#')).map(l => { const i = l.indexOf(' '); return [l.slice(0, i), l.slice(i + 1)] }))
  if (h.tabbar !== 'none' && !tabbars.some(t => t.id === h.tabbar)) fail(`look ${id} names unknown tabbar ${h.tabbar}`)
  return { id, name: h.name, description: h.description, font: h.font, fontpkg: h.fontpkg, tabbar: h.tabbar, settings }
})

const prompts = ids('prompts', '.toml').map(id => {
  const h = header(readFileSync(S(`prompts/${id}.toml`), 'utf8'))
  return { id, name: h.name, description: h.description }
})

const makeovers = ids('makeovers', '.ini').map(id => {
  const kv = Object.fromEntries(readFileSync(S(`makeovers/${id}.ini`), 'utf8').split('\n').filter(Boolean).map(l => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1)] }))
  for (const [k, list] of [['theme', themes], ['look', looks], ['prompt', prompts]])
    if (!list.some(x => x.id === kv[k])) fail(`makeover ${id} names unknown ${k} ${kv[k]}`)
  return { id, name: kv.name, description: kv.description, theme: kv.theme, look: kv.look, prompt: kv.prompt, tools: kv.tools === '1', welcome: kv.welcome === '1' }
})

const palettes = JSON.parse(readFileSync(S('claude/palettes.json'), 'utf8'))
const manifest = JSON.parse(readFileSync(S('claude/plugins/ricekit/.claude-plugin/plugin.json'), 'utf8'))
const cfg = manifest.userConfig
const palOpts = cfg.palette.options
if (JSON.stringify([...palOpts].sort()) !== JSON.stringify(Object.keys(palettes).sort())) fail('plugin palette options differ from palettes.json')

const mdHeader = p => { const fm = readFileSync(p, 'utf8').match(/^---\n([\s\S]*?)\n---/); return fm ? Object.fromEntries(fm[1].split('\n').map(l => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] })) : {} }
const outputStyles = ids('claude/output-styles', '.md').map(id => { const h = mdHeader(S(`claude/output-styles/${id}.md`)); return { id, name: h.name, description: h.description } })
const statuslines = ids('claude/statusline', '.sh').map(id => { const h = header(readFileSync(S(`claude/statusline/${id}.sh`), 'utf8')); return { id, name: h.name, description: h.description } })

const LAYOUTS = {
  hud: 'Tagged tool rows, YOU tags, square code frames, a powerline welcome',
  chat: 'Your messages on the right in bubbles, a gutter on replies, arrows on tools',
  zen: 'Almost nothing: dim prompts, no frames, no tags',
  cards: 'Every message in its own labelled card',
  plain: 'Claude Code as it ships, plus colors, the band and the meter',
}
const layouts = cfg.layout.options.map(id => ({ id, name: id, description: LAYOUTS[id] ?? fail(`no description for layout ${id}`) }))
const spinners = cfg.spinner.options

const out = join(ROOT, 'src', 'data')
mkdirSync(out, { recursive: true })
const w = (f, d) => writeFileSync(join(out, f), JSON.stringify(d) + '\n')
const version = readFileSync(join(ROOT, 'VERSION'), 'utf8').trim()
w('themes.json', themes); w('looks.json', looks); w('tabbars.json', tabbars); w('prompts.json', prompts); w('makeovers.json', makeovers)
w('claude.json', { layouts, palettes, spinners, statuslines, outputStyles })
const counts = { themes: themes.length, looks: looks.length, tabbars: tabbars.length, prompts: prompts.length, makeovers: makeovers.length, layouts: layouts.length, palettes: Object.keys(palettes).length, spinners: spinners.length, statuslines: statuslines.length, outputStyles: outputStyles.length }
w('meta.json', { version, counts })
w('install.json', { script: readFileSync(join(ROOT, 'install.sh'), 'utf8') })

writeFileSync(S('claude/plugins/ricekit/hooks/palettes.ts'),
  '// generated by scripts/build-data.mjs from share/claude/palettes.json — do not edit\n' +
  `export const PALETTES = ${JSON.stringify(Object.fromEntries(Object.entries(palettes).map(([k, v]) => { const { name, ...c } = v; return [k, c] })), null, 2)} as const\n`)
const ANSI = { black: 0, red: 1, green: 2, yellow: 3, blue: 4, magenta: 5, cyan: 6, white: 7, gray: 8, blackBright: 8 }
const shColor = v => (v.startsWith('#') ? v : `ansi:${ANSI[v] ?? fail(`unknown color name ${v}`)}`)
const KEYS = ['bg', 'fg', 'accent', 'muted', 'surface', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan']
writeFileSync(S('claude/palettes.sh'),
  '# generated by scripts/build-data.mjs from palettes.json — do not edit\n' +
  '# shellcheck disable=SC2034\nrk_palette() {\n  case "$1" in\n' +
  Object.entries(palettes).map(([id, p]) => `    ${id}) ` + KEYS.map(k => `RK_${k.toUpperCase()}='${shColor(p[k])}'`).join(' ') + ' ;;').join('\n') +
  '\n    *) rk_palette terminal ;;\n  esac\n}\nrk_palette_ids="' + Object.keys(palettes).join(' ') + '"\n')
const third = themes.filter(t => t.credit !== 'ricekit original')
writeFileSync(join(ROOT, 'THIRD_PARTY.md'),
  '# Third-party themes\n\nThe color themes below were written by other people and are shipped under their own licenses, as recorded in each file\'s header. They came to ricekit through the [kitty-themes](https://github.com/kovidgoyal/kitty-themes) collection. Everything else in ricekit is MIT (see LICENSE).\n\n| theme | author / source | license |\n| --- | --- | --- |\n' +
  third.map(t => `| ${t.name} (\`${t.id}\`) | ${t.credit.replace(/\|/g, '/')} | ${t.license} |`).join('\n') + '\n\nFonts are not shipped: `ricekit look` downloads them from the [Nerd Fonts](https://github.com/ryanoasis/nerd-fonts) releases at install time, under their own licenses.\n')
console.log(counts)
