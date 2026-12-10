import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Meter, Telemetry } from '../types'
import { PALETTES } from './palettes'

type Pal = (typeof PALETTES)[keyof typeof PALETTES]

const WORDS: Record<string, [string[], string[]]> = {
  hacker: [['Decrypting', 'Compiling payload', 'Tracing packets', 'Bypassing firewall', 'Spoofing handshake',
    'Rerouting proxies', 'Cracking the hash', 'Injecting shellcode', 'Escalating privileges', 'Scanning ports'],
  ['Decrypted', 'Compiled', 'Exfiltrated', 'Breached', 'Rooted', 'Patched', 'Deployed', 'Cracked']],
  calm: [['Breathing', 'Considering', 'Steeping', 'Settling', 'Noticing', 'Unfolding', 'Listening'],
    ['Settled', 'Steeped', 'Done', 'Unfolded', 'Rested']],
  pirate: [['Hoisting sails', 'Swabbing the deck', 'Reading the map', 'Plundering', 'Counting doubloons', 'Charting a course'],
    ['Anchored', 'Plundered', 'Landed', 'Buried']],
  kitchen: [['Simmering', 'Whisking', 'Proofing the dough', 'Reducing', 'Deglazing', 'Tasting', 'Plating'],
    ['Served', 'Plated', 'Baked', 'Seasoned']],
  space: [['Plotting a burn', 'Docking', 'Calibrating thrusters', 'Pinging Houston', 'Entering orbit', 'Scanning nebula'],
    ['Landed', 'Docked', 'In orbit', 'Splashdown']],
  wizard: [['Consulting the grimoire', 'Brewing', 'Scrying', 'Enchanting', 'Summoning', 'Transmuting'],
    ['Conjured', 'Enchanted', 'Transmuted', 'Banished']],
}
const ARROW = ''

const tele = atom({ plugin: 'ricekit', key: 'tele' } as const, null)
const meter = atom({ plugin: 'ricekit', key: 'meter' } as const, null)

const pick = (list: string[], seed: string): string => {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0
  return list[Math.abs(h) % list.length] ?? seed
}
const base = (p: unknown): string => (typeof p === 'string' ? p.split('/').pop() || p : '')
const mmss = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
const hhmm = (ms: number): string => {
  const d = new Date(ms)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
const k = (n: number): string => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(n))
const bar = (pct: number, width = 8): string => {
  const f = Math.max(0, Math.min(width, Math.round((pct / 100) * width)))
  return '▰'.repeat(f) + '▱'.repeat(width - f)
}
const emptyMeter = (): Meter => ({ turnIn: 0, turnOut: 0, turnCache: 0, sessIn: 0, sessOut: 0, sessCache: 0, ctxPercent: null, limits: [], usd: null })
const heat = (P: Pal, pct: number): string => (pct >= 85 ? P.red : pct >= 60 ? P.yellow : P.green)

type Seg = [string, string, string]

