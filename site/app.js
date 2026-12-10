// ricekit.vercel.app. No framework: data from /data/*.json, every preview drawn from it.
(() => {
'use strict'

const $ = s => document.querySelector(s)
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const D = {}
const store = { get: k => { try { return localStorage.getItem('ricekit.' + k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem('ricekit.' + k, v) } catch {} } }

// ---- color helpers ----------------------------------------------------------------------------------------
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)) }
const lum = h => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b }
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) }
const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`
// a readable muted text color for this theme
const muted = t => {
  const { fg, bg } = t.colors, c8 = t.colors.ansi[8]
  if (contrast(c8, bg) >= 4.5) return c8
  for (let k = .45; k > 0; k -= .05) { const m = mix(fg, bg, k); if (contrast(m, bg) >= 4.5) return m }
  return fg
}
const accentOf = t => { const a = t.colors.tab_active_bg; return contrast(a, t.colors.bg) >= 2.2 ? a : t.colors.ansi[5] }
const A = (t, n) => t.colors.ansi[n]
const sp = (c, s, b) => `<span style="color:${c}${b ? ';font-weight:700' : ''}">${esc(s)}</span>`
const bgs = (bg, fg, s, b) => `<span style="background:${bg};color:${fg}${b ? ';font-weight:700' : ''}">${esc(s)}</span>`

// ---- fonts: each look's Nerd Font, drawn with the closest web font ------------------------------------------
const FONT = {
  JetBrainsMono: '"JetBrains Mono"', GeistMono: '"Geist Mono"', FiraCode: '"Fira Code"', RobotoMono: '"Roboto Mono"',
  DepartureMono: 'VT323', Iosevka: '"Iosevka", "Iosevka Term", "Roboto Mono"', Recursive: '"Recursive"', CommitMono: '"Commit Mono", "IBM Plex Mono"',
  CascadiaCode: '"Cascadia Code", "Fira Code"', VictorMono: '"Victor Mono"', Hack: '"Hack", "DejaVu Sans Mono", "JetBrains Mono"',
  IBMPlexMono: '"IBM Plex Mono"', Monaspace: '"Monaspace Neon", "Geist Mono"',
}
const fontCss = look => `"${look.font}", ${FONT[look.fontpkg] || '"JetBrains Mono"'}, monospace`

// ---- the page wears a theme ------------------------------------------------------------------------------
let wearing = null
function wear (t, quiet) {
  wearing = t
  const c = t.colors, r = document.documentElement.style
  const set = (k, v) => r.setProperty('--' + k, v)
  set('bg', c.bg); set('fg', c.fg); set('acc', accentOf(t)); set('mut', muted(t))
  set('surf', mix(c.bg, c.fg, .045)); set('sel', c.selection_bg); set('selfg', c.selection_fg)
  set('bar', c.tab_bar_bg); set('tabbg', accentOf(t)); set('tabfg', contrast(c.tab_active_fg, accentOf(t)) >= 3 ? c.tab_active_fg : c.bg)
  for (let i = 1; i <= 6; i++) set('c' + i, c.ansi[i])
  document.documentElement.style.colorScheme = t.variant === 'light' ? 'light' : 'dark'
  $('meta[name=theme-color]').setAttribute('content', c.bg)
  $('#wearing').textContent = '● ' + t.id
  $('#wearing2').textContent = t.id
  store.set('theme', t.id)
  document.querySelectorAll('#theme-grid .card').forEach(el => el.classList.toggle('on', el.dataset.id === t.id))
  drawLooks(); drawPrompts(); drawClaude()
  if (!quiet) toast('wearing ' + t.name)
}

let toastT
function toast (msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show')
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1600)
}

// ---- copy buttons (delegated) ------------------------------------------------------------------------------
document.addEventListener('click', async e => {
  const b = e.target.closest('.cp'); if (!b) return
  const text = b.closest('[data-copy]').dataset.copy
  const label = b.dataset.label || (b.dataset.label = b.textContent)
  try { await navigator.clipboard.writeText(text); b.textContent = 'copied'; b.classList.add('done') } catch { b.textContent = 'select it' }
  setTimeout(() => { b.textContent = label; b.classList.remove('done') }, 1400)
})
const cmd = (text, ps = '$') => `<div class="cmd" data-copy="${esc(text)}"><span class="ps">${esc(ps)}</span><code>${esc(text)}</code><button type="button" class="cp">copy</button></div>`

// ---- shell prompts, drawn like starship would with this theme ---------------------------------------------
const PL = '', RL = '', RR = ''
function promptLines (id, t, o = {}) {
  const dir = o.dir || '~/code/api', br = o.branch || 'main', dur = o.dur || '2s', ok = !o.err
  const fg = t.colors.fg, bg = t.colors.bg, m = muted(t)
  switch (id) {
    case 'powerline': return [
      bgs(A(t, 4), bg, ` ${dir} `, 1) + `<span style="color:${A(t, 4)};background:${A(t, 2)}">${PL}</span>` + bgs(A(t, 2), bg, `  ${br} `) +
      `<span style="color:${A(t, 2)};background:${A(t, 5)}">${PL}</span>` + bgs(A(t, 5), bg, ` 󰔛 ${dur} `) + sp(A(t, 5), PL),
      sp(ok ? A(t, 6) : A(t, 1), '❯ ', 1)]
    case 'pure': return [sp(A(t, 4), dir) + ' ' + sp(m, br) + ' ' + sp(A(t, 3), dur), sp(ok ? A(t, 5) : A(t, 1), '❯ ')]
    case 'lean': return [sp(A(t, 4), dir.split('/').slice(-2).join('/'), 1) + ' ' + sp(A(t, 2), br) + ' ' + sp(ok ? A(t, 2) : A(t, 1), '› ', 1) + '<span class="rt" style="float:right;color:' + m + '">' + esc(dur + ' 14:02') + '</span>']
    case 'box': return [sp(m, '╭─') + sp(A(t, 6), 'you', 1) + sp(m, ' in ') + sp(A(t, 4), dir, 1) + sp(m, ' on ') + sp(A(t, 5), ' ' + br, 1) + sp(m, ' took ') + sp(A(t, 3), dur), sp(m, '╰─') + sp(ok ? A(t, 2) : A(t, 1), 'λ ', 1)]
    case 'chips': return [sp(A(t, 6), RL) + bgs(A(t, 6), bg, '󰉋 ' + dir) + sp(A(t, 6), RR) + ' ' + sp(A(t, 5), RL) + bgs(A(t, 5), bg, ' ' + br) + sp(A(t, 5), RR) + ' ' + sp(A(t, 3), RL) + bgs(A(t, 3), bg, '󰔛 ' + dur) + sp(A(t, 3), RR), sp(ok ? A(t, 6) : A(t, 1), '● ', 1)]
    case 'classic': return [sp(A(t, 2), 'you@box', 1) + sp(fg, ':') + sp(A(t, 4), dir, 1) + sp(A(t, 3), '(' + br + ')') + sp(ok ? fg : A(t, 1), '$ ')]
    case 'brackets': return [sp(A(t, 6), `[${dir}]`) + sp(A(t, 5), `[${br}]`) + sp(A(t, 3), `[${dur}]`) + sp(ok ? A(t, 2) : A(t, 1), ' > ', 1)]
    case 'status': return [(ok ? '' : sp(A(t, 1), '✗ 1 ', 1)) + sp(A(t, 3), '⚙ 1 ') + sp(A(t, 4), dir, 1) + ' ' + sp(m, br) + ' ' + sp(ok ? A(t, 2) : A(t, 1), '→ ')]
  }
  return ['$ ']
}

// sample output: an eza listing and a git log
function sampleOut (t) {
  const m = muted(t)
  return [
    sp(A(t, 4), ' src/', 1) + '   ' + sp(A(t, 4), ' tests/', 1) + '   ' + sp(A(t, 3), ' package.json') + '   ' + sp(t.colors.fg, ' README.md'),
    sp(A(t, 2), 'M ') + sp(t.colors.fg, 'src/auth/login.ts') + '  ' + sp(A(t, 1), '− 1') + ' ' + sp(A(t, 2), '+ 3'),
    sp(A(t, 3), 'a41f2c9') + ' ' + sp(A(t, 6), '(HEAD → main)') + ' ' + sp(t.colors.fg, 'fix: wrong password returns 401') + ' ' + sp(m, '2m'),
  ]
}

// ---- a kitty window: theme × look × prompt -----------------------------------------------------------------
function tabBar (t, look, tabs = ['zsh', 'nvim', 'logs']) {
  const s = look.settings, c = t.colors, style = s.tab_bar_style || 'fade'
  const acc = c.tab_active_bg, ink = c.tab_active_fg, ib = c.tab_inactive_bg, ifg = c.tab_inactive_fg, bar = c.tab_bar_bg
  const T = (txt, b, f, bold) => `<span style="background:${b};color:${f}${bold ? ';font-weight:700' : ''}">${esc(txt)}</span>`
  let h = ''
  if (style === 'hidden') return ''
  if (style === 'custom') {
    const id = look.tabbar
    if (id === 'status') {
      h = tabs.map((n, i) => i === 0 ? T(` ${i + 1}: ${n} `, acc, ink, 1) : T(` ${i + 1}: ${n} `, bar, ifg)).join('')
      h += `<span class="fill" style="background:${bar}"></span>` + T(' ~/code/api', bar, A(t, 7)) + T(' │ ', bar, ifg) + T(' main', bar, A(t, 2)) + T(' │ ', bar, ifg) + T('cpu 7%  ram 31% ', bar, A(t, 6)) + T(' 14:02 ', acc, ink, 1)
    } else if (id === 'pills') {
      h = tabs.map((n, i) => { const b = i === 0 ? acc : ib, f = i === 0 ? ink : ifg; return `<span style="background:${bar};color:${b};padding:2px 0 2px 6px">${RL}</span>` + T(`${i + 1} ${n}`, b, f, i === 0) + `<span style="background:${bar};color:${b};padding:2px 0">${RR}</span>` }).join('')
      h += `<span class="fill" style="background:${bar}"></span><span style="background:${bar};color:${acc};padding:2px 0">${RL}</span>` + T('Tue 14:02', acc, ink, 1) + `<span style="background:${bar};color:${acc};padding:2px 6px 2px 0">${RR}</span>`
    } else if (id === 'bios') {
      h = tabs.map((n, i) => T(`F${i + 1}`, i === 0 ? acc : ifg, i === 0 ? ink : bar, 1) + T(n.toUpperCase().padEnd(6), bar, i === 0 ? acc : ifg, i === 0)).join(T(' ', bar, bar))
      h += `<span class="fill" style="background:${bar}"></span>` + ['^T NEW', '^W CLOSE', '^Q QUIT'].map(x => T(x.slice(0, 2), ifg, bar, 1) + T(x.slice(2) + ' ', bar, ifg)).join('') + T(' 14:02:09 ', acc, ink, 1)
    } else if (id === 'dots') {
      h = `<span class="fill" style="background:${bar};text-align:center;color:${ifg}"><b style="color:${acc}">●</b>··   ${esc(tabs[0])}</span>`
    }
  } else if (style === 'powerline') {
    const ps = s.tab_powerline_style || 'angled', sep = ps === 'slanted' ? '' : ps === 'round' ? RR : PL
    h = tabs.map((n, i) => { const b = i === 0 ? acc : ib, f = i === 0 ? ink : ifg, nb = i === 0 ? ib : (i + 1 < tabs.length ? ib : bar); return T(` ${i + 1}: ${n} `, b, f, i === 0) + `<span style="background:${nb};color:${b};padding:2px 0">${sep}</span>` }).join('') + `<span class="fill" style="background:${bar}"></span>`
  } else if (style === 'separator') {
    const sepr = (s.tab_separator || '" │ "').replace(/^"|"$/g, '')
    h = tabs.map((n, i) => T(` ${i + 1}: ${n} `, i === 0 ? acc : bar, i === 0 ? ink : ifg, i === 0)).join(T(sepr, bar, ifg)) + `<span class="fill" style="background:${bar}"></span>`
  } else { // fade, slant and anything else
    h = tabs.map((n, i) => T(` ${i + 1}: ${n} `, i === 0 ? acc : mix(bar, ib, .6), i === 0 ? ink : ifg, i === 0)).join(T('', bar, bar)) + `<span class="fill" style="background:${bar}"></span>`
  }
  return `<div class="tb" style="background:${bar}">${h}</div>`
}

function win (t, look, promptId, { lines = null, cursor = true, extraClass = '' } = {}) {
  const s = look.settings, c = t.colors
  const op = parseFloat(s.background_opacity || '1'), blur = parseFloat(s.background_blur || '0')
  const pad = Math.max(4, Math.min(26, Math.round(parseFloat(s.window_padding_width || '8') * .75)))
  const lh = s.modify_font && /cell_height\s+(\d+)%/.test(s.modify_font) ? 1.45 * (+RegExp.$1 / 100) : 1.5
  const shape = s.cursor_shape || 'block', still = s.cursor_blink_interval === '0' ? ' still' : ''
  const curColor = c.cursor
  const pl = promptLines(promptId, t)
  const last = pl[pl.length - 1], head = pl.slice(0, -1)
  const body = lines || [...head, last + sp(c.fg, 'eza --icons'), ...sampleOut(t), '', ...head]
  const cur = cursor ? `<span class="cur ${shape}${still}" style="background:${curColor}"></span>` : ''
  const edge = s.tab_bar_edge === 'bottom'
  const tb = tabBar(t, look)
  const wall = op < 1 ? `<div class="wall" style="background:radial-gradient(circle at 18% 25%, ${rgba(A(t, 5), .9)}, transparent 45%), radial-gradient(circle at 85% 80%, ${rgba(A(t, 4), .9)}, transparent 50%), linear-gradient(135deg, ${A(t, 1)}, ${A(t, 6)})"></div>` : ''
  const termBg = op < 1 ? rgba(c.bg, op) : c.bg
  const filt = op < 1 && blur ? `backdrop-filter:blur(${Math.min(blur, 24) / 2}px);-webkit-backdrop-filter:blur(${Math.min(blur, 24) / 2}px);` : ''
  const border = s.window_border_width ? `box-shadow:inset 0 0 0 1px ${c.selection_bg};` : ''
  return `<div class="win ${extraClass}" style="font-family:${fontCss(look)};color:${c.fg}">${wall}<div class="term" style="background:${termBg};${filt}${border};height:100%;display:flex;flex-direction:column">` +
    (edge ? '' : tb) +
    `<div class="body" style="padding:${pad}px ${pad + 2}px;line-height:${lh};flex:1">${body.map(l => `<div>${l || ' '}</div>`).join('')}<div>${last}${cur}</div></div>` +
    (edge ? tb : '') + `</div></div>`
}

// ---- sections ----------------------------------------------------------------------------------------------
const byId = (list, id) => list.find(x => x.id === id)

function drawCounts () {
  const n = D.meta.counts
  $('#counts').innerHTML = [['themes', n.themes], ['makeovers', n.makeovers], ['looks', n.looks], ['prompts', n.prompts], ['tab bars', n.tabbars + 5], ['claude layouts', n.layouts], ['palettes', n.palettes], ['status lines', n.statuslines], ['reply styles', n.outputStyles]]
    .map(([k, v]) => `<span><b>${v}</b>${k}</span>`).join('')
  for (const k of ['themes', 'looks', 'prompts', 'makeovers']) $('#n-' + k).textContent = `# ${n[k]}`
  $('#ver').textContent = 'v' + D.meta.version
}

