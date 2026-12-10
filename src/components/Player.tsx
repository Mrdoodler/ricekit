'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

// A tiny music deck. Songs stream from their official YouTube uploads (Metro Boomin's channel) through YouTube's
// embed player; nothing is hosted here. YouTube's script loads only after the first click on play.
// Add a song: one more line, with the video id of its official upload and the names LRCLIB knows it by.
const FROM = 'Spider-Man: Across the Spider-Verse'
export const TRACKS = [
  { id: '-WOonkg_ZCo', title: 'Self Love', artist: 'Metro Boomin, Coi Leray', from: FROM, lrc: { track: 'Self Love', artist: 'Metro Boomin' } },
  { id: '7aUZtDaxS60', title: 'Am I Dreaming', artist: 'Metro Boomin, A$AP Rocky, Roisee', from: FROM, lrc: { track: 'Am I Dreaming', artist: 'Metro Boomin' } },
  { id: 'iWDxMpLvaUE', title: 'Calling', artist: 'Metro Boomin, Swae Lee, NAV, A Boogie wit da Hoodie', from: FROM, lrc: { track: 'Calling', artist: 'Metro Boomin' } },
  { id: 'dsnuu20RSFU', title: 'Annihilate', artist: 'Metro Boomin, Swae Lee, Lil Wayne, Offset', from: FROM, lrc: { track: 'Annihilate', artist: 'Metro Boomin' } },
  { id: 'TENzstSjsus', title: 'Hummingbird', artist: 'Metro Boomin, James Blake', from: FROM, lrc: { track: 'Hummingbird', artist: 'Metro Boomin' } },
]

