'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import Player from './Player'
import { useTheme } from './ThemeProvider'

const LINKS: [string, string][] = [
  ['/', 'setup'], ['/makeovers', 'makeovers'], ['/themes', 'themes'], ['/looks', 'looks'], ['/prompts', 'prompts'],
  ['/claude', 'claude'], ['/community', 'community'], ['/docs', 'docs'],
]

export default function Nav ({ version }: { version: string }) {
  const path = usePathname()
  const { wearing } = useTheme()
  const [open, setOpen] = useState(false)
  const [clock, setClock] = useState('')
  const [me, setMe] = useState<{ login: string | null; admin: boolean }>({ login: null, admin: false })
  useEffect(() => { fetch('/api/me').then(r => r.json()).then(setMe).catch(() => {}) }, [])
  const { login, admin } = me
  useEffect(() => {
    const t = () => { const d = new Date(); setClock(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')) }
    t(); const i = window.setInterval(t, 15000); return () => window.clearInterval(i)
  }, [])
  useEffect(() => setOpen(false), [path])
  const on = (href: string) => (href === '/' ? path === '/' : path.startsWith(href))
  return (
    <header className="nav">
      <div className="nav-in">
        <Link href="/" className="brand" aria-label="ricekit home"><span className="ps">❯</span>ricekit<span className="cur" aria-hidden="true" /></Link>
        <ul className={'links' + (open ? ' open' : '')} id="nav-links">
          {LINKS.map(([href, label], i) => (
            <li key={href} style={{ display: 'contents' }}>
              <Link href={href} aria-current={on(href) ? 'page' : undefined}>{i + 1}: {label}</Link>
            </li>
          ))}
          {admin ? <li style={{ display: 'contents' }}><Link href="/admin" aria-current={on('/admin') ? 'page' : undefined}>admin</Link></li> : null}
        </ul>
        <div className="nav-r">
          {login
            ? <Link className="who" href="/submit">@{login}</Link>
            : <Link className="btn" href="/submit">submit</Link>}
          <span className="clock" suppressHydrationWarning>{clock}</span>
          <button type="button" className="menu-btn" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen(o => !o)}>{open ? 'close' : 'menu'}</button>
        </div>
      </div>
      <div className="strip"><div className="strip-in"><span className="strip-l"><span className="strip-w">wearing <b>● {wearing.id}</b></span><Player /></span><span className="strip-r">v{version} · debian · ubuntu · arch</span></div></div>
    </header>
  )
}
