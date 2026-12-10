'use client'
import { useEffect, useMemo, useState } from 'react'
import type { ClaudeData, Look, Makeover, Prompt, Theme } from '@/lib/data'
import { command, DEFAULT_SETUP, fromQuery, longUrl, OS, type Setup } from '@/lib/setup'
import { windowHtml } from '@/lib/preview'
import Html from './Html'
import { track } from './CopyCmd'
import { useTheme } from './ThemeProvider'

type Props = {
  makeovers: Makeover[]; themes: Theme[]; looks: Look[]; prompts: Prompt[]; claude: ClaudeData
  initial?: Setup | null; shared?: { code: string; what: string } | null; db: boolean
}

export default function SetupBuilder ({ makeovers, themes, looks, prompts, claude, initial, shared, db }: Props) {
  const { wear, wearing } = useTheme()
  const [s, setS] = useState<Setup>(initial ?? DEFAULT_SETUP)
  const [fromLink, setFromLink] = useState<string | null>(shared ? shared.what : null)
  const [copied, setCopied] = useState('copy command')
  const [shareLabel, setShareLabel] = useState('copy share link')

  // an old long share link (?os=…&m=…) still works
  useEffect(() => {
    if (initial) return
    const q = fromQuery(new URLSearchParams(location.search))
    if (q) { setS(q); setFromLink(q.mode === 'makeover' ? (makeovers.find(m => m.id === q.makeover)?.name ?? q.makeover) : q.theme) }
    else if (/ubuntu|debian/i.test(navigator.userAgent)) setS(x => ({ ...x, os: 'debian' }))
  }, [initial, makeovers])

  const mk = makeovers.find(m => m.id === s.makeover && !m.community) ?? makeovers[0]!
  const t = themes.find(x => x.id === (s.mode === 'makeover' ? mk.theme : s.theme)) ?? themes[0]!
  const l = looks.find(x => x.id === (s.mode === 'makeover' ? mk.look : s.look)) ?? looks[0]!
  const pr = s.mode === 'makeover' ? mk.prompt : s.prompt
  // an unchanged shared setup gets the short command: curl …/s/<code>/install | bash
  const cmd = command(s, shared && initial && JSON.stringify(s) === JSON.stringify(initial) ? shared.code : null)
  const preview = useMemo(() => windowHtml(t, l, pr), [t, l, pr])

  useEffect(() => { if (wearing.id !== t.id) wear(t.id, true) }, [t.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof Setup>(k: K, v: Setup[K]) => setS(x => ({ ...x, [k]: v }))
  // a community makeover is a preset: it opens "mix my own" with its parts filled in
  const pickMakeover = (id: string) => {
    const m = makeovers.find(x => x.id === id)
    if (m?.community) setS(x => ({ ...x, mode: 'custom', theme: m.theme, look: m.look, prompt: m.prompt, tools: m.tools }))
    else set('makeover', id)
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(cmd); setCopied('copied'); track('copy', s.mode === 'makeover' ? 'makeover:' + s.makeover : 'theme:' + s.theme) } catch { setCopied('select it') }
    window.setTimeout(() => setCopied('copy command'), 1400)
  }
  const share = async () => {
    let url = longUrl(s)
    if (db) {
      try { const r = await fetch('/api/share', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(s) }); if (r.ok) url = (await r.json()).url } catch {}
    }
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'my ricekit setup', url })
      else { await navigator.clipboard.writeText(url); setShareLabel('link copied: ' + url.replace('https://', '')) }
    } catch { setShareLabel('copy failed') }
    window.setTimeout(() => setShareLabel('copy share link'), 2600)
  }
  const note = s.os === 'any' ? 'installs to ~/.local, no sudo for ricekit itself' : s.os === 'debian' ? 'asks for your sudo password once, for the package' : 'needs base-devel and git; asks for sudo to install the package'

  return (
    <>
      {fromLink ? <p className="shared">someone shared their setup with you: <b>{fromLink}</b>{s.claude ? ', with Claude Code restyled' : ''}. copy the command and paste it into your terminal.</p> : null}
      <div className="builder">
        <div className="b-opts">
          <fieldset><legend>1 · your system</legend>
            <div className="opts">{OS.map(([v, label]) => <button key={v} type="button" aria-pressed={s.os === v} onClick={() => set('os', v)}>{label}</button>)}</div>
          </fieldset>
          <fieldset><legend>2 · outfit</legend>
            <div className="opts">
              <button type="button" aria-pressed={s.mode === 'makeover'} onClick={() => set('mode', 'makeover')}>a makeover</button>
              <button type="button" aria-pressed={s.mode === 'custom'} onClick={() => set('mode', 'custom')}>mix my own</button>
            </div>
            {s.mode === 'makeover'
              ? <label className="sel">makeover <select value={s.makeover} onChange={e => pickMakeover(e.target.value)}>
                  {makeovers.map(m => <option key={m.id} value={m.id}>{m.community ? `${m.name} (@${m.community.author})` : m.name}</option>)}
                </select></label>
              : <>
                  <label className="sel">theme <select value={s.theme} onChange={e => set('theme', e.target.value)}>
                    {themes.map(x => <option key={x.id} value={x.id}>{x.community ? `${x.name} (@${x.community.author})` : x.name}</option>)}
                  </select></label>
                  <label className="sel">look <select value={s.look} onChange={e => set('look', e.target.value)}>{looks.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
                  <label className="sel">prompt <select value={s.prompt} onChange={e => set('prompt', e.target.value)}>{prompts.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
                  <label className="chk"><input type="checkbox" checked={s.tools} onChange={e => set('tools', e.target.checked)} /> cli tools (eza bat fzf zoxide fastfetch)</label>
                </>}
          </fieldset>
          <fieldset><legend>3 · Claude Code <span className="dim">(skip if you don&apos;t use it)</span></legend>
            <label className="chk"><input type="checkbox" checked={s.claude} onChange={e => set('claude', e.target.checked)} /> restyle Claude Code too</label>
            {s.claude ? <>
              <label className="sel">layout <select value={s.layout} onChange={e => set('layout', e.target.value)}>{claude.layouts.map(x => <option key={x.id} value={x.id}>{x.id}</option>)}</select></label>
              <label className="sel">palette <select value={s.palette} onChange={e => set('palette', e.target.value)}>{Object.entries(claude.palettes).map(([id, p]) => <option key={id} value={id}>{p.name}</option>)}</select></label>
              <label className="sel">status line <select value={s.status} onChange={e => set('status', e.target.value)}>{claude.statuslines.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
              <label className="sel">token meter <select value={s.meter} onChange={e => set('meter', e.target.value as Setup['meter'])}><option value="band">above the prompt</option><option value="toast">after each turn</option><option value="off">off</option></select></label>
              <label className="sel">reply style <select value={s.style} onChange={e => set('style', e.target.value)}><option value="">Claude&apos;s default</option>{claude.outputStyles.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            </> : null}
          </fieldset>
        </div>
        <div className="b-out">
          <div className="b-prev"><Html html={preview} /></div>
          <div className="b-cmd">
            <div className="b-cmd-head"><span className="dim">paste this into a terminal</span><button type="button" className={'cp big-cp' + (copied === 'copied' ? ' done' : '')} onClick={copy}>{copied}</button></div>
            <pre>{cmd}</pre>
          </div>
          <div className="b-share"><button type="button" className="cp-share" onClick={share}>{shareLabel}</button> <span className="dim small">{note}</span></div>
        </div>
      </div>
    </>
  )
}