// Synced lyrics come from LRCLIB (lrclib.net), an open lyrics database, fetched in the browser when asked for.
type Line = { at: number; text: string }
const lyricsCache = new Map<string, Promise<Line[] | null>>()
function fetchLyrics (q: { track: string; artist: string }, len: number): Promise<Line[] | null> {
  const key = JSON.stringify(q) + Math.round(len)
  if (!lyricsCache.has(key)) {
    const u = new URL('https://lrclib.net/api/search')
    u.searchParams.set('track_name', q.track); u.searchParams.set('artist_name', q.artist)
    lyricsCache.set(key, fetch(u).then(r => (r.ok ? r.json() : [])).then((all: { duration: number; syncedLyrics?: string }[]) => {
      // the version whose length is closest to this video's, and within 4 seconds of it, or the timings won't line up
      const best = all.filter(x => x.syncedLyrics).sort((x, y) => Math.abs(x.duration - len) - Math.abs(y.duration - len))[0]
      if (!best || Math.abs(best.duration - len) > 4) return null
      return best.syncedLyrics!.split('\n').flatMap(l => {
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

type YTPlayer = { playVideo (): void; pauseVideo (): void; stopVideo (): void; loadVideoById (id: string): void; mute (): void; unMute (): void; getCurrentTime (): number; getDuration (): number; seekTo (s: number, a: boolean): void; destroy (): void }
declare global { interface Window { YT?: { Player: new (el: HTMLElement, o: object) => YTPlayer; PlayerState: Record<string, number> }; onYouTubeIframeAPIReady?: () => void } }

let apiReady: Promise<void> | null = null
const loadApi = () => apiReady ??= new Promise<void>(resolve => {
  if (window.YT?.Player) return resolve()
  window.onYouTubeIframeAPIReady = () => resolve()
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s)
})
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

type Repeat = 'all' | 'one' | 'off'
const typing = (e: KeyboardEvent) => { const el = e.target as HTMLElement | null; return !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) }

export default function Player () {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'error'>('idle')
  const [i, setI] = useState(0)
  const [t, setT] = useState({ at: 0, len: 0 })
  const [lyricsOn, setLyricsOn] = useState(false)
  const [lines, setLines] = useState<Line[] | null | 'loading'>(null)
  const [repeat, setRepeat] = useState<Repeat>('all')
  const [shuffle, setShuffle] = useState(false)
  const [muted, setMuted] = useState(false)
  const [list, setList] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const yt = useRef<YTPlayer | null>(null)
  const mode = useRef({ repeat, shuffle }); mode.current = { repeat, shuffle }
  const track = TRACKS[i]!

  const step = useCallback((d: 1 | -1, auto = false) => {
    const { repeat: r, shuffle: sh } = mode.current
    if (auto && r === 'one') { yt.current?.seekTo(0, true); yt.current?.playVideo(); return }
    setI(n => {
      if (sh && TRACKS.length > 1) { let k; do { k = Math.floor(Math.random() * TRACKS.length) } while (k === n); return k }
      const k = n + d
      if (auto && r === 'off' && k >= TRACKS.length) { yt.current?.stopVideo(); return n }
      return (k + TRACKS.length) % TRACKS.length
    })
  }, [])

  const start = useCallback(async (k?: number) => {
    setOpen(true); setState('loading')
    await loadApi()
    if (yt.current) { if (k === undefined) yt.current.playVideo(); return }
    const el = document.createElement('div'); host.current!.replaceChildren(el)
    yt.current = new window.YT!.Player(el, {
      host: 'https://www.youtube-nocookie.com', videoId: TRACKS[k ?? i]!.id, width: '100%', height: '100%',
      playerVars: { autoplay: 1, playsinline: 1, rel: 0, modestbranding: 1 },
      events: {
        onStateChange: (e: { data: number }) => {
          const S = window.YT!.PlayerState
          if (e.data === S.PLAYING) setState('playing')
          else if (e.data === S.PAUSED) setState('paused')
          else if (e.data === S.BUFFERING) setState(x => (x === 'playing' ? x : 'loading'))
          else if (e.data === S.ENDED) step(1, true)
        },
        onError: () => setState('error'),
      },
    })
  }, [i, step])

  // a new track: load it into the same player
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    setT({ at: 0, len: 0 }); setLines(null)
    if (yt.current) yt.current.loadVideoById(TRACKS[i]!.id); else void start(i)
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (state !== 'playing') return
    const tick = window.setInterval(() => { const p = yt.current; if (p) setT({ at: p.getCurrentTime(), len: p.getDuration() }) }, 200)
    return () => window.clearInterval(tick)
  }, [state])

  const toggle = () => { if (state === 'playing') yt.current?.pauseVideo(); else void start() }
  const seek = (d: number) => { const p = yt.current; if (p && t.len) p.seekTo(Math.max(0, Math.min(t.len - 1, p.getCurrentTime() + d)), true) }
  const flipMute = () => { const p = yt.current; setMuted(m => { if (p) { if (m) p.unMute(); else p.mute() } return !m }) }
  const close = () => { yt.current?.destroy(); yt.current = null; setState('idle'); setOpen(false); setList(false); setT({ at: 0, len: 0 }) }

  // keys while the deck is open: space play/pause, ← → 5 seconds, n / p next and previous track, m mute, l lyrics
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => {
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (e.key === ' ' && tag !== 'BUTTON') { e.preventDefault(); toggle() }
      else if (e.key === 'ArrowRight') seek(5)
      else if (e.key === 'ArrowLeft') seek(-5)
      else if (e.key === 'n') step(1)
      else if (e.key === 'p') step(-1)
      else if (e.key === 'm') flipMute()
      else if (e.key === 'l') flipLyrics()
      else if (e.key === 'Escape') setList(false)
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  })

  useEffect(() => { try { setLyricsOn(localStorage.getItem('ricekit.lyrics') === '1') } catch {} }, [])
  const len = Math.round(t.len)
  useEffect(() => {
    if (!lyricsOn || !track.lrc) return
    if (!len) { setLines('loading'); return }
    setLines('loading'); let live = true
    fetchLyrics(track.lrc, len).then(l => { if (live) setLines(l) })
    return () => { live = false }
  }, [lyricsOn, track, len])
  const flipLyrics = () => setLyricsOn(v => { try { localStorage.setItem('ricekit.lyrics', v ? '0' : '1') } catch {}; return !v })
  const synced = Array.isArray(lines) ? lines : []
  let cur = -1; for (let k = 0; k < synced.length; k++) { if (synced[k]!.at <= t.at + 0.15) cur = k; else break }
  const lyric = cur >= 0 ? synced[cur]!.text : ''

  const pct = t.len ? t.at / t.len : 0
  const W = 22, fill = Math.round(pct * W)
  const playing = state === 'playing'
  const nextRepeat: Record<Repeat, Repeat> = { all: 'one', one: 'off', off: 'all' }

  return (
    <>
      <span className="np-wrap">
        <button type="button" className="np" onClick={toggle} aria-label={playing ? 'pause music' : 'play music'} title={`${track.title} — ${track.artist}`}>
          <span className={'np-eq' + (playing ? ' on' : '')} aria-hidden="true"><i /><i /><i /></span>
          {playing ? '❚❚' : '▶'} <span className="np-t">{lyricsOn && playing && lyric ? <span key={cur} className="np-ly">♪ {lyric.toLowerCase()}</span> : track.title.toLowerCase()}</span>
        </button>
        {open ? <button type="button" className="np np-skip" onClick={() => step(1)} aria-label="next song" title="next (n)">⏭</button> : null}
      </span>
      <aside className={'deck' + (open ? ' open' : '')} aria-label="music player" hidden={!open}>
        <div className="deck-head"><span className="dim">~/music ❯</span> mpv <span className="dim">{track.id}</span>
          <button type="button" className={'deck-hbtn' + (list ? ' on' : '')} onClick={() => setList(v => !v)} aria-pressed={list} aria-label="playlist" title="playlist">☰</button>
          <button type="button" className="deck-hbtn" onClick={close} aria-label="stop and close the player" title="close">×</button></div>
        <div className="deck-video" ref={host} />
        {list ? (
          <ol className="deck-list" aria-label="playlist">
            {TRACKS.map((x, k) => (
              <li key={x.id}><button type="button" aria-current={k === i ? 'true' : undefined} onClick={() => { setList(false); if (k === i) void start(); else setI(k) }}>
                <span className="dim">{String(k + 1).padStart(2, '0')}</span> {k === i && playing ? <span className="np-eq on" aria-hidden="true"><i /><i /><i /></span> : null}<b>{x.title}</b> <span className="dim">{x.artist.split(',')[0]}</span>
              </button></li>
            ))}
          </ol>
        ) : null}
        <Visualizer playing={playing} />
        <div className="deck-body">
          <div className="deck-now dim">{playing ? 'now playing' : state === 'paused' ? 'paused' : state === 'loading' ? 'loading' : 'ready'} · {i + 1}/{TRACKS.length}{shuffle ? ' · shuffle' : ''}{repeat !== 'all' ? ` · repeat ${repeat}` : ''}</div>
          <div className={'deck-title' + (playing ? ' live' : '')} data-text={track.title}>{track.title}</div>
          <div className="deck-artist"><span key={track.id}>{track.artist} <span className="dim">— {track.from}</span></span></div>
          <div className="deck-prog">
            <button type="button" className="deck-bar" aria-label="seek" onClick={e => {
              const r = e.currentTarget.getBoundingClientRect(); const p = yt.current
              if (p && t.len) p.seekTo(((e.clientX - r.left) / r.width) * t.len, true)
            }}>{'▰'.repeat(fill)}{'▱'.repeat(W - fill)}</button>
            <span className="dim small">{mmss(t.at)}/{t.len ? mmss(t.len) : '-:--'}</span>
          </div>
          <div className="deck-nav" role="group" aria-label="playback">
            <button type="button" onClick={() => step(-1)} aria-label="previous song" title="previous (p)">⏮</button>
            <button type="button" onClick={() => seek(-10)} aria-label="back 10 seconds" title="back 10s (←)">-10</button>
            <button type="button" className="deck-play" onClick={toggle} aria-label={playing ? 'pause' : 'play'} title="play / pause (space)">{state === 'loading' ? '…' : playing ? '❚❚' : '▶'}</button>
            <button type="button" onClick={() => seek(10)} aria-label="forward 10 seconds" title="forward 10s (→)">+10</button>
            <button type="button" onClick={() => step(1)} aria-label="next song" title="next (n)">⏭</button>
          </div>
          <div className="deck-modes" role="group" aria-label="modes">
            <button type="button" className={repeat !== 'off' ? 'on' : ''} onClick={() => setRepeat(r => nextRepeat[r])} aria-label={`repeat: ${repeat}`} title={`repeat: ${repeat}`}>⟳ {repeat === 'all' ? 'repeat' : repeat === 'one' ? 'repeat 1' : 'no repeat'}</button>
            <button type="button" className={shuffle ? 'on' : ''} aria-pressed={shuffle} onClick={() => setShuffle(v => !v)} title="shuffle">⤨ shuffle</button>
            <button type="button" className={muted ? 'on' : ''} aria-pressed={muted} onClick={flipMute} title="mute (m)">{muted ? "× muted" : "♫ sound"}</button>
            {track.lrc ? <button type="button" className={lyricsOn ? 'on' : ''} aria-pressed={lyricsOn} onClick={flipLyrics} title="synced lyrics (l)">♪ lyrics</button> : null}
          </div>
          {lyricsOn ? (
            <div className="deck-lyrics" aria-live="off">
              {lines === 'loading' ? <p className="dim">{t.len ? 'fetching lyrics…' : 'lyrics load when the song starts'}</p>
                : lines === null ? <p className="dim">no synced lyrics match this version.</p>
                : [-1, 0, 1].map(d => { const l = synced[cur + d]; return <p key={cur + d} className={d === 0 ? 'now' : 'dim'}>{l ? l.text || '♪' : d === 0 && cur < 0 ? '♪ …' : ' '}</p> })}
              <a className="dim deck-src" href="https://lrclib.net" target="_blank" rel="noreferrer">lyrics: lrclib.net</a>
            </div>
          ) : null}
          {state === 'error' ? <div className="small" style={{ color: 'var(--c1)' }}>this video won&apos;t play here. <a href={`https://www.youtube.com/watch?v=${track.id}`}>open on YouTube</a> or <button type="button" className="linkish" onClick={() => step(1)}>skip it</button></div> : null}
          <div className="deck-keys dim">space play · ← → seek · n p skip · m mute · l lyrics</div>
        </div>
      </aside>
    </>
  )
}