export const register: Register = (on, options) => {
  const layout = String(options.layout ?? 'hud')
  const P: Pal = PALETTES[String(options.palette ?? 'terminal') as keyof typeof PALETTES] ?? PALETTES.terminal
  const words = WORDS[String(options.spinner ?? 'hacker')]
  const showBand = options.band !== 'off'
  const meterMode = String(options.meter ?? 'band')
  const toolColor: Record<string, string> = {
    Read: P.cyan, Edit: P.yellow, Write: P.yellow, MultiEdit: P.yellow, NotebookEdit: P.yellow,
    Bash: P.green, Grep: P.magenta, Glob: P.magenta, Agent: P.accent, WebFetch: P.blue, WebSearch: P.blue,
  }
  let tick: { cancel: () => void } | null = null

  // ---- bookkeeping ------------------------------------------------------------------------------

  on('prompt.submit', async ($, e, next) => {
    const now = await $.clock.now()
    await update($, tele, () => ({ startedAt: now, now, tools: {}, last: '', working: true }) as Telemetry)
    await update($, meter, v => ({ ...(v ?? emptyMeter()), turnIn: 0, turnOut: 0, turnCache: 0 }))
    tick?.cancel()
    if (showBand) {
      tick = $.clock.every(1000, async () => {
        const at = await $.clock.now()
        await update($, tele, v => (v ? { ...v, now: at } : v))
      })
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('tool.call', async ($, e, next) => {
    const input = e as unknown as Record<string, unknown>
    const what = e.tool === 'Bash' ? String(input.command ?? '').split('\n')[0]?.slice(0, 40) ?? ''
      : base(input.file_path) || base(input.path) || String(input.pattern ?? '')
    const now = await $.clock.now()
    await update($, tele, v => {
      const cur: Telemetry = v ?? { startedAt: now, now, tools: {}, last: '', working: true }
      return { ...cur, now, tools: { ...cur.tools, [e.tool]: (cur.tools[e.tool] ?? 0) + 1 }, last: `${e.tool} ${what}`.trim() }
    })
    return next(e)
  }).catch(($, e, next) => next(e))

  // Every model response in the main conversation adds its tokens, so the meter moves during a turn
  on('turn.step', async function* ($, e, next) {
    const r = yield* next(e)
    try {
    if (e.agentId === undefined && r.usage) {
      const u = r.usage
      const cache = (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0)
      await update($, meter, v => {
        const m = v ?? emptyMeter()
        return {
          ...m,
          turnIn: m.turnIn + u.input_tokens, turnOut: m.turnOut + u.output_tokens, turnCache: m.turnCache + cache,
          sessIn: m.sessIn + u.input_tokens, sessOut: m.sessOut + u.output_tokens, sessCache: m.sessCache + cache,
        }
      })
    }
    } catch { /* the meter never gets in the way of a response */ }
    return r
  })

  // Context, plan limits and cost, pushed by the engine after each turn
  on('session.measure', async ($, e, next) => {
    await update($, meter, v => ({
      ...(v ?? emptyMeter()),
      ctxPercent: e.context.percent ?? null,
      limits: e.rateLimits.map(l => ({ kind: l.kind, percent: Math.round(l.percentUsed) })),
      usd: e.cost ? e.cost.usd : null,
    }))
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    tick?.cancel()
    tick = null
    const now = await $.clock.now()
    await update($, tele, v => (v ? { ...v, now, working: false } : v))
    const r = await next(e)
    if (meterMode === 'toast' && e.agentId === undefined && e.usage) {
      const u = e.usage
      $.ui.toast(`turn: ${k(u.input_tokens + u.cache_read_input_tokens + u.cache_creation_input_tokens)} in · ${k(u.output_tokens)} out`)
    }
    return r
  })

  // ---- band above the prompt: telemetry + meter ---------------------------------------------------

  const segRow = (Text: any, segs: Seg[], key: string) => (
    <Text wrap="truncate-end">
      {segs.map(([text, bg, fg], i) => (
        <Text key={`${key}${i}`}>
          <Text backgroundColor={bg} color={fg} weight="bold">{text}</Text>
          <Text color={bg} backgroundColor={segs[i + 1]?.[1]}>{ARROW}</Text>
        </Text>
      ))}
    </Text>
  )

  if (showBand || meterMode === 'band') {
    on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
      if (e.props.hasSurvey) return next(e)
      const t = showBand ? await read($, tele) : null
      const m = meterMode === 'band' ? await read($, meter) : null
      if (t === null && m === null) return next(e)
      const { Box, Text } = $.ui.resolve(e)
      const rows = []
      if (t) {
        const total = Object.values(t.tools).reduce((a, b) => a + b, 0)
        const top = Object.entries(t.tools).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, c]) => `${n} ${c}`).join(' ')
        const segs: Seg[] = [
          [` ${t.working ? '' : 'last '}${mmss(t.now - t.startedAt)} `, P.accent, P.bg],
          [` ${total} tool${total === 1 ? '' : 's'}${top ? ' · ' + top : ''} `, P.green, P.bg],
        ]
        if (t.last) segs.push([` ▸ ${t.last} `, P.surface, P.fg])
        rows.push(
          <Box key="tele" flexDirection="row" justifyContent="space-between">
            {segRow(Text, segs, 't')}
            <Text color={P.cyan} weight="bold">{` ${hhmm(t.now)}`}</Text>
          </Box>,
        )
      }
      if (m) {
        const parts: Array<[string, string]> = [
          [`tok ${k(m.turnIn + m.turnCache)}↓ ${k(m.turnOut)}↑`, P.fg],
          [`session ${k(m.sessIn + m.sessCache + m.sessOut)}`, P.muted],
        ]
        if (m.ctxPercent !== null) parts.push([`ctx ${bar(m.ctxPercent)} ${m.ctxPercent}%`, heat(P, m.ctxPercent)])
        for (const l of m.limits) parts.push([`${l.kind.replace('_', ' ')} ${bar(l.percent, 6)} ${l.percent}%`, heat(P, l.percent)])
        if (m.usd !== null) parts.push([`~$${m.usd.toFixed(2)}`, P.muted])
        rows.push(
          <Text key="meter" wrap="truncate-end">
            {parts.map(([txt, col], i) => (
              <Text key={`m${i}`}>
                <Text color={i === 0 ? P.accent : P.muted}>{i === 0 ? '◈ ' : '  │ '}</Text>
                <Text color={col}>{txt}</Text>
              </Text>
            ))}
          </Text>,
        )
      }
      return <Box flexDirection="column">{rows}</Box>
    })
  }

  // ---- spinner words ------------------------------------------------------------------------------

  if (words) {
    const [spin, done] = words
    const loud = layout === 'hud'
    on('ui.render', { component: 'Spinner' }, ($, e, next) => {
      const w = pick(spin, e.props.word)
      return next({ ...e, props: { ...e.props, word: loud ? `▓▒░ ${w.toUpperCase()}` : w } })
    })
    on('ui.render', { component: 'TurnDuration' }, ($, e, next) => {
      const w = pick(done, e.props.word)
      return next({ ...e, props: { ...e.props, word: loud ? `◆ ${w.toUpperCase()}` : w } })
    })
  }

  // ---- answer cards (any layout): a reply that starts with "◆ Title" is framed --------------------

  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    const text = e.props.text
    if (!e.props.isSummary && text.startsWith('◆ ')) {
      const nl = text.indexOf('\n')
      const title = (nl === -1 ? text : text.slice(0, nl)).slice(2).trim()
      const rest = nl === -1 ? '' : text.slice(nl + 1).replace(/^\s*\n/, '')
      const body = rest ? await next({ ...e, props: { ...e.props, text: rest } }) : null
      return (
        <Box borderStyle={layout === 'hud' ? 'single' : 'round'} borderColor={P.accent} paddingX={1} flexDirection="column" marginTop={1}>
          <Text color={P.accent} weight="bold">{`◆ ${title}`}</Text>
          {body}
        </Box>
      )
    }
    if (!e.props.isSummary && text.startsWith('» ') && !text.includes('\n')) {
      return (
        <Text>
          <Text color={P.accent}>{'» '}</Text>
          <Text color={P.muted}>{text.slice(2)}</Text>
        </Text>
      )
    }
    if (layout === 'plain' || layout === 'zen') return next(e)
    const body = await next(e)
    const mark = layout === 'hud' ? (e.props.isFirstOfReply ? '◆ ' : '  ')
      : layout === 'chat' ? (e.props.isFirstOfReply ? '┃ ' : '  ')
      : ''
    if (layout === 'cards') {
      return (
        <Box flexDirection="column" marginTop={e.props.isFirstOfReply ? 1 : 0}>
          {e.props.isFirstOfReply ? <Text color={P.accent} weight="bold">{'claude'}</Text> : null}
          {body}
        </Box>
      )
    }
    return (
      <Box flexDirection="row">
        <Text color={P.accent} weight="bold">{mark}</Text>
        <Box flexDirection="column" flexGrow={1}>{body}</Box>
      </Box>
    )
  })

  if (layout === 'plain') return

  // ---- your messages -------------------------------------------------------------------------------

  on('ui.render', { component: 'UserMessage' }, ($, e, next) => {
    if (e.props.origin.kind !== 'composer') return next(e)
    const { Box, Text } = $.ui.resolve(e)
    if (layout === 'zen') {
      return (
        <Box marginTop={1}>
          <Text><Text color={P.accent}>{'› '}</Text><Text color={P.muted}>{e.props.text}</Text></Text>
        </Box>
      )
    }
    if (layout === 'cards') {
      return (
        <Box borderStyle="round" borderColor={P.muted} paddingX={1} flexDirection="column" marginTop={1}>
          <Text color={P.muted}>{'you'}</Text>
          <Text color={P.fg}>{e.props.text}</Text>
        </Box>
      )
    }
    const tag = layout === 'hud'
      ? <Text backgroundColor={P.accent} color={P.bg} weight="bold">{' YOU '}</Text>
      : null
    return (
      <Box flexDirection="row" justifyContent="flex-end" marginTop={1} paddingLeft={8}>
        <Box borderStyle="round" borderColor={P.accent} paddingX={1} flexShrink={1} flexDirection="column">
          <Text color={P.fg} weight="bold">{e.props.text}</Text>
        </Box>
        {tag}
      </Box>
    )
  })

  // ---- tool rows ---------------------------------------------------------------------------------

  if (layout !== 'zen') {
    on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
      const { Box, Text } = $.ui.resolve(e)
      const row = await next(e)
      const name = e.props.tool.replace(/^mcp__.*__/, '')
      const col = e.props.isErrored ? P.red : toolColor[e.props.tool] ?? P.muted
      const lead = layout === 'hud'
        ? <Text backgroundColor={col} color={P.bg} weight="bold">{` ${name.slice(0, 5).toUpperCase().padEnd(5)} `}</Text>
        : layout === 'cards'
          ? <Text color={col}>{`[${name.toLowerCase().slice(0, 6)}]`}</Text>
          : <Text color={col}>{'↳'}</Text>
      return (
        <Box flexDirection="row">
          {layout === 'chat' ? <Text color={P.accent} weight="bold">{'┃ '}</Text> : null}
          {lead}
          <Text>{' '}</Text>
          <Box flexDirection="column" flexGrow={1}>{row}</Box>
        </Box>
      )
    })
  }

  // ---- code blocks -------------------------------------------------------------------------------

  on('ui.render', { component: 'CodeBlock' }, async ($, e, next) => {
    if (!e.props.isClosed || layout === 'zen') return next(e)
    const { Box, Text } = $.ui.resolve(e)
    const block = await next(e)
    return (
      <Box borderStyle={layout === 'hud' ? 'single' : 'round'} borderColor={P.muted} paddingX={1} flexDirection="column">
        {layout === 'hud' || layout === 'cards' ? <Text color={P.muted}>{`─ ${e.props.language || 'code'}`}</Text> : null}
        {block}
      </Box>
    )
  })

  // ---- welcome header ----------------------------------------------------------------------------

  on('ui.render', { component: 'Welcome' }, ($, e, next) => {
    const { Box, Text } = $.ui.resolve(e)
    const { version, model, cwd } = e.props
    if (layout === 'hud') {
      const segs: Seg[] = [[' ◆ CLAUDE//HUD ', P.accent, P.bg], [` ${model} `, P.surface, P.fg], [` ${cwd} `, P.green, P.bg]]
      return (
        <Box flexDirection="column" marginBottom={1}>
          {segRow(Text, segs, 'w')}
          <Text color={P.muted}>{`  link established · v${version}`}</Text>
        </Box>
      )
    }
    if (layout === 'zen') return <Text color={P.muted}>{`claude · ${model}`}</Text>
    return (
      <Box marginBottom={1}>
        <Text>
          <Text color={P.accent} weight="bold">{'✻ Claude Code'}</Text>
          <Text color={P.muted}>{`  v${version} · ${model} · ${cwd}`}</Text>
        </Text>
      </Box>
    )
  })
}