function drawMakeovers () {
  $('#makeover-grid').innerHTML = D.makeovers.map(m => {
    const t = byId(D.themes, m.theme), l = byId(D.looks, m.look)
    return `<article class="card mkcard" data-id="${m.id}">
      <button type="button" class="try" data-theme="${t.id}" aria-label="wear ${esc(m.name)} colors on this page">${win(t, l, m.prompt)}</button>
      <div class="meta"><div class="name">${esc(m.name)}<small>${esc(t.name)} · ${esc(l.name)}</small></div>
      <div class="desc">${esc(m.description)}</div>${cmd('ricekit makeover ' + m.id)}</div></article>`
  }).join('')
}

let tagOn = 'all'
const creditShort = t => {
  if (t.credit === 'ricekit original') return 'ricekit original'
  const [who, url] = t.credit.includes(' — ') ? t.credit.split(' — ') : ['', t.credit]
  if (who) return 'by ' + who
  const m = /github(?:usercontent)?\.com\/([^/]+)/.exec(url || '')
  return m ? 'by ' + m[1] : 'from ' + (url || '').replace(/^https?:\/\//, '').split('/')[0]
}
function drawThemes () {
  const tags = ['all', 'dark', 'light', ...[...new Set(D.themes.flatMap(t => t.tags))].filter(x => x !== 'dark').sort()]
  $('#theme-tags').innerHTML = tags.map(x => `<button type="button" class="chip" data-tag="${x}" aria-pressed="${x === tagOn}">${x}</button>`).join('')
  $('#theme-grid').innerHTML = D.themes.map(t => {
    const c = t.colors, m = muted(t)
    return `<article class="card" data-id="${t.id}" data-s="${esc((t.id + ' ' + t.name + ' ' + t.tags.join(' ') + ' ' + t.variant + ' ' + (t.credit || '')).toLowerCase())}" data-tags="${t.tags.join(' ')} ${t.variant}">
      <button type="button" class="try" data-theme="${t.id}" aria-label="wear ${esc(t.name)}">
        <div class="sw" style="background:${c.bg};color:${c.fg}">
          <div class="row">${sp(A(t, 2), '❯ ', 1)}${sp(c.fg, 'git status')}</div>
          <div class="row">${sp(A(t, 1), 'modified: ')}${sp(c.fg, 'kitty.conf')}</div>
          <div class="row">${sp(A(t, 4), 'theme ')}${sp(A(t, 5), t.id)} ${sp(m, '# ' + t.variant)}</div>
          <div class="dots">${c.ansi.slice(0, 8).map(x => `<i style="background:${x}"></i>`).join('')}</div>
          <div class="dots" style="margin-top:0">${c.ansi.slice(8).map(x => `<i style="background:${x}"></i>`).join('')}</div>
        </div></button>
      <div class="meta"><div class="name">${esc(t.name)}<small>${esc(t.variant)}</small></div>
      <div class="desc" title="${esc(t.credit + ' · ' + t.license)}">${esc(creditShort(t))}</div>${cmd('ricekit theme ' + t.id)}</div></article>`
  }).join('')
  filterThemes()
}
function filterThemes () {
  const q = $('#q').value.trim().toLowerCase()
  let n = 0
  document.querySelectorAll('#theme-grid .card').forEach(el => {
    const show = (tagOn === 'all' || el.dataset.tags.split(' ').includes(tagOn)) && (!q || q.split(/\s+/).every(w => el.dataset.s.includes(w)))
    el.hidden = !show; if (show) n++
  })
  $('#theme-empty').hidden = n > 0
  if (wearing) document.querySelectorAll('#theme-grid .card').forEach(el => el.classList.toggle('on', el.dataset.id === wearing.id))
}

function drawLooks () {
  if (!wearing) return
  $('#look-grid').innerHTML = D.looks.map(l => `<article class="card lookcard" data-id="${l.id}">
    ${win(wearing, l, 'pure')}
    <div class="meta"><div class="name">${esc(l.name)}<small>${esc(l.font.replace(' Nerd Font Mono', ''))}</small></div>
    <div class="desc">${esc(l.description)}</div>${cmd('ricekit look ' + l.id)}</div></article>`).join('')
}

function drawPrompts () {
  if (!wearing) return
  const plain = { id: 'x', settings: { tab_bar_style: 'hidden', window_padding_width: '10', cursor_shape: 'block' }, font: 'JetBrainsMono Nerd Font Mono', fontpkg: 'JetBrainsMono' }
  $('#prompt-grid').innerHTML = D.prompts.map(p => {
    const ok = promptLines(p.id, wearing), bad = promptLines(p.id, wearing, { err: 1, dir: '~/code/api/src', branch: 'fix/401', dur: '14s' })
    const lines = [...ok.slice(0, -1), ok[ok.length - 1] + sp(wearing.colors.fg, 'make test'), sp(A(wearing, 1), 'FAIL') + sp(wearing.colors.fg, ' 1 of 12'), ...bad.slice(0, -1)]
    return `<article class="card" data-id="${p.id}">
      ${win(wearing, plain, p.id, { lines })}
      <div class="meta"><div class="name">${esc(p.name)}</div><div class="desc">${esc(p.description)}</div>${cmd('ricekit prompt ' + p.id)}</div></article>`
  }).join('')
  document.querySelectorAll('#prompt-grid .win').forEach(w => { w.style.height = '150px' })
}

// ---- Claude Code simulator ---------------------------------------------------------------------------------
const CC = {
  layout: store.get('cc.layout') || 'hud', palette: store.get('cc.palette') || 'terminal', spinner: 'hacker',
  meter: 'band', status: 'hud', style: 'reviewer',
}
const SPIN = {
  hacker: [['Decrypting', 'Tracing packets', 'Bypassing firewall'], ['Breached', 'Decrypted']],
  calm: [['Steeping', 'Considering', 'Settling'], ['Settled', 'Steeped']],
  pirate: [['Hoisting sails', 'Reading the map', 'Plundering'], ['Plundered', 'Anchored']],
  kitchen: [['Simmering', 'Whisking', 'Reducing'], ['Plated', 'Served']],
  space: [['Plotting a burn', 'Docking', 'Pinging Houston'], ['Docked', 'Splashdown']],
  wizard: [['Consulting the grimoire', 'Scrying', 'Brewing'], ['Conjured', 'Enchanted']],
  default: [['Thinking', 'Pondering', 'Noodling'], ['Cooked', 'Brewed']],
}
const ANSWERS = {
  reviewer: { card: 'Fixed: login returns 401', body: ['A wrong password now returns 401, and all 12 login tests pass.', '', 'The bcrypt compare threw on a bad hash and nothing caught it, so the handler answered 500.', '', 'Changed: src/auth/login.ts:18-20. Not checked: the signup flow.'], phases: ['Reading the handler and its test.', 'Found it: an uncaught bcrypt error. Fixing, then re-running tests.'] },
  focus: { card: 'Fixed: login returns 401', body: ['A wrong password returns 401 now; 12/12 tests pass.', '', 'src/auth/login.ts:18-20 catches the bcrypt error.'], phases: [] },
  pair: { body: ['The test was right and the code was wrong: when the password didn\'t match, bcrypt threw and nothing caught it, so we sent a 500.', '', 'I caught that case in src/auth/login.ts, so it returns 401 now. All 12 login tests pass.'], phases: ['Looking at the login handler and what the test expects.', 'Got it, patching the compare call.'] },
  speed: { body: ['Fixed. An uncaught bcrypt error made it 500; it returns 401 now (src/auth/login.ts:18). 12/12 pass.'], phases: [] },
  teacher: { card: 'Fixed: login returns 401', body: ['A wrong password returns 401 now, and the 12 tests pass.', '', 'How it works: bcrypt.compare rejects when the stored hash is malformed. An await without try/catch turns that rejection into an exception, and Express answers unhandled ones with 500.', '', 'Worth remembering: any await on a library call can throw for reasons that have nothing to do with your input.'], phases: ['Reading the handler first, because the status code comes from there.', 'The compare call can throw. Wrapping it and re-running tests.'] },
  'terse-log': { card: 'login 401 fix', body: ['- catch bcrypt compare error (src/auth/login.ts:18)', '- return 401 on mismatch (src/auth/login.ts:20)', '- ran npm test -- login: 12 passed', 'untested: signup flow'], phases: [] },
}
const pal = () => {
  if (CC.palette !== 'terminal') return D.claude.palettes[CC.palette]
  const t = wearing
  return { bg: t.colors.bg, fg: t.colors.fg, accent: A(t, 5), muted: muted(t), surface: mix(t.colors.bg, t.colors.fg, .14), red: A(t, 1), green: A(t, 2), yellow: A(t, 3), blue: A(t, 4), magenta: A(t, 5), cyan: A(t, 6) }
}
let sim = { step: 0, tokIn: 0, tokOut: 0, cache: 0, t0: 0, timer: null }
const STEPS = 7 // 0 typed · 1 read · 2 read · 3 edit · 4 bash · 5 answer · 6 idle
const kfmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n)
const mbar = (p, w = 8) => { const f = Math.round(p / 100 * w); return '▰'.repeat(f) + '▱'.repeat(w - f) }

