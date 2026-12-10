'use client'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Theme } from '@/lib/data'
import { creditShort, swatchHtml } from '@/lib/preview'
import CopyCmd from './CopyCmd'
import Html from './Html'
import { useTheme } from './ThemeProvider'

export default function ThemeGrid ({ themes, limit }: { themes: Theme[]; limit?: number }) {
  const { wear, wearing } = useTheme()
  const [q, setQ] = useState('')
  const [tag, setTag] = useState('all')
  const box = useRef<HTMLInputElement>(null)
  const tags = useMemo(() => ['all', 'dark', 'light', ...[...new Set(themes.flatMap(t => t.tags))].filter(x => x !== 'dark' && x !== 'light').sort()], [themes])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') { e.preventDefault(); box.current?.focus() } }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [])
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const shown = themes.filter(t => {
    const hay = (t.id + ' ' + t.name + ' ' + t.tags.join(' ') + ' ' + t.variant + ' ' + t.credit).toLowerCase()
    return (tag === 'all' || t.tags.includes(tag) || t.variant === tag) && words.every(w => hay.includes(w))
  })
  const list = limit ? shown.slice(0, limit) : shown
  return (
    <>
      {limit ? null : (
        <div className="filters" role="group" aria-label="filter themes">
          <label className="search"><span className="ps">/</span><input ref={box} type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="search: nord, warm, neon…" aria-label="search themes" autoComplete="off" /></label>
          <div className="chips">{tags.map(x => <button key={x} type="button" className="chip" aria-pressed={x === tag} onClick={() => setTag(x)}>{x}</button>)}</div>
        </div>
      )}
      <div className="grid">
        {list.map(t => (
          <article key={t.id} className={'card' + (t.id === wearing.id ? ' on' : '')}>
            <button type="button" className="try" aria-label={'wear ' + t.name} onClick={() => wear(t)}><Html html={swatchHtml(t)} /></button>
            <div className="meta">
              <div className="name"><Link href={t.community ? `/community/${t.id.slice(10)}` : `/themes/${t.id}`}>{t.name}</Link><small>{t.variant}</small></div>
              <div className="desc" title={t.credit + ' · ' + t.license}>{creditShort(t)}</div>
              <CopyCmd text={'ricekit theme ' + t.id} item={'theme:' + t.id} />
            </div>
          </article>
        ))}
      </div>
      {list.length ? null : <p className="empty dim">nothing matches. grep harder.</p>}
    </>
  )
}
