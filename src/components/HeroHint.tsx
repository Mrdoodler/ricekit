'use client'
import { useTheme } from './ThemeProvider'

export default function HeroHint () {
  const { wearing, wear, themes } = useTheme()
  const shuffle = () => { let t; do { t = themes[Math.floor(Math.random() * themes.length)]! } while (t.id === wearing.id); wear(t) }
  return (
    <p className="hint">this page is wearing <b>{wearing.id}</b>. click any theme to put it on the whole page.{' '}
      <button type="button" className="linkish" onClick={shuffle}>shuffle</button> · <button type="button" className="linkish" onClick={() => wear('hacker-hud')}>take it off</button></p>
  )
}