function ccRender () {
  const P = pal(), L = CC.layout, st = sim.step, ans = ANSWERS[CC.style]
  const T = (c, s, b) => sp(c, s, b), BG = (b, f, s, bo) => bgs(b, f, s, bo)
  const out = []
  const ln = h => out.push(`<div class="ln">${h}</div>`)
  // welcome
  if (L === 'hud') ln(BG(P.accent, P.bg, ' ◆ CLAUDE//HUD ', 1) + `<span style="color:${P.accent};background:${P.surface}">${PL}</span>` + BG(P.surface, P.fg, ' Opus 5.5 ', 1) + `<span style="color:${P.surface};background:${P.green}">${PL}</span>` + BG(P.green, P.bg, ' ~/code/api ', 1) + T(P.green, PL))
  else if (L === 'zen') ln(T(P.muted, 'claude · Opus 5.5'))
  else if (L === 'plain') ln(T(P.accent, '✻ ', 1) + T(P.fg, 'Welcome to Claude Code', 1))
  else ln(T(P.accent, '✻ Claude Code', 1) + T(P.muted, '  v2 · Opus 5.5 · ~/code/api'))
  if (L === 'hud') ln(T(P.muted, '  link established'))
  ln('')
  // the user's message
  const q = 'why does the login test fail?'
  if (L === 'hud') out.push(`<div class="right"><span class="boxr" style="border-color:${P.accent};color:${P.fg};font-weight:700">${esc(q)}</span>${BG(P.accent, P.bg, ' YOU ', 1)}</div>`)
  else if (L === 'chat') out.push(`<div class="right"><span class="boxr" style="border-color:${P.accent};color:${P.fg};font-weight:700">${esc(q)}</span></div>`)
  else if (L === 'cards') out.push(`<div class="boxc" style="border-color:${P.muted}">${T(P.muted, 'you')}\n${T(P.fg, q)}</div>`)
  else if (L === 'zen') ln(T(P.accent, '› ') + T(P.muted, q))
  else ln(T(P.muted, '> ') + T(P.fg, q))
  ln('')
  // work
  const tools = [['Read', 'src/auth/login.ts', 'Read 42 lines', P.cyan], ['Read', 'src/auth/login.test.ts', 'Read 30 lines', P.cyan], ['Edit', 'src/auth/login.ts', '+3 −1', P.yellow], ['Bash', 'npm test -- login', '12 passed', P.green]]
  const phase = i => { if (ans.phases[i]) ln(T(P.accent, '» ') + T(P.muted, ans.phases[i])) }
  tools.forEach(([n, a, r, col], i) => {
    if (st < i + 1) return
    if (i === 0) phase(0)
    if (i === 2) phase(1)
    const lead = L === 'hud' ? BG(col, P.bg, ` ${n.toUpperCase().padEnd(5)} `, 1) + ' '
      : L === 'chat' ? T(P.accent, '┃ ', 1) + T(col, '↳ ')
      : L === 'cards' ? T(col, `[${n.toLowerCase()}] `)
      : ''
    const dot = L === 'zen' ? T(P.muted, '· ') : T(col, '● ')
    ln(lead + dot + T(P.fg, n, 1) + T(P.fg, `(${a})`))
    ln((L === 'hud' ? '        ' : L === 'chat' ? '    ' : '') + T(P.muted, '  ⎿  ' + r))
  })
  // answer
  if (st >= 5) {
    ln('')
    const body = ans.body.map(b => esc(b)).join('\n')
    if (ans.card) out.push(`<div class="${L === 'hud' ? 'boxs' : 'boxc'}" style="border-color:${P.accent};color:${P.fg}">${T(P.accent, '◆ ' + ans.card, 1)}\n${body}</div>`)
    else if (L === 'cards') out.push(`<div style="margin:6px 0">${T(P.accent, 'claude', 1)}\n<span style="color:${P.fg};white-space:pre-wrap">${body}</span></div>`)
    else ans.body.forEach((b, i) => ln((i === 0 ? (L === 'hud' ? T(P.accent, '◆ ', 1) : L === 'chat' ? T(P.accent, '┃ ', 1) : L === 'plain' ? T(P.fg, '● ') : '') : (L === 'hud' || L === 'chat' ? '  ' : '')) + T(P.fg, b)))
  }
  // spinner / done
  const [sw, dw] = SPIN[CC.spinner]
  const loud = L === 'hud'
  const secs = Math.round((performance.now() - sim.t0) / 1000)
  if (st >= 1 && st < 5) { const w = sw[(st - 1) % sw.length]; ln(T(P.accent, '✻ ') + T(P.accent, (loud ? '▓▒░ ' + w.toUpperCase() : w) + '…') + T(P.muted, ` (${secs}s · esc to interrupt)`)) }
  if (st >= 5) { const w = dw[0]; ln(T(P.muted, '✻ ' + (loud ? '◆ ' + w.toUpperCase() : w) + ' for 41s')) }
  ln('')
  // band + meter
  if (st >= 1) {
    const n = Math.min(st, 4), counts = {}
    tools.slice(0, n).forEach(([nm]) => { counts[nm] = (counts[nm] || 0) + 1 })
    const top = Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(' ')
    const segs = [[` ${st >= 5 ? 'last ' : ''}00:${String(Math.min(st * 7, 41)).padStart(2, '0')} `, P.accent, P.bg], [` ${n} tool${n === 1 ? '' : 's'} · ${top} `, P.green, P.bg]]
    const last = tools[n - 1]
    if (last) segs.push([` ▸ ${last[0]} ${last[1].split('/').pop()} `, P.surface, P.fg])
    ln(segs.map(([s, b, f], i) => BG(b, f, s, 1) + `<span style="color:${b};${segs[i + 1] ? 'background:' + segs[i + 1][1] : ''}">${PL}</span>`).join('') + `<span style="float:right;color:${P.cyan};font-weight:700">14:02</span>`)
  }
  if (CC.meter === 'band') {
    const ctx = 18 + st * 4, five = 22 + Math.floor(st / 2), usd = (0.04 * st + 0.02).toFixed(2)
    const heat = p => p >= 85 ? P.red : p >= 60 ? P.yellow : P.green
    const parts = [[`tok ${kfmt(sim.tokIn + sim.cache)}↓ ${kfmt(sim.tokOut)}↑`, P.fg], [`session ${kfmt(84200 + sim.tokIn + sim.cache + sim.tokOut)}`, P.muted], [`ctx ${mbar(ctx)} ${ctx}%`, heat(ctx)], [`five hour ${mbar(five, 6)} ${five}%`, heat(five)], [`~$${usd}`, P.muted]]
    ln(parts.map(([s, c], i) => T(i ? P.muted : P.accent, i ? '  │ ' : '◈ ') + T(c, s)).join(''))
  }
  // composer
  out.push(`<div class="prompt" style="border-color:${P.muted}">${T(P.muted, '> ')}<span class="cur" style="background:${P.fg};display:inline-block;width:.6em;height:1.1em;vertical-align:text-bottom"></span></div>`)
  // status line
  out.push(`<div class="ln">${statusLine(P)}</div>`)
  if (CC.meter === 'toast' && st >= 5) out.push(`<div class="ln" style="text-align:right">${BG(P.surface, P.fg, ` turn: ${kfmt(sim.tokIn + sim.cache)} in · ${kfmt(sim.tokOut)} out `)}</div>`)
  $('#cc-win').style.background = P.bg
  $('#cc-win').style.color = P.fg
  $('#cc-win').style.fontFamily = L === 'hud' ? 'VT323, var(--mono)' : 'var(--mono)'
  $('#cc-win').style.fontSize = L === 'hud' ? '16px' : '13px'
  $('#cc-win').innerHTML = out.join('')
}

