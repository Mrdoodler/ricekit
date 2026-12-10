'use client'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { Theme } from '@/lib/data'
import { DEFAULT_THEME, STORE_KEY, themeVars } from '@/lib/color'

type Ctx = { wearing: Theme; wear: (id: string | Theme, quiet?: boolean) => void; themes: Theme[]; toast: (m: string) => void }
const ThemeCtx = createContext<Ctx | null>(null)
export const useTheme = () => { const c = useContext(ThemeCtx); if (!c) throw new Error('no ThemeProvider'); return c }


function apply (t: Theme) {
  const r = document.documentElement
  for (const [k, v] of Object.entries(themeVars(t))) r.style.setProperty(k, v)
  r.style.colorScheme = t.variant === 'light' ? 'light' : 'dark'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.colors.bg)
}

export default function ThemeProvider ({ themes, children }: { themes: Theme[]; children: React.ReactNode }) {
  const find = useCallback((id: string | null) => themes.find(t => t.id === id), [themes])
  const [wearing, setWearing] = useState<Theme>(() => find(DEFAULT_THEME)!)
  const [msg, setMsg] = useState('')
  useEffect(() => { const t = find(localStorage.getItem(STORE_KEY)); if (t) { setWearing(t); apply(t) } }, [find])
  const toast = useCallback((m: string) => { setMsg(m); window.setTimeout(() => setMsg(x => (x === m ? '' : x)), 1600) }, [])
  const wear = useCallback((id: string | Theme, quiet?: boolean) => {
    const t = typeof id === 'string' ? find(id) : id; if (!t) return
    setWearing(t); apply(t)
    // community themes aren't in the page's built-in list, so only built-in ones are remembered
    try { if (find(t.id)) localStorage.setItem(STORE_KEY, t.id) } catch {}
    if (!quiet) toast('wearing ' + t.name)
  }, [find, toast])
  const value = useMemo(() => ({ wearing, wear, themes, toast }), [wearing, wear, themes, toast])
  return (
    <ThemeCtx.Provider value={value}>
      {children}
      <div className={'toast' + (msg ? ' show' : '')} role="status" aria-live="polite">{msg}</div>
    </ThemeCtx.Provider>
  )
}
