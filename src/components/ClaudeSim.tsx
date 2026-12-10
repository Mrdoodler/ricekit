'use client'
import { useEffect, useRef, useState } from 'react'
import type { ClaudeData } from '@/lib/data'
import { type CCState, ccHtml, pal, type Sim, STEPS, USAGE } from '@/lib/claude-sim'
import CopyCmd from './CopyCmd'
import { useTheme } from './ThemeProvider'

const START: CCState = { layout: 'hud', palette: 'terminal', spinner: 'hacker', meter: 'band', status: 'hud', style: 'reviewer' }

export default function ClaudeSim ({ claude }: { claude: ClaudeData }) {
  const { wearing } = useTheme()
  const [cc, setCC] = useState<CCState>(START)
  const [sim, setSim] = useState<Sim>({ step: 0, tokIn: 0, tokOut: 0, cache: 0, secs: 0 })
  const winRef = useRef<HTMLDivElement>(null)

  useEffect(() => { try { const s = JSON.parse(localStorage.getItem('ricekit.cc') ?? '{}'); setCC(x => ({ ...x, ...s })) } catch {} }, [])
  const set = (k: keyof CCState, v: string) => setCC(x => { const n = { ...x, [k]: v }; try { localStorage.setItem('ricekit.cc', JSON.stringify(n)) } catch {}; return n })

  // play a turn on a loop while the window is on screen; still frame for reduced motion
  useEffect(() => {
    const el = winRef.current; if (!el) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const tot = USAGE.reduce((a, [i, o, c]) => [a[0]! + i!, a[1]! + o!, a[2]! + c!], [0, 0, 0])
      setSim({ step: 5, tokIn: tot[0]!, tokOut: tot[1]!, cache: tot[2]!, secs: 41 }); return
    }
    let timer = 0, raf = 0, on = false, t0 = performance.now()
    let cur: Sim = { step: 0, tokIn: 0, tokOut: 0, cache: 0, secs: 0 }
    const tick = () => {
      const step = (cur.step + 1) % STEPS
      if (step === 0) { cur = { step: 0, tokIn: 0, tokOut: 0, cache: 0, secs: 0 }; t0 = performance.now() }
      cur = { ...cur, step }
      const u = USAGE[step]
      if (u) {
        const from = { ...cur }, start = performance.now()
        const anim = (now: number) => {
          const k = Math.min(1, (now - start) / 500)
          cur = { ...cur, tokIn: Math.round(from.tokIn + u[0]! * k), tokOut: Math.round(from.tokOut + u[1]! * k), cache: Math.round(from.cache + u[2]! * k), secs: Math.round((now - t0) / 1000) }
          setSim(cur); if (k < 1) raf = requestAnimationFrame(anim)
        }
        raf = requestAnimationFrame(anim)
      } else setSim(cur)
      timer = window.setTimeout(tick, step === 5 ? 3800 : step === 6 ? 1400 : 1300)
    }
    const io = new IntersectionObserver(([en]) => {
      if (en?.isIntersecting && !on) { on = true; tick() }
      else if (!en?.isIntersecting && on) { on = false; window.clearTimeout(timer); cancelAnimationFrame(raf) }
    })
    io.observe(el)
    return () => { io.disconnect(); window.clearTimeout(timer); cancelAnimationFrame(raf) }
  }, [])

  const P = pal(cc, claude.palettes, wearing)
  const p = cc.palette === 'terminal' ? '' : ' --palette ' + cc.palette
  const cmds = [`ricekit claude layout ${cc.layout}${p}`, `ricekit claude spinner ${cc.spinner}`, `ricekit claude meter ${cc.meter}`, `ricekit claude statusline ${cc.status}${p}`, `ricekit claude style ${cc.style}`]
  const groups: [keyof CCState, string, [string, string, string][]][] = [
    ['layout', 'layout', claude.layouts.map(l => [l.id, l.id, l.description])],
    ['palette', 'palette', Object.entries(claude.palettes).map(([id, x]) => [id, id, x.name])],
    ['spinner', 'spinner words', claude.spinners.map(s => [s, s, ''])],
    ['meter', 'usage meter', [['band', 'band', 'above the prompt, live'], ['toast', 'toast', 'a note after each turn'], ['off', 'off', '']]],
    ['status', 'status line', claude.statuslines.map(s => [s.id, s.id, s.description])],
    ['style', 'reply style', claude.outputStyles.map(s => [s.id, s.name.toLowerCase(), s.description])],
  ]
  const hud = cc.layout === 'hud'
  return (
    <div className="claude">
      <div className="cc-controls">
        {groups.map(([k, label, opts]) => (
          <fieldset key={k}><legend>{label}</legend><div className="opts">
            {opts.map(([v, l, d]) => (
              <button key={v} type="button" title={d} aria-pressed={cc[k] === v} onClick={() => set(k, v)}>
                {k === 'palette' ? <span className="sw2" style={{ background: v === 'terminal' ? 'var(--acc)' : claude.palettes[v]!.accent }} /> : null}{l}
              </button>
            ))}
          </div></fieldset>
        ))}
      </div>
      <div className="cc-stage">
        <div ref={winRef} className="win cc-win" aria-label="Claude Code preview"
          style={{ background: P.bg, color: P.fg, fontFamily: hud ? 'VT323, var(--mono)' : 'var(--mono)', fontSize: hud ? 16 : 13 }}
          dangerouslySetInnerHTML={{ __html: ccHtml(cc, sim, P) }} />
        <div className="cmds">
          {cmds.map(c => <CopyCmd key={c} text={c} />)}
          <CopyCmd text={cmds.join(' && ')} ps="all" />
        </div>
      </div>
    </div>
  )
}
