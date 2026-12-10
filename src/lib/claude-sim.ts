// The Claude Code preview: draws one moment of a turn as HTML. Ported from the first site; pure, no DOM.
import type { Palette, Theme } from './data'
import { A, esc, mix, muted } from './color'
import { bgs, PL, sp } from './preview'

export type CCState = { layout: string; palette: string; spinner: string; meter: string; status: string; style: string }
export type Sim = { step: number; tokIn: number; tokOut: number; cache: number; secs: number }
// tokens per step: what a real turn looks like, roughly
export const USAGE = [[0, 0, 0], [3, 180, 31200], [2, 95, 33900], [4, 420, 35100], [3, 60, 36000], [2, 640, 36900]]

const SPIN: Record<string, [string[], string[]]> = {
  hacker: [['Decrypting', 'Tracing packets', 'Bypassing firewall'], ['Breached', 'Decrypted']],
  calm: [['Steeping', 'Considering', 'Settling'], ['Settled', 'Steeped']],
  pirate: [['Hoisting sails', 'Reading the map', 'Plundering'], ['Plundered', 'Anchored']],
  kitchen: [['Simmering', 'Whisking', 'Reducing'], ['Plated', 'Served']],
  space: [['Plotting a burn', 'Docking', 'Pinging Houston'], ['Docked', 'Splashdown']],
  wizard: [['Consulting the grimoire', 'Scrying', 'Brewing'], ['Conjured', 'Enchanted']],
  default: [['Thinking', 'Pondering', 'Noodling'], ['Cooked', 'Brewed']],
}
const ANSWERS: Record<string, { card?: string; body: string[]; phases: string[] }> = {
  reviewer: { card: 'Fixed: login returns 401', body: ['A wrong password now returns 401, and all 12 login tests pass.', '', 'The bcrypt compare threw on a bad hash and nothing caught it, so the handler answered 500.', '', 'Changed: src/auth/login.ts:18-20. Not checked: the signup flow.'], phases: ['Reading the handler and its test.', 'Found it: an uncaught bcrypt error. Fixing, then re-running tests.'] },
  focus: { card: 'Fixed: login returns 401', body: ['A wrong password returns 401 now; 12/12 tests pass.', '', 'src/auth/login.ts:18-20 catches the bcrypt error.'], phases: [] },
  pair: { body: ['The test was right and the code was wrong: when the password didn\'t match, bcrypt threw and nothing caught it, so we sent a 500.', '', 'I caught that case in src/auth/login.ts, so it returns 401 now. All 12 login tests pass.'], phases: ['Looking at the login handler and what the test expects.', 'Got it, patching the compare call.'] },
  speed: { body: ['Fixed. An uncaught bcrypt error made it 500; it returns 401 now (src/auth/login.ts:18). 12/12 pass.'], phases: [] },
  teacher: { card: 'Fixed: login returns 401', body: ['A wrong password returns 401 now, and the 12 tests pass.', '', 'How it works: bcrypt.compare rejects when the stored hash is malformed. An await without try/catch turns that rejection into an exception, and Express answers unhandled ones with 500.', '', 'Worth remembering: any await on a library call can throw for reasons that have nothing to do with your input.'], phases: ['Reading the handler first, because the status code comes from there.', 'The compare call can throw. Wrapping it and re-running tests.'] },
  'terse-log': { card: 'login 401 fix', body: ['- catch bcrypt compare error (src/auth/login.ts:18)', '- return 401 on mismatch (src/auth/login.ts:20)', '- ran npm test -- login: 12 passed', 'untested: signup flow'], phases: [] },
}
export function pal (CC: CCState, palettes: Record<string, Palette>, t: Theme): Palette {
  if (CC.palette !== 'terminal' && palettes[CC.palette]) return palettes[CC.palette]!
  return { name: 'terminal', bg: t.colors.bg, fg: t.colors.fg, accent: A(t, 5), muted: muted(t), surface: mix(t.colors.bg, t.colors.fg, .14), red: A(t, 1), green: A(t, 2), yellow: A(t, 3), blue: A(t, 4), magenta: A(t, 5), cyan: A(t, 6) }
}
export const STEPS = 7 // 0 typed · 1 read · 2 read · 3 edit · 4 bash · 5 answer · 6 idle
export const kfmt = (n: number) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n)
const mbar = (p: number, w = 8) => { const f = Math.round(p / 100 * w); return '▰'.repeat(f) + '▱'.repeat(w - f) }