function statusLine (P) {
  const ctx = 18 + sim.step * 4, tin = 48213 + sim.tokIn, tout = 9120 + sim.tokOut
  const BG = (b, f, s) => bgs(b, f, s, 1), T = sp
  const segs = (list) => list.map(([s, b, f], i) => BG(b, f, s) + `<span style="color:${b};${list[i + 1] ? 'background:' + list[i + 1][1] : ''}">${PL}</span>`).join('')
  const heat = p => p >= 85 ? P.red : p >= 60 ? P.yellow : P.green
  switch (CC.status) {
    case 'powerline': return segs([['  api ', P.accent, P.bg], ['  main ', P.green, P.bg], [' Opus 5.5 ', P.surface, P.fg], [` ctx ${ctx}% `, heat(ctx), P.bg], [` ${kfmt(tin)}↓ ${kfmt(tout)}↑ `, P.surface, P.fg]])
    case 'hud': return segs([['  api ', P.accent, P.bg], ['  main ', P.green, P.bg], [' Opus 5.5 ', P.surface, P.fg]]) + '  ' + T(P.accent, '◈') + ' ' + T(P.fg, `${kfmt(tin)}↓ ${kfmt(tout)}↑`) + '  ' + T(heat(ctx), 'ctx ' + mbar(ctx, 6)) + '  ' + T(P.green, '5h 22%')
    case 'meter': return T(P.accent, '◈ ', 1) + T(P.fg, `${kfmt(tin)}↓ ${kfmt(tout)}↑`) + T(P.muted, ' │ ctx ') + T(heat(ctx), mbar(ctx) + ` ${ctx}%`) + T(P.muted, ' │ 5h ') + T(P.green, mbar(22, 6) + ' 22%') + T(P.muted, ' │ 7d ') + T(P.yellow, mbar(64, 6) + ' 64%') + T(P.muted, ' │ ~$0.43 │ Opus 5.5')
    case 'minimal': return T(P.accent, 'api') + T(P.muted, ' · ') + T(P.green, 'main') + T(P.muted, ' · Opus 5.5')
    case 'brackets': return T(P.accent, '[api] ') + T(P.green, '[main] ') + T(P.muted, '[Opus 5.5] ') + T(heat(ctx), `[ctx ${ctx}%] `) + T(P.muted, `[${kfmt(tin)} in ${kfmt(tout)} out]`)
  }
  return ''
}

