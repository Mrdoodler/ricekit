'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

// A tiny music deck. Songs stream from their official YouTube uploads through YouTube's embed player
// (nothing is hosted here). YouTube's script loads only after the first click on play.
// Add a song: one more line here, with the video id from its official upload.
export const TRACKS = [
  { id: '-WOonkg_ZCo', title: 'Self Love', artist: 'Metro Boomin, Coi Leray', from: 'Spider-Man: Across the Spider-Verse', lrc: { track: 'Self Love', artist: 'Metro Boomin', duration: 189 } },
]

// Synced lyrics come from LRCLIB (lrclib.net), an open lyrics database, fetched in the browser when asked for.
type Line = { at: number; text: string }
const lyricsCache = new Map<string, Promise<Line[] | null>>()
function fetchLyrics (q: { track: string; artist: string; duration: number }): Promise<Line[] | null> {
  const key = JSON.stringify(q)
  if (!lyricsCache.has(key)) {
    const u = new URL('https://lrclib.net/api/get')
    u.searchParams.set('track_name', q.track); u.searchParams.set('artist_name', q.artist); u.searchParams.set('duration', String(q.duration))
    lyricsCache.set(key, fetch(u).then(r => (r.ok ? r.json() : null)).then((j: { syncedLyrics?: string } | null) => {
      if (!j?.syncedLyrics) return null
      return j.syncedLyrics.split('\n').flatMap(l => {
        const m = /^\[(\d+):(\d+(?:\.\d+)?)\]\s?(.*)$/.exec(l)
        return m ? [{ at: +m[1]! * 60 + +m[2]!, text: m[3]!.trim() }] : []
      })
    }).catch(() => null))
  }
  return lyricsCache.get(key)!
}

