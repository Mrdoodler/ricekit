// Every command the website builds must be one the CLI accepts, with real ids. Run: npx tsx tests/site-commands.ts
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { claude, looks, makeovers, prompts, themes } from '../src/lib/data'
import { command, DEFAULT_SETUP, normalize, OS, type Setup, steps } from '../src/lib/setup'

const ROOT = join(import.meta.dirname, '..')
const cli = readFileSync(join(ROOT, 'bin/ricekit'), 'utf8')
let bad = 0
const fail = (m: string) => { console.error('FAIL ' + m); bad++ }
const has = (list: { id: string }[], id: string) => list.some(x => x.id === id)

for (const sub of ['theme', 'look', 'prompt', 'makeover', 'tools']) if (!new RegExp(`\\n    ${sub}\\) cmd_${sub}`).test(cli)) fail(`CLI has no '${sub}' command`)
for (const sub of ['layout', 'spinner', 'meter', 'statusline', 'style']) if (!cli.includes(`    ${sub})`)) fail(`CLI has no 'claude ${sub}'`)
if (!cli.includes('community/*')) fail('CLI does not take community themes')
for (const m of makeovers) for (const [k, list] of [['theme', themes], ['look', looks], ['prompt', prompts]] as const) if (!has(list, m[k])) fail(`makeover ${m.id}: ${k} ${m[k]}`)

// every step of every setup the builder can make names something real
const check = (s: Setup) => {
  for (const st of steps(s)) {
    const [a, b, c] = st
    if (a === 'makeover' && !has(makeovers, b!)) fail('makeover ' + b)
    if (a === 'theme' && !has(themes, b!) && !/^community\/[a-z0-9-]+$/.test(b!)) fail('theme ' + b)
    if (a === 'look' && !has(looks, b!)) fail('look ' + b)
    if (a === 'prompt' && !has(prompts, b!)) fail('prompt ' + b)
    if (a === 'claude' && b === 'layout' && !has(claude.layouts, c!)) fail('layout ' + c)
    if (a === 'claude' && b === 'statusline' && !has(claude.statuslines, c!)) fail('statusline ' + c)
    if (a === 'claude' && b === 'style' && !has(claude.outputStyles, c!)) fail('style ' + c)
    if (st.includes('--palette') && !Object.hasOwn(claude.palettes, st[st.indexOf('--palette') + 1]!)) fail('palette ' + st.join(' '))
    for (const w of st) if (!/^[a-z0-9/-]+$/.test(w)) fail('unsafe word in a command: ' + w)
  }
}
for (const [os] of OS) for (const m of makeovers) for (const l of claude.layouts) for (const p of Object.keys(claude.palettes)) check({ ...DEFAULT_SETUP, os, makeover: m.id, layout: l.id, palette: p })
for (const t of themes) check({ ...DEFAULT_SETUP, mode: 'custom', theme: t.id })
for (const st of claude.outputStyles) check({ ...DEFAULT_SETUP, style: st.id })

// share links: junk is refused, prototype keys aren't palettes
if (normalize({ mode: 'custom', theme: 'nope', look: 'cockpit', prompt: 'pure' })) fail('accepted an unknown theme')
if (normalize({ makeover: 'nope' })) fail('accepted an unknown makeover')
if (normalize({ palette: '__proto__' })?.palette !== 'terminal') fail('accepted __proto__ as a palette')
if (normalize({ makeover: 'zen; rm -rf ~' })) fail('accepted a shell word')
if (!command(DEFAULT_SETUP).startsWith('curl -fsSL https://ricekit.vercel.app/install | bash -s -- makeover hacker-hud')) fail('default command changed')
if (command(DEFAULT_SETUP, 'abcdefg') !== 'curl -fsSL https://ricekit.vercel.app/s/abcdefg/install | bash') fail('short command')

console.log(bad ? `${bad} problem(s)` : 'site commands ok'); process.exit(bad ? 1 : 0)