function ccCommands () {
  const p = CC.palette === 'terminal' ? '' : ' --palette ' + CC.palette
  const list = [`ricekit claude layout ${CC.layout}${p}`, `ricekit claude spinner ${CC.spinner}`, `ricekit claude meter ${CC.meter}`, `ricekit claude statusline ${CC.status}${p}`, `ricekit claude style ${CC.style}`]
  $('#cc-cmds').innerHTML = list.map(c => cmd(c)).join('') + cmd(list.join(' && '), 'all')
}

function ccOpts () {
  const palList = Object.keys(D.claude.palettes)
  const groups = {
    layout: D.claude.layouts.map(l => [l.id, l.id, l.description]),
    palette: palList.map(id => [id, id, D.claude.palettes[id].name]),
    spinner: D.claude.spinners.map(s => [s, s, '']),
    meter: [['band', 'band', 'above the prompt, live'], ['toast', 'toast', 'a note after each turn'], ['off', 'off', '']],
    status: D.claude.statuslines.map(s => [s.id, s.id, s.description]),
    style: D.claude.outputStyles.map(s => [s.id, s.name.toLowerCase(), s.description]),
  }
  for (const [k, opts] of Object.entries(groups)) {
    const el = $('#cc-' + k)
    el.innerHTML = opts.map(([v, label, d]) => {
      const swatch = k === 'palette' ? `<span class="sw2" style="background:${v === 'terminal' ? 'var(--acc)' : D.claude.palettes[v].accent};color:${v === 'terminal' ? 'var(--fg)' : D.claude.palettes[v].bg}"></span>` : ''
      return `<button type="button" data-k="${k}" data-v="${v}" title="${esc(d)}" aria-pressed="${CC[k] === v}">${swatch}${esc(label)}</button>`
    }).join('')
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('.opts button[data-k]'); if (!b) return
  CC[b.dataset.k] = b.dataset.v; store.set('cc.' + b.dataset.k, b.dataset.v)
  b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b))
  ccCommands(); ccRender()
})