/** Bars that move with the music. YouTube doesn't let a page hear its audio, so this one dances on its own while playing. */
function Visualizer ({ playing }: { playing: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const live = useRef(playing); live.current = playing
  useEffect(() => {
    const c = ref.current; if (!c) return
    const g = c.getContext('2d')!, N = 28, h = new Array(N).fill(0.04), still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, t0 = performance.now()
    const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#888'
    const draw = (now: number) => {
      const w = c.width = c.clientWidth * devicePixelRatio, hh = c.height = c.clientHeight * devicePixelRatio
      const t = (now - t0) / 1000, beat = Math.max(0, Math.cos(t * Math.PI * 2 * (96 / 60))) ** 6
      const cols = [css('--c6'), css('--acc'), css('--c1')]
      for (let i = 0; i < N; i++) {
        const target = live.current && !still
          ? 0.12 + 0.5 * beat * Math.exp(-i / 7) + 0.35 * Math.abs(Math.sin(t * (1.3 + i * 0.17) + i)) * (0.6 + 0.4 * Math.sin(t * 0.7 + i * 0.5))
          : live.current ? 0.35 + 0.2 * Math.sin(i) : 0.04
        h[i] += (Math.min(1, target) - h[i]) * 0.18
        const bw = w / N, bh = Math.max(2, h[i] * hh)
        g.fillStyle = cols[Math.min(2, Math.floor((i / N) * 3))]!
        for (let y = hh - bh; y < hh; y += 4 * devicePixelRatio) g.fillRect(i * bw + 1, y, bw - 2 * devicePixelRatio, 2.5 * devicePixelRatio)
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="deck-viz" aria-hidden="true" />
}

type YTPlayer = { playVideo (): void; pauseVideo (): void; stopVideo (): void; loadVideoById (id: string): void; getCurrentTime (): number; getDuration (): number; seekTo (s: number, a: boolean): void; destroy (): void }
declare global { interface Window { YT?: { Player: new (el: HTMLElement, o: object) => YTPlayer; PlayerState: Record<string, number> }; onYouTubeIframeAPIReady?: () => void } }

let apiReady: Promise<void> | null = null
const loadApi = () => apiReady ??= new Promise<void>(resolve => {
  if (window.YT?.Player) return resolve()
  window.onYouTubeIframeAPIReady = () => resolve()
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s)
})
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export default function Player () {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'error'>('idle')
  const [i, setI] = useState(0)
  const [t, setT] = useState({ at: 0, len: 0 })
  const [lyricsOn, setLyricsOn] = useState(false)
  const [lines, setLines] = useState<Line[] | null | 'loading'>(null)
  const host = useRef<HTMLDivElement>(null)
  const yt = useRef<YTPlayer | null>(null)
  const track = TRACKS[i]!

  const start = useCallback(async () => {
    setOpen(true); setState('loading')
    await loadApi()
    if (yt.current) { yt.current.playVideo(); return }
    const el = document.createElement('div'); host.current!.replaceChildren(el)
    yt.current = new window.YT!.Player(el, {
      host: 'https://www.youtube-nocookie.com', videoId: track.id, width: '100%', height: '100%',
      playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 },
      events: {
        onStateChange: (e: { data: number }) => {
          const S = window.YT!.PlayerState
          if (e.data === S.PLAYING) setState('playing')
          else if (e.data === S.PAUSED) setState('paused')
          else if (e.data === S.ENDED) setI(n => (n + 1) % TRACKS.length)
        },
        onError: () => setState('error'),
      },
    })
  }, [track.id])

  // next track: load it into the same player
  useEffect(() => { if (yt.current && TRACKS.length > 1) yt.current.loadVideoById(TRACKS[i]!.id) }, [i])
  useEffect(() => {
    if (state !== 'playing') return
    const tick = window.setInterval(() => { const p = yt.current; if (p) setT({ at: p.getCurrentTime(), len: p.getDuration() }) }, 200)
    return () => window.clearInterval(tick)
  }, [state])
  // space bar plays and pauses while the deck is open, unless you're typing
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (e.key !== ' ' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return
      e.preventDefault(); toggle()
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  })

  useEffect(() => { try { setLyricsOn(localStorage.getItem('ricekit.lyrics') === '1') } catch {} }, [])
  useEffect(() => {
    if (!lyricsOn || !track.lrc) return
    setLines('loading'); let live = true
    fetchLyrics(track.lrc).then(l => { if (live) setLines(l) })
    return () => { live = false }
  }, [lyricsOn, track])
  const flipLyrics = () => setLyricsOn(v => { try { localStorage.setItem('ricekit.lyrics', v ? '0' : '1') } catch {}; return !v })
  const synced = Array.isArray(lines) ? lines : []
  let cur = -1; for (let k = 0; k < synced.length; k++) { if (synced[k]!.at <= t.at + 0.15) cur = k; else break }
  const lyric = cur >= 0 ? synced[cur]!.text : ''

  const toggle = () => { if (state === 'playing') yt.current?.pauseVideo(); else void start() }
  const close = () => { yt.current?.destroy(); yt.current = null; setState('idle'); setOpen(false); setT({ at: 0, len: 0 }) }
  const pct = t.len ? t.at / t.len : 0
  const W = 10, fill = Math.round(pct * W)
  const playing = state === 'playing'

  return (
    <>
      <button type="button" className="np" onClick={toggle} aria-label={playing ? 'pause music' : 'play music'} title={`${track.title} — ${track.artist}`}>
        <span className={'np-eq' + (playing ? ' on' : '')} aria-hidden="true"><i /><i /><i /></span>
        {playing ? '❚❚' : '▶'} <span className="np-t">{lyricsOn && playing && lyric ? <span key={cur} className="np-ly">♪ {lyric.toLowerCase()}</span> : track.title.toLowerCase()}</span>
      </button>
      <aside className={'deck' + (open ? ' open' : '')} aria-label="music player" hidden={!open}>
        <div className="deck-head"><span className="dim">~/music ❯</span> mpv <span className="dim">{track.id}</span><button type="button" className="deck-x" onClick={close} aria-label="stop and close the player">×</button></div>
        <div className="deck-video" ref={host} />
        <Visualizer playing={playing} />
        <div className="deck-body">
          <div className="deck-now dim">{playing ? 'now playing' : state === 'paused' ? 'paused' : 'ready'} · {i + 1}/{TRACKS.length}</div>
          <div className={'deck-title' + (playing ? ' live' : '')} data-text={track.title}>{track.title}</div>
          <div className="deck-artist"><span>{track.artist} <span className="dim">— {track.from}</span></span></div>
          <div className="deck-ctl">
            <button type="button" onClick={toggle} aria-label={playing ? 'pause' : 'play'}>{state === 'loading' ? '…' : playing ? '❚❚ pause' : '▶ play'}</button>
            <button type="button" className="deck-bar" aria-label="seek" onClick={e => {
              const r = e.currentTarget.getBoundingClientRect(); const p = yt.current
              if (p && t.len) p.seekTo(((e.clientX - r.left) / r.width) * t.len, true)
            }}>{'▰'.repeat(fill)}{'▱'.repeat(W - fill)}</button>
            <span className="dim small">{mmss(t.at)}/{t.len ? mmss(t.len) : '-:--'}</span>
            {track.lrc ? <button type="button" className={'deck-ly' + (lyricsOn ? ' on' : '')} aria-pressed={lyricsOn} onClick={flipLyrics} title="synced lyrics">♪ lyrics</button> : null}
          </div>
          {lyricsOn ? (
            <div className="deck-lyrics" aria-live="off">
              {lines === 'loading' ? <p className="dim">fetching lyrics…</p>
                : lines === null ? <p className="dim">no synced lyrics found for this one.</p>
                : [-1, 0, 1].map(d => { const l = synced[cur + d]; return <p key={cur + d} className={d === 0 ? 'now' : 'dim'}>{l ? l.text || '♪' : d === 0 && cur < 0 ? '♪ …' : ' '}</p> })}
              <a className="dim deck-src" href="https://lrclib.net" target="_blank" rel="noreferrer">lyrics: lrclib.net</a>
            </div>
          ) : null}
          {state === 'error' ? <div className="small" style={{ color: 'var(--c1)' }}>this video won&apos;t play here. <a href={`https://www.youtube.com/watch?v=${track.id}`}>open on YouTube</a></div> : null}
        </div>
      </aside>
    </>
  )
}