export function ccHtml (CC: CCState, sim: Sim, P: Palette): string {
  const L = CC.layout, st = sim.step, ans = ANSWERS[CC.style] ?? ANSWERS.reviewer!
  const T = (c: string, s: string, b?: boolean | number) => sp(c, s, b), BG = (b: string, f: string, s: string, bo?: boolean | number) => bgs(b, f, s, bo)
  const out: string[] = []
  const ln = (h: string) => out.push(`<div class="ln">${h}</div>`)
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
  const tools: [string, string, string, string][] = [['Read', 'src/auth/login.ts', 'Read 42 lines', P.cyan], ['Read', 'src/auth/login.test.ts', 'Read 30 lines', P.cyan], ['Edit', 'src/auth/login.ts', '+3 −1', P.yellow], ['Bash', 'npm test -- login', '12 passed', P.green]]
  const phase = (i: number) => { if (ans.phases[i]) ln(T(P.accent, '» ') + T(P.muted, ans.phases[i])) }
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
  const [sw, dw] = SPIN[CC.spinner] ?? SPIN.default!
  const loud = L === 'hud'
  const secs = sim.secs
  if (st >= 1 && st < 5) { const w = sw[(st - 1) % sw.length]!; ln(T(P.accent, '✻ ') + T(P.accent, (loud ? '▓▒░ ' + w.toUpperCase() : w) + '…') + T(P.muted, ` (${secs}s · esc to interrupt)`)) }
  if (st >= 5) { const w = dw[0]!; ln(T(P.muted, '✻ ' + (loud ? '◆ ' + w.toUpperCase() : w) + ' for 41s')) }
  ln('')
  // band + meter
  if (st >= 1) {
    const n = Math.min(st, 4), counts: Record<string, number> = {}
    tools.slice(0, n).forEach(([nm]) => { counts[nm] = (counts[nm] || 0) + 1 })
    const top = Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(' ')
    const segs: [string, string, string][] = [[` ${st >= 5 ? 'last ' : ''}00:${String(Math.min(st * 7, 41)).padStart(2, '0')} `, P.accent, P.bg], [` ${n} tool${n === 1 ? '' : 's'} · ${top} `, P.green, P.bg]]
    const last = tools[n - 1]
    if (last) segs.push([` ▸ ${last[0]} ${last[1].split('/').pop()} `, P.surface, P.fg])
    ln(segs.map(([s, b, f], i) => BG(b, f, s, 1) + `<span style="color:${b};${segs[i + 1] ? 'background:' + segs[i + 1]![1] : ''}">${PL}</span>`).join('') + `<span style="float:right;color:${P.cyan};font-weight:700">14:02</span>`)
  }
  if (CC.meter === 'band') {
    const ctx = 18 + st * 4, five = 22 + Math.floor(st / 2), usd = (0.04 * st + 0.02).toFixed(2)
    const heat = (p: number) => p >= 85 ? P.red : p >= 60 ? P.yellow : P.green
    const parts: [string, string][] = [[`tok ${kfmt(sim.tokIn + sim.cache)}↓ ${kfmt(sim.tokOut)}↑`, P.fg], [`session ${kfmt(84200 + sim.tokIn + sim.cache + sim.tokOut)}`, P.muted], [`ctx ${mbar(ctx)} ${ctx}%`, heat(ctx)], [`five hour ${mbar(five, 6)} ${five}%`, heat(five)], [`~$${usd}`, P.muted]]
    ln(parts.map(([s, c], i) => T(i ? P.muted : P.accent, i ? '  │ ' : '◈ ') + T(c, s)).join(''))
  }
  // composer
  out.push(`<div class="prompt" style="border-color:${P.muted}">${T(P.muted, '> ')}<span class="cur" style="background:${P.fg};display:inline-block;width:.6em;height:1.1em;vertical-align:text-bottom"></span></div>`)
  // status line
  out.push(`<div class="ln">${statusLine(CC, sim, P)}</div>`)
  if (CC.meter === 'toast' && st >= 5) out.push(`<div class="ln" style="text-align:right">${BG(P.surface, P.fg, ` turn: ${kfmt(sim.tokIn + sim.cache)} in · ${kfmt(sim.tokOut)} out `)}</div>`)
  return out.join('')
}

function statusLine (CC: CCState, sim: Sim, P: Palette): string {
  const ctx = 18 + sim.step * 4, tin = 48213 + sim.tokIn, tout = 9120 + sim.tokOut
  const BG = (b: string, f: string, s: string) => bgs(b, f, s, 1), T = sp
  const segs = (list: [string, string, string][]) => list.map(([s, b, f], i) => BG(b, f, s) + `<span style="color:${b};${list[i + 1] ? 'background:' + list[i + 1]![1] : ''}">${PL}</span>`).join('')
  const heat = (p: number) => p >= 85 ? P.red : p >= 60 ? P.yellow : P.green
  switch (CC.status) {
    case 'powerline': return segs([['  api ', P.accent, P.bg], ['  main ', P.green, P.bg], [' Opus 5.5 ', P.surface, P.fg], [` ctx ${ctx}% `, heat(ctx), P.bg], [` ${kfmt(tin)}↓ ${kfmt(tout)}↑ `, P.surface, P.fg]])
    case 'hud': return segs([['  api ', P.accent, P.bg], ['  main ', P.green, P.bg], [' Opus 5.5 ', P.surface, P.fg]]) + '  ' + T(P.accent, '◈') + ' ' + T(P.fg, `${kfmt(tin)}↓ ${kfmt(tout)}↑`) + '  ' + T(heat(ctx), 'ctx ' + mbar(ctx, 6)) + '  ' + T(P.green, '5h 22%')
    case 'meter': return T(P.accent, '◈ ', 1) + T(P.fg, `${kfmt(tin)}↓ ${kfmt(tout)}↑`) + T(P.muted, ' │ ctx ') + T(heat(ctx), mbar(ctx) + ` ${ctx}%`) + T(P.muted, ' │ 5h ') + T(P.green, mbar(22, 6) + ' 22%') + T(P.muted, ' │ 7d ') + T(P.yellow, mbar(64, 6) + ' 64%') + T(P.muted, ' │ ~$0.43 │ Opus 5.5')
    case 'minimal': return T(P.accent, 'api') + T(P.muted, ' · ') + T(P.green, 'main') + T(P.muted, ' · Opus 5.5')
    case 'brackets': return T(P.accent, '[api] ') + T(P.green, '[main] ') + T(P.muted, '[Opus 5.5] ') + T(heat(ctx), `[ctx ${ctx}%] `) + T(P.muted, `[${kfmt(tin)} in ${kfmt(tout)} out]`)
  }
  return ''
}