function drawClaude () { if (D.claude && wearing) { ccRender() } }

// tokens per step: what a real turn looks like, roughly
const USAGE = [[0, 0, 0], [3, 180, 31200], [2, 95, 33900], [4, 420, 35100], [3, 60, 36000], [2, 640, 36900]]
function simLoop () {
  if (reduce) { sim.step = 5; USAGE.forEach(([i, o, c]) => { sim.tokIn += i; sim.tokOut += o; sim.cache += c }); ccRender(); return }
  const tick = () => {
    sim.step = (sim.step + 1) % STEPS
    if (sim.step === 0) { sim.tokIn = 0; sim.tokOut = 0; sim.cache = 0; sim.t0 = performance.now() }
    const u = USAGE[sim.step]
    if (u) { // count up smoothly, as each response lands
      const [i, o, c] = u, from = [sim.tokIn, sim.tokOut, sim.cache], t0 = performance.now()
      const anim = now => { const k = Math.min(1, (now - t0) / 500); sim.tokIn = Math.round(from[0] + i * k); sim.tokOut = Math.round(from[1] + o * k); sim.cache = Math.round(from[2] + c * k); ccRender(); if (k < 1) requestAnimationFrame(anim) }
      requestAnimationFrame(anim)
    } else ccRender()
    sim.timer = setTimeout(tick, sim.step === 5 ? 3800 : sim.step === 6 ? 1400 : 1300)
  }
  sim.t0 = performance.now(); tick()
}
// pause when off screen
let simOn = false
new IntersectionObserver(es => es.forEach(en => {
  if (en.isIntersecting && !simOn) { simOn = true; simLoop() }
  else if (!en.isIntersecting && simOn && !reduce) { simOn = false; clearTimeout(sim.timer) }
})).observe($('#cc-win'))

