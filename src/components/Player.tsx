'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

// A music player that lives in the status strip: plain audio, no window, no video, no ads.
// Songs are Apple's official 30-second previews, looked up in the iTunes catalogue when someone first presses play,
// each with a link to the full song on Apple Music. Add a song: its Apple Music track id (the ?i= in its link).
export const TRACKS = [
  { apple: 1690685844, title: 'Self Love', artist: 'Metro Boomin, Coi Leray' },
  { apple: 1690685353, title: 'Am I Dreaming', artist: 'Metro Boomin, A$AP Rocky, Roisee' },
  { apple: 1690685617, title: 'Calling', artist: 'Metro Boomin, Swae Lee, NAV, A Boogie wit da Hoodie' },
  { apple: 1690685343, title: 'Annihilate', artist: 'Metro Boomin, Swae Lee, Lil Wayne, Offset' },
  { apple: 1690685611, title: 'Hummingbird', artist: 'Metro Boomin, James Blake' },
]
const SLOT = 30 // seconds each song gets on the shared radio

type Found = { audio: string; link: string }
let lookup: Promise<Map<number, Found>> | null = null
const findPreviews = () => lookup ??= fetch(`https://itunes.apple.com/lookup?country=us&id=${TRACKS.map(t => t.apple).join(',')}`)
  .then(r => r.json())
  .then((j: { results: { trackId: number; previewUrl?: string; trackViewUrl: string }[] }) =>
    new Map(j.results.filter(r => r.previewUrl).map(r => [r.trackId, { audio: r.previewUrl!, link: r.trackViewUrl }])))
  .catch(e => { lookup = null; throw e })

// "together": everyone hears the same song at the same second, worked out from the server's clock. No server state.
let skew: Promise<number> | null = null
const serverSkew = () => skew ??= fetch('/api/me', { cache: 'no-store' })
  .then(r => { const d = Date.parse(r.headers.get('date') ?? ''); return Number.isNaN(d) ? 0 : d + 500 - Date.now() })
  .catch(() => 0)
