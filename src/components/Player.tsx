'use client'
import { useCallback, useEffect, useRef, useState } from 'react'

// A tiny music deck. Songs stream from their official YouTube uploads through YouTube's embed player
// (nothing is hosted here). YouTube's script loads only after the first click on play.
// Add a song: one more line here, with the video id from its official upload.
export const TRACKS = [
  { id: '-WOonkg_ZCo', title: 'Self Love', artist: 'Metro Boomin, Coi Leray', from: 'Spider-Man: Across the Spider-Verse' },
]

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
    const tick = window.setInterval(() => { const p = yt.current; if (p) setT({ at: p.getCurrentTime(), len: p.getDuration() }) }, 500)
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

  const toggle = () => { if (state === 'playing') yt.current?.pauseVideo(); else void start() }
  const close = () => { yt.current?.destroy(); yt.current = null; setState('idle'); setOpen(false); setT({ at: 0, len: 0 }) }
  const pct = t.len ? t.at / t.len : 0
  const W = 14, fill = Math.round(pct * W)
  const playing = state === 'playing'

  return (
    <>
      <button type="button" className="np" onClick={toggle} aria-label={playing ? 'pause music' : 'play music'} title={`${track.title} — ${track.artist}`}>
        <span className={'np-eq' + (playing ? ' on' : '')} aria-hidden="true"><i /><i /><i /></span>
        {playing ? '❚❚' : '▶'} <span className="np-t">{track.title.toLowerCase()}</span>
      </button>
      <aside className={'deck' + (open ? ' open' : '')} aria-label="music player" hidden={!open}>
        <div className="deck-head"><span className="dim">~/music ❯</span> mpv <span className="dim">{track.id}</span><button type="button" className="deck-x" onClick={close} aria-label="stop and close the player">×</button></div>
        <div className="deck-video" ref={host} />
        <div className="deck-body">
          <div className="deck-title"><b>{track.title}</b> <span className="dim">· {track.artist}</span></div>
          <div className="dim small">{track.from}</div>
          <div className="deck-ctl">
            <button type="button" onClick={toggle} aria-label={playing ? 'pause' : 'play'}>{state === 'loading' ? '…' : playing ? '❚❚ pause' : '▶ play'}</button>
            <button type="button" className="deck-bar" aria-label="seek" onClick={e => {
              const r = e.currentTarget.getBoundingClientRect(); const p = yt.current
              if (p && t.len) p.seekTo(((e.clientX - r.left) / r.width) * t.len, true)
            }}>{'▰'.repeat(fill)}{'▱'.repeat(W - fill)}</button>
            <span className="dim small">{mmss(t.at)}/{t.len ? mmss(t.len) : '-:--'}</span>
          </div>
          {state === 'error' ? <div className="small" style={{ color: 'var(--c1)' }}>this video won&apos;t play here. <a href={`https://www.youtube.com/watch?v=${track.id}`}>open on YouTube</a></div> : null}
        </div>
      </aside>
    </>
  )
}
