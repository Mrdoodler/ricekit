// Every command the website offers to copy must be one the CLI accepts with real ids.
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const data = n => JSON.parse(readFileSync(join(ROOT, 'site/data', n + '.json'), 'utf8'))
const cli = readFileSync(join(ROOT, 'bin/ricekit'), 'utf8')
const app = readFileSync(join(ROOT, 'site/app.js'), 'utf8')
const html = readFileSync(join(ROOT, 'site/index.html'), 'utf8')
let bad = 0
const fail = m => { console.error('FAIL ' + m); bad++ }
for (const sub of ['theme', 'look', 'prompt', 'makeover']) {
  if (!new RegExp(`\\n    ${sub}\\) cmd_${sub} `).test(cli)) fail(`CLI has no '${sub}' command`)
  if (!app.includes(`cmd('ricekit ${sub} ' +`)) fail(`site does not build 'ricekit ${sub}' commands`)
}
for (const sub of ['layout', 'spinner', 'meter', 'statusline', 'style']) if (!cli.includes(`    ${sub})`)) fail(`CLI has no 'claude ${sub}'`)
for (const m of data('makeovers')) for (const [k, list] of [['theme', 'themes'], ['look', 'looks'], ['prompt', 'prompts']]) if (!data(list).some(x => x.id === m[k])) fail(`makeover ${m.id}: ${k} ${m[k]}`)
const c = data('claude')
if (!c.layouts.length || !c.statuslines.length || !c.outputStyles.length) fail('claude data is empty')
for (const m of html.matchAll(/data-copy="([^"]+)"/g)) {
  const s = m[1].replace(/&amp;/g, '&')
  if (s.startsWith('ricekit ')) fail('hard-coded ricekit command in html: ' + s)
}
if (!html.includes('https://ricekit.vercel.app/install')) fail('install command missing')
console.log(bad ? `${bad} problem(s)` : 'site commands ok'); process.exit(bad ? 1 : 0)
