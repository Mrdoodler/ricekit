// Draws a kitty window (theme × look × prompt) as an HTML string. Pure: runs on the server and in the browser.
import type { Look, Theme } from './data'
import { A, esc, mix, muted, rgba } from './color'

export const PL = '', RL = '', RR = ''
export const sp = (c: string, s: string, b?: boolean | number) => `<span style="color:${c}${b ? ';font-weight:700' : ''}">${esc(s)}</span>`
export const bgs = (bg: string, fg: string, s: string, b?: boolean | number) => `<span style="background:${bg};color:${fg}${b ? ';font-weight:700' : ''}">${esc(s)}</span>`

const FONT: Record<string, string> = {
  JetBrainsMono: 'var(--font-jetbrains), "JetBrains Mono"', GeistMono: '"Geist Mono"', FiraCode: '"Fira Code"', RobotoMono: '"Roboto Mono"',
  DepartureMono: 'VT323', Iosevka: '"Iosevka", "Iosevka Term", "Roboto Mono"', Recursive: '"Recursive"', CommitMono: '"Commit Mono", "IBM Plex Mono"',
  CascadiaCode: '"Cascadia Code", "Fira Code"', VictorMono: '"Victor Mono"', Hack: '"Hack", "DejaVu Sans Mono", "JetBrains Mono"',
  IBMPlexMono: '"IBM Plex Mono"', Monaspace: '"Monaspace Neon", "Geist Mono"',
}
export const fontCss = (l: Look) => `"${l.font}", ${FONT[l.fontpkg] ?? '"JetBrains Mono"'}, monospace`.replace(/"/g, "'")

type PromptOpts = { dir?: string; branch?: string; dur?: string; err?: boolean }
export function promptLines (id: string, t: Theme, o: PromptOpts = {}): string[] {
  const dir = o.dir ?? '~/code/api', br = o.branch ?? 'main', dur = o.dur ?? '2s', ok = !o.err
  const fg = t.colors.fg, bg = t.colors.bg, m = muted(t)
  switch (id) {
    case 'powerline': return [
      bgs(A(t, 4), bg, ` ${dir} `, 1) + `<span style="color:${A(t, 4)};background:${A(t, 2)}">${PL}</span>` + bgs(A(t, 2), bg, `  ${br} `) +
      `<span style="color:${A(t, 2)};background:${A(t, 5)}">${PL}</span>` + bgs(A(t, 5), bg, ` 󰔛 ${dur} `) + sp(A(t, 5), PL),
      sp(ok ? A(t, 6) : A(t, 1), '❯ ', 1)]
    case 'pure': return [sp(A(t, 4), dir) + ' ' + sp(m, br) + ' ' + sp(A(t, 3), dur), sp(ok ? A(t, 5) : A(t, 1), '❯ ')]
    case 'lean': return [sp(A(t, 4), dir.split('/').slice(-2).join('/'), 1) + ' ' + sp(A(t, 2), br) + ' ' + sp(ok ? A(t, 2) : A(t, 1), '› ', 1) + `<span style="float:right;color:${m}">${esc(dur + ' 14:02')}</span>`]
    case 'box': return [sp(m, '╭─') + sp(A(t, 6), 'you', 1) + sp(m, ' in ') + sp(A(t, 4), dir, 1) + sp(m, ' on ') + sp(A(t, 5), ' ' + br, 1) + sp(m, ' took ') + sp(A(t, 3), dur), sp(m, '╰─') + sp(ok ? A(t, 2) : A(t, 1), 'λ ', 1)]
    case 'chips': return [sp(A(t, 6), RL) + bgs(A(t, 6), bg, '󰉋 ' + dir) + sp(A(t, 6), RR) + ' ' + sp(A(t, 5), RL) + bgs(A(t, 5), bg, ' ' + br) + sp(A(t, 5), RR) + ' ' + sp(A(t, 3), RL) + bgs(A(t, 3), bg, '󰔛 ' + dur) + sp(A(t, 3), RR), sp(ok ? A(t, 6) : A(t, 1), '● ', 1)]
    case 'classic': return [sp(A(t, 2), 'you@box', 1) + sp(fg, ':') + sp(A(t, 4), dir, 1) + sp(A(t, 3), '(' + br + ')') + sp(ok ? fg : A(t, 1), '$ ')]
    case 'brackets': return [sp(A(t, 6), `[${dir}]`) + sp(A(t, 5), `[${br}]`) + sp(A(t, 3), `[${dur}]`) + sp(ok ? A(t, 2) : A(t, 1), ' > ', 1)]
    case 'status': return [(ok ? '' : sp(A(t, 1), '✗ 1 ', 1)) + sp(A(t, 3), '⚙ 1 ') + sp(A(t, 4), dir, 1) + ' ' + sp(m, br) + ' ' + sp(ok ? A(t, 2) : A(t, 1), '→ ')]
  }
  return ['$ ']
}

export function sampleOut (t: Theme): string[] {
  const m = muted(t)
  return [
    sp(A(t, 4), ' src/', 1) + '   ' + sp(A(t, 4), ' tests/', 1) + '   ' + sp(A(t, 3), ' package.json') + '   ' + sp(t.colors.fg, ' README.md'),
    sp(A(t, 2), 'M ') + sp(t.colors.fg, 'src/auth/login.ts') + '  ' + sp(A(t, 1), '− 1') + ' ' + sp(A(t, 2), '+ 3'),
    sp(A(t, 3), 'a41f2c9') + ' ' + sp(A(t, 6), '(HEAD → main)') + ' ' + sp(t.colors.fg, 'fix: wrong password returns 401') + ' ' + sp(m, '2m'),
  ]
}

export function tabBar (t: Theme, l: Look, tabs = ['zsh', 'nvim', 'logs']): string {
  const s = l.settings, c = t.colors, style = s.tab_bar_style || 'fade'
  const acc = c.tab_active_bg, ink = c.tab_active_fg, ib = c.tab_inactive_bg, ifg = c.tab_inactive_fg, bar = c.tab_bar_bg
  const T = (txt: string, b: string, f: string, bold?: boolean) => `<span style="background:${b};color:${f}${bold ? ';font-weight:700' : ''}">${esc(txt)}</span>`
  const fill = `<span class="fill" style="background:${bar}"></span>`
  let h = ''
  if (style === 'hidden') return ''
  if (style === 'custom') {
    if (l.tabbar === 'status') {
      h = tabs.map((n, i) => i === 0 ? T(` ${i + 1}: ${n} `, acc, ink, true) : T(` ${i + 1}: ${n} `, bar, ifg)).join('')
      h += fill + T(' ~/code/api', bar, A(t, 7)) + T(' │ ', bar, ifg) + T(' main', bar, A(t, 2)) + T(' │ ', bar, ifg) + T('cpu 7%  ram 31% ', bar, A(t, 6)) + T(' 14:02 ', acc, ink, true)
    } else if (l.tabbar === 'pills') {
      h = tabs.map((n, i) => { const b = i === 0 ? acc : ib, f = i === 0 ? ink : ifg; return `<span style="background:${bar};color:${b};padding:2px 0 2px 6px">${RL}</span>` + T(`${i + 1} ${n}`, b, f, i === 0) + `<span style="background:${bar};color:${b};padding:2px 0">${RR}</span>` }).join('')
      h += fill + `<span style="background:${bar};color:${acc};padding:2px 0">${RL}</span>` + T('Tue 14:02', acc, ink, true) + `<span style="background:${bar};color:${acc};padding:2px 6px 2px 0">${RR}</span>`
    } else if (l.tabbar === 'bios') {
      h = tabs.map((n, i) => T(`F${i + 1}`, i === 0 ? acc : ifg, i === 0 ? ink : bar, true) + T(n.toUpperCase().padEnd(6), bar, i === 0 ? acc : ifg, i === 0)).join(T(' ', bar, bar))
      h += fill + ['^T NEW', '^W CLOSE', '^Q QUIT'].map(x => T(x.slice(0, 2), ifg, bar, true) + T(x.slice(2) + ' ', bar, ifg)).join('') + T(' 14:02:09 ', acc, ink, true)
    } else if (l.tabbar === 'dots') {
      h = `<span class="fill" style="background:${bar};text-align:center;color:${ifg}"><b style="color:${acc}">●</b>··   ${esc(tabs[0])}</span>`
    }
  } else if (style === 'powerline') {
    const ps = s.tab_powerline_style || 'angled', sep = ps === 'slanted' ? '' : ps === 'round' ? RR : PL
    h = tabs.map((n, i) => { const b = i === 0 ? acc : ib, f = i === 0 ? ink : ifg, nb = i + 1 < tabs.length ? ib : bar; return T(` ${i + 1}: ${n} `, b, f, i === 0) + `<span style="background:${nb};color:${b};padding:2px 0">${sep}</span>` }).join('') + fill
  } else if (style === 'separator') {
    const sepr = (s.tab_separator || '" │ "').replace(/^"|"$/g, '')
    h = tabs.map((n, i) => T(` ${i + 1}: ${n} `, i === 0 ? acc : bar, i === 0 ? ink : ifg, i === 0)).join(T(sepr, bar, ifg)) + fill
  } else {
    h = tabs.map((n, i) => T(` ${i + 1}: ${n} `, i === 0 ? acc : mix(bar, ib, 0.6), i === 0 ? ink : ifg, i === 0)).join('') + fill
  }
  return `<div class="tb" style="background:${bar}">${h}</div>`
}

export function windowHtml (t: Theme, l: Look, promptId: string, opts: { lines?: string[]; cursor?: boolean } = {}): string {
  const s = l.settings, c = t.colors
  const op = parseFloat(s.background_opacity || '1'), blur = parseFloat(s.background_blur || '0')
  const pad = Math.max(4, Math.min(26, Math.round(parseFloat(s.window_padding_width || '8') * 0.75)))
  const m = /cell_height\s+(\d+)%/.exec(s.modify_font || '')
  const lh = m ? 1.45 * (+m[1]! / 100) : 1.5
  const shape = s.cursor_shape || 'block', still = s.cursor_blink_interval === '0' ? ' still' : ''
  const pl = promptLines(promptId, t)
  const last = pl[pl.length - 1]!, head = pl.slice(0, -1)
  const body = opts.lines ?? [...head, last + sp(c.fg, 'eza --icons'), ...sampleOut(t), '', ...head]
  const cur = opts.cursor === false ? '' : `<span class="cur ${shape}${still}" style="background:${c.cursor}"></span>`
  const edge = s.tab_bar_edge === 'bottom'
  const tb = tabBar(t, l)
  const wall = op < 1 ? `<div class="wall" style="background:radial-gradient(circle at 18% 25%, ${rgba(A(t, 5), 0.9)}, transparent 45%), radial-gradient(circle at 85% 80%, ${rgba(A(t, 4), 0.9)}, transparent 50%), linear-gradient(135deg, ${A(t, 1)}, ${A(t, 6)})"></div>` : ''
  const termBg = op < 1 ? rgba(c.bg, op) : c.bg
  const filt = op < 1 && blur ? `backdrop-filter:blur(${Math.min(blur, 24) / 2}px);-webkit-backdrop-filter:blur(${Math.min(blur, 24) / 2}px);` : ''
  const border = s.window_border_width ? `box-shadow:inset 0 0 0 1px ${c.selection_bg};` : ''
  return `<div class="win" style="font-family:${fontCss(l)};color:${c.fg}">${wall}<div class="term" style="background:${termBg};${filt}${border}">` +
    (edge ? '' : tb) +
    `<div class="body" style="padding:${pad}px ${pad + 2}px;line-height:${lh}">${body.map(x => `<div>${x || ' '}</div>`).join('')}<div>${last}${cur}</div></div>` +
    (edge ? tb : '') + '</div></div>'
}

/** a theme card's tiny terminal */
export function swatchHtml (t: Theme): string {
  const c = t.colors, m = muted(t)
  return `<div class="sw" style="background:${c.bg};color:${c.fg}">
    <div class="row">${sp(A(t, 2), '❯ ', 1)}${sp(c.fg, 'git status')}</div>
    <div class="row">${sp(A(t, 1), 'modified: ')}${sp(c.fg, 'kitty.conf')}</div>
    <div class="row">${sp(A(t, 4), 'theme ')}${sp(A(t, 5), t.id)} ${sp(m, '# ' + t.variant)}</div>
    <div class="dots">${c.ansi.slice(0, 8).map(x => `<i style="background:${x}"></i>`).join('')}</div>
    <div class="dots" style="margin-top:0">${c.ansi.slice(8).map(x => `<i style="background:${x}"></i>`).join('')}</div></div>`
}

export const creditShort = (t: Theme) => {
  if (t.community) return 'by @' + t.community.author
  if (t.credit === 'ricekit original') return 'ricekit original'
  const [who, url] = t.credit.includes(' — ') ? t.credit.split(' — ') : ['', t.credit]
  if (who) return 'by ' + who
  const mm = /github(?:usercontent)?\.com\/([^/]+)/.exec(url ?? '')
  return mm ? 'by ' + mm[1] : 'from ' + (url ?? '').replace(/^https?:\/\//, '').split('/')[0]
}
