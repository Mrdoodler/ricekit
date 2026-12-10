import type { Metadata } from 'next'
import Link from 'next/link'
import { auth, authConfigured } from '@/auth'
import Sec from '@/components/Sec'
import { looks, prompts, themes } from '@/lib/data'
import { hasDb, submissions } from '@/lib/db'
import { login, logout, submit } from '../actions'

export const metadata: Metadata = { title: 'submit', description: 'Share your kitty theme or makeover with everyone on ricekit.' }
export const dynamic = 'force-dynamic'

const SAMPLE = `foreground #c0caf5
background #1a1b26
color0  #15161e
color1  #f7768e
…and so on to color15`

export default async function Page ({ searchParams }: { searchParams: Promise<{ err?: string; ok?: string }> }) {
  const q = await searchParams
  if (!authConfigured || !hasDb) {
    return <Sec h1 cmd="ricekit submit" lede="share your theme or makeover with everyone."><p className="notice">submissions open soon. until then, a pull request adding a file to <a href="https://github.com/Mrdoodler/ricekit/tree/main/share/kitty/themes">share/kitty/themes</a> works too.</p></Sec>
  }
  const who = (await auth())?.user?.login
  if (!who) {
    return (
      <Sec h1 cmd="ricekit submit" lede="share your kitty theme or a makeover with everyone. sign in with GitHub so people know who made it; we only read your public username.">
        <form action={login}><button className="btn-main" type="submit">sign in with GitHub</button></form>
      </Sec>
    )
  }
  const mine = await submissions('mine', who)
  return (
    <Sec h1 cmd="ricekit submit" note={`as @${who}`} lede="a human looks at every submission before it goes up, usually within a few days.">
      {q.err ? <p className="notice err">{q.err}</p> : null}
      {q.ok ? <p className="notice">got it: <b>{q.ok}</b> is waiting for review. thanks!</p> : null}
      <div className="detail">
        <div>
          <form action={submit} className="form">
            <h3 style={{ margin: 0 }}>a theme</h3>
            <input type="hidden" name="kind" value="theme" />
            <label>name <input type="text" name="name" required maxLength={40} placeholder="midnight harbor" /></label>
            <label>one line about it <input type="text" name="description" maxLength={200} placeholder="deep blue, low glare, for long nights" /></label>
            <label>your kitty colors <textarea name="conf" required placeholder={SAMPLE} spellCheck={false} /></label>
            <p className="hint dim">paste a kitty theme file. foreground, background and color0 to color15 are required; the tab and cursor colors are filled in if missing. only colors are kept.</p>
            <label className="chk"><input type="checkbox" name="mit" required /> I made this (or may share it) and it can be shared under the MIT license</label>
            <button className="btn-main" type="submit">submit theme</button>
          </form>
          <form action={submit} className="form" style={{ marginTop: 40 }}>
            <h3 style={{ margin: 0 }}>a makeover</h3>
            <input type="hidden" name="kind" value="makeover" />
            <label>name <input type="text" name="name" required maxLength={40} placeholder="night shift" /></label>
            <label>one line about it <input type="text" name="description" maxLength={200} required /></label>
            <label>theme <select name="theme">{themes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
            <label>look <select name="look">{looks.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
            <label>prompt <select name="prompt">{prompts.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <label className="chk"><input type="checkbox" name="tools" /> include the cli tools</label>
            <label className="chk"><input type="checkbox" name="mit" required /> it can be shared under the MIT license</label>
            <button className="btn-main" type="submit">submit makeover</button>
          </form>
        </div>
        <div>
          <h3>yours</h3>
          {mine.length ? <ul className="plain">{mine.map(s => <li key={s.id}>{s.status === 'approved' ? <Link href={`/community/${s.slug}`}>{s.name}</Link> : s.name} <span className={'badge ' + s.status}>{s.status}</span> <span className="dim small">{s.kind}</span>{s.note ? <div className="dim small">“{s.note}”</div> : null}</li>)}</ul> : <p className="dim">nothing yet.</p>}
          <form action={logout} style={{ marginTop: 24 }}><button className="btn-ghost" type="submit">sign out</button></form>
        </div>
      </div>
    </Sec>
  )
}