const radioNow = (sk: number) => { const s = ((Date.now() + sk) / 1000) % (TRACKS.length * SLOT); return { i: Math.floor(s / SLOT), at: s % SLOT } }
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** A small equalizer drawn from the actual sound. */
function Eq ({ analyser, playing }: { analyser: AnalyserNode | null; playing: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current; if (!c) return
    const g = c.getContext('2d')!, N = 9, bins = new Uint8Array(analyser?.frequencyBinCount ?? 0), h = new Array(N).fill(0)
    const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#888'
    let raf = 0
    const draw = () => {
      const dpr = devicePixelRatio, w = c.width = c.clientWidth * dpr, hh = c.height = c.clientHeight * dpr
      if (analyser && playing) analyser.getByteFrequencyData(bins)
      const cols = [css('--c6'), css('--acc'), css('--c1')]
      for (let k = 0; k < N; k++) {
        // log-spaced bands, bass on the left
        const lo = Math.floor(2 ** (k * 0.6)), hi = Math.max(lo + 1, Math.floor(2 ** ((k + 1) * 0.6)))
        let v = 0; for (let b = lo; b < hi && b < bins.length; b++) v = Math.max(v, bins[b]!)
        const target = playing && analyser ? v / 255 : 0.12
        h[k] += (target - h[k]) * 0.35
        const bw = w / N, bh = Math.max(dpr * 1.5, h[k] * hh)
        g.fillStyle = cols[Math.min(2, Math.floor(k / 3))]!
        for (let y = hh - bh; y < hh; y += 3 * dpr) g.fillRect(k * bw, y, bw - dpr, 2 * dpr)
      }
      if (playing || h.some(x => Math.abs(x - 0.12) > 0.01)) raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [analyser, playing])
  return <canvas ref={ref} className="np-viz" aria-hidden="true" />
}

export default function Player () {
  const [i, setI] = useState(0)
  const [state, setState] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'error'>('idle')
  const [t, setT] = useState({ at: 0, len: SLOT })
  const [together, setTogether] = useState(false)
  const [links, setLinks] = useState<Map<number, Found> | null>(null)
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  const ctx = useRef<AudioContext | null>(null)
  const idx = useRef(0)
  const mode = useRef(together); mode.current = together
  const track = TRACKS[i]!

  // the sound goes through Web Audio once, so the equalizer can read it (Apple's previews allow this)
  const wire = (a: HTMLAudioElement) => {
    if (ctx.current) { void ctx.current.resume(); return }
    try {
      const c = new AudioContext(), src = c.createMediaElementSource(a), an = c.createAnalyser()
      an.fftSize = 64; an.smoothingTimeConstant = 0.7
      src.connect(an); an.connect(c.destination)
      ctx.current = c; setAnalyser(an)
    } catch { /* the equalizer just stays flat */ }
  }

  const play = useCallback(async (k: number, at = 0) => {
    const a = audio.current!; setState('loading'); idx.current = k; setI(k)
    try {
      const found = await findPreviews(); setLinks(found)
      const f = found.get(TRACKS[k]!.apple); if (!f) throw new Error('no preview')
      if (a.src !== f.audio) a.src = f.audio
      wire(a)
      a.currentTime = at
      await a.play()
    } catch { setState('error') }
  }, [])
  const tuneIn = useCallback(async () => { const now = radioNow(await serverSkew()); await play(now.i, now.at) }, [play])

  // one audio element for the whole visit, so music keeps going from page to page
  useEffect(() => {
    const a = new Audio(); a.crossOrigin = 'anonymous'; a.preload = 'auto'
    const on = (e: string, f: () => void) => a.addEventListener(e, f)
    on('playing', () => setState('playing'))
    on('pause', () => setState(s => (s === 'loading' ? s : 'paused')))
    on('waiting', () => setState('loading'))
    on('timeupdate', () => setT({ at: a.currentTime, len: a.duration || SLOT }))
    on('ended', () => { void (mode.current ? tuneIn() : play((idx.current + 1) % TRACKS.length)) })
    audio.current = a
    return () => { a.pause(); void ctx.current?.close() }
  }, [play, tuneIn])

  const toggle = () => {
    const a = audio.current!
    if (state === 'playing') { a.pause(); return }
    if (together) void tuneIn()
    else if (a.src && state === 'paused') { wire(a); void a.play() }
    else void play(i)
  }
  const skip = (d: 1 | -1) => void play((i + d + TRACKS.length) % TRACKS.length)
  const flipTogether = () => { const on = !together; setTogether(on); if (on) void tuneIn() }

  const playing = state === 'playing'
  const W = 8, fill = Math.min(W, Math.round((t.at / (t.len || SLOT)) * W))
  const found = links?.get(track.apple)

  return (
    <span className="np" role="group" aria-label="music">
      <Eq analyser={analyser} playing={playing} />
      <button type="button" className="np-b" onClick={() => skip(-1)} disabled={together} aria-label="previous song" title="previous">⏮</button>
      <button type="button" className="np-b np-play" onClick={toggle} aria-label={playing ? 'pause' : 'play'} title={playing ? 'pause' : 'play'}>{state === 'loading' ? '…' : playing ? '❚❚' : '▶'}</button>
      <button type="button" className="np-b" onClick={() => skip(1)} disabled={together} aria-label="next song" title="next">⏭</button>
      <span className="np-t" title={`${track.title} — ${track.artist}`}>
        <b className={playing ? 'live' : ''} data-text={track.title.toLowerCase()}>{track.title.toLowerCase()}</b>
        <span className="np-a"> · {track.artist.split(',')[0]!.toLowerCase()}</span>
      </span>
      {state === 'error'
        ? <span className="np-err">no preview right now</span>
        : <span className="np-time" aria-hidden="true">{'▰'.repeat(fill)}{'▱'.repeat(W - fill)} {mmss(t.at)}</span>}
      <button type="button" className={'np-b np-mode' + (together ? ' on' : '')} onClick={flipTogether} aria-pressed={together}
        title={together ? 'together: everyone here hears the same song at the same second' : 'solo: you pick the songs'}>{together ? '◉ together' : '○ solo'}</button>
      {found ? <a className="np-full" href={found.link} target="_blank" rel="noreferrer" title="the full song on Apple Music">full song ↗</a> : null}
    </span>
  )
}