// ---- interactions ----------------------------------------------------------------------------------------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-theme]'); if (!b) return
  wear(byId(D.themes, b.dataset.theme))
})
$('#q').addEventListener('input', filterThemes)
$('#theme-tags').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return
  tagOn = b.dataset.tag
  document.querySelectorAll('#theme-tags .chip').forEach(x => x.setAttribute('aria-pressed', x === b))
  filterThemes()
})
$('#shuffle').addEventListener('click', () => { let t; do { t = D.themes[Math.floor(Math.random() * D.themes.length)] } while (t === wearing); wear(t) })
$('#reset').addEventListener('click', () => wear(byId(D.themes, 'hacker-hud')))
document.addEventListener('keydown', e => {
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); $('#q').focus(); $('#themes').scrollIntoView() }
})

// tab bar: mark the section in view, tick the clock
const secObs = new IntersectionObserver(es => es.forEach(en => {
  if (en.isIntersecting) document.querySelectorAll('.tab').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id))
}), { rootMargin: '-40% 0px -55% 0px' })
document.querySelectorAll('.sec').forEach(s => secObs.observe(s))
const clock = () => { const d = new Date(); $('#clock').textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }
clock(); setInterval(clock, 15000)


// ---- setup builder: one command for a whole setup, and a link to share it -----------------------------------
const SITE = 'https://ricekit.vercel.app'
const B = { os: 'any', mode: 'makeover', makeover: 'hacker-hud', theme: 'tokyo-night', look: 'cockpit', prompt: 'powerline', tools: true,
  claude: true, layout: 'hud', palette: 'terminal', status: 'hud', meter: 'band', style: '' }
const OS = [['any', 'any linux'], ['debian', 'debian / ubuntu'], ['arch', 'arch']]
function bSteps () {
  const st = B.mode === 'makeover' ? [['makeover', B.makeover]]
    : [['theme', B.theme], ['look', B.look], ['prompt', B.prompt], ...(B.tools ? [['tools']] : [])]
  if (B.claude) {
    const pal = B.palette === 'terminal' ? [] : ['--palette', B.palette]
    st.push(['claude', 'layout', B.layout, ...pal])
    if (B.meter !== 'band') st.push(['claude', 'meter', B.meter])
    st.push(['claude', 'statusline', B.status, ...pal])
    if (B.style) st.push(['claude', 'style', B.style])
  }
  return st
}
function bCommand () {
  const st = bSteps()
  if (B.os === 'any') return `curl -fsSL ${SITE}/install | bash -s -- ${st.map(x => x.join(' ')).join(' + ')}`
  const run = st.map(x => 'ricekit ' + x.join(' ')).join(' && ')
  if (B.os === 'debian') return `curl -fsSLO https://github.com/Mrdoodler/ricekit/releases/latest/download/ricekit_all.deb && sudo apt install -y ./ricekit_all.deb && ${run}`
  return `d=$(mktemp -d) && git clone -q --depth 1 https://github.com/Mrdoodler/ricekit "$d" && (cd "$d/packaging/arch" && makepkg -si --noconfirm) && ${run}`
}
const bTheme = () => byId(D.themes, B.mode === 'makeover' ? byId(D.makeovers, B.makeover).theme : B.theme)
function bShareUrl () {
  const q = new URLSearchParams({ os: B.os })
  if (B.mode === 'makeover') q.set('m', B.makeover)
  else { q.set('t', B.theme); q.set('l', B.look); q.set('p', B.prompt); if (B.tools) q.set('tools', '1') }
  if (B.claude) { q.set('cl', B.layout); q.set('cp', B.palette); q.set('cs', B.status); q.set('cm', B.meter); if (B.style) q.set('st', B.style) } else q.set('c', '0')
  return `${SITE}/?${q}#setup`
}
function bRender (wearIt = true) {
  const t = bTheme(), m = byId(D.makeovers, B.makeover)
  const look = byId(D.looks, B.mode === 'makeover' ? m.look : B.look), pr = B.mode === 'makeover' ? m.prompt : B.prompt
  $('#b-makeover-wrap').hidden = B.mode !== 'makeover'
  $('#b-custom').hidden = B.mode === 'makeover'
  $('#b-claude-opts').hidden = !B.claude
  for (const [k, v] of Object.entries({ makeover: B.makeover, theme: B.theme, look: B.look, prompt: B.prompt, layout: B.layout, palette: B.palette, status: B.status, meter: B.meter, style: B.style })) $('#b-' + k).value = v
  $('#b-tools').checked = B.tools; $('#b-claude').checked = B.claude
  document.querySelectorAll('#b-os button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === B.os))
  document.querySelectorAll('#b-mode button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === B.mode))
  $('#b-prev').innerHTML = win(t, look, pr)
  const c = bCommand()
  $('#b-cmd').textContent = c
  $('.b-cmd').dataset.copy = c
  $('#b-note').textContent = B.os === 'any' ? 'installs to ~/.local, no sudo for ricekit itself' : B.os === 'debian' ? 'asks for your sudo password once, for the package' : 'needs base-devel and git; asks for sudo to install the package'
  if (wearIt && wearing !== t) wear(t, true)
}
function bInit () {
  const opt = (list, f) => list.map(x => `<option value="${esc(x.id)}">${esc(f(x))}</option>`).join('')
  $('#b-makeover').innerHTML = opt(D.makeovers, x => x.name)
  $('#b-theme').innerHTML = opt(D.themes, x => x.name)
  $('#b-look').innerHTML = opt(D.looks, x => x.name)
  $('#b-prompt').innerHTML = opt(D.prompts, x => x.name)
  $('#b-layout').innerHTML = opt(D.claude.layouts, x => x.id)
  $('#b-palette').innerHTML = opt(Object.entries(D.claude.palettes).map(([id, p]) => ({ id, name: p.name })), x => x.name)
  $('#b-status').innerHTML = opt(D.claude.statuslines, x => x.name)
  $('#b-style').insertAdjacentHTML('beforeend', opt(D.claude.outputStyles, x => x.name))
  $('#b-os').innerHTML = OS.map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join('')
  $('#b-mode').innerHTML = [['makeover', 'a makeover'], ['custom', 'mix my own']].map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join('')
  // guess the visitor's system from the browser, only as a starting point
  const ua = navigator.userAgent.toLowerCase()
  if (/ubuntu|debian/.test(ua)) B.os = 'debian'
  // a shared link wins
  const q = new URLSearchParams(location.search), ok = (list, id) => list.some(x => x.id === id)
  let shared = false
  if (['any', 'debian', 'arch'].includes(q.get('os'))) { B.os = q.get('os'); shared = true }
  if (ok(D.makeovers, q.get('m'))) { B.mode = 'makeover'; B.makeover = q.get('m'); shared = true }
  if (ok(D.themes, q.get('t')) && ok(D.looks, q.get('l')) && ok(D.prompts, q.get('p'))) { B.mode = 'custom'; B.theme = q.get('t'); B.look = q.get('l'); B.prompt = q.get('p'); B.tools = q.get('tools') === '1'; shared = true }
  if (q.get('c') === '0') B.claude = false
  if (ok(D.claude.layouts, q.get('cl'))) B.layout = q.get('cl')
  if (q.get('cp') in D.claude.palettes) B.palette = q.get('cp')
  if (ok(D.claude.statuslines, q.get('cs'))) B.status = q.get('cs')
  if (['band', 'toast', 'off'].includes(q.get('cm'))) B.meter = q.get('cm')
  if (ok(D.claude.outputStyles, q.get('st'))) B.style = q.get('st')
  if (shared) {
    const what = B.mode === 'makeover' ? byId(D.makeovers, B.makeover).name : `${byId(D.themes, B.theme).name} + ${byId(D.looks, B.look).name}`
    $('#shared').hidden = false
    $('#shared').textContent = `someone shared their setup with you: ${what}${B.claude ? ', with Claude Code restyled' : ''}. copy the command below and paste it into your terminal.`
  }
  document.querySelector('#setup').addEventListener('change', e => {
    const id = e.target.id.replace('b-', '')
    if (id === 'tools' || id === 'claude') B[id] = e.target.checked
    else if (id in B) B[id] = e.target.value
    bRender()
  })
  document.querySelector('#setup').addEventListener('click', e => {
    const b = e.target.closest('#b-os button, #b-mode button'); if (!b) return
    B[b.closest('#b-os') ? 'os' : 'mode'] = b.dataset.v; bRender()
  })
  $('#b-share').addEventListener('click', async e => {
    const url = bShareUrl()
    try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'my ricekit setup', url }); else { await navigator.clipboard.writeText(url); e.target.textContent = 'link copied' } } catch { e.target.textContent = 'copy failed' }
    setTimeout(() => { e.target.textContent = 'copy share link' }, 1600)
  })
  // the makeover cards' copy row stays, and clicking a makeover window also picks it here
  document.addEventListener('click', e => {
    const card = e.target.closest('.mkcard .try'); if (!card) return
    B.mode = 'makeover'; B.makeover = card.closest('.mkcard').dataset.id; bRender(false)
  })
  bRender()
  return shared
}

// ---- boot -------------------------------------------------------------------------------------------------
Promise.all(['themes', 'looks', 'prompts', 'makeovers', 'claude', 'meta', 'tabbars'].map(n => fetch(`data/${n}.json`).then(r => r.json()).then(d => { D[n] = d })))
  .then(() => {
    drawCounts(); drawThemes(); drawMakeovers(); ccOpts(); ccCommands()
    wear(byId(D.themes, store.get('theme')) || byId(D.themes, 'hacker-hud'), true)
    if (bInit()) requestAnimationFrame(() => $('#setup').scrollIntoView())
  })
  .catch(err => { document.body.insertAdjacentHTML('afterbegin', `<p style="padding:20px">couldn't load the data: ${esc(err.message)}</p>`) })
})()
