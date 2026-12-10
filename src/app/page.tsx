import Link from 'next/link'
import CopyCmd from '@/components/CopyCmd'
import Faq from '@/components/Faq'
import HeroHint from '@/components/HeroHint'
import InstallBoxes from '@/components/InstallBoxes'
import MakeoverGrid from '@/components/MakeoverGrid'
import Sec from '@/components/Sec'
import SetupBuilder from '@/components/SetupBuilder'
import ThemeGrid from '@/components/ThemeGrid'
import { claude, looks, makeovers, meta, prompts, themes } from '@/lib/data'
import { communityMakeovers, communityThemes, hasDb, popular, totals } from '@/lib/db'

export const revalidate = 300

const NAMES: Record<string, (id: string) => string | undefined> = {
  makeover: id => makeovers.find(m => m.id === id)?.name,
  theme: id => themes.find(t => t.id === id)?.name,
}

export default async function Home () {
  const [cm, ct, popM, popT, tot] = await Promise.all([
    communityMakeovers().catch(() => []), communityThemes().catch(() => []),
    popular('makeover:'), popular('theme:'), totals(),
  ])
  const n = meta.counts
  const pop = [...popM.map(p => ({ ...p, kind: 'makeover' })), ...popT.map(p => ({ ...p, kind: 'theme' }))]
    .filter(p => NAMES[p.kind]!(p.item)).sort((a, b) => b.n - a.n).slice(0, 8)
  return (
    <div className="wrap">
      <section className="hero">
        <pre className="ascii" aria-hidden="true">{` ┬─┐┬┌─┐┌─┐┬┌─┬┌┬┐
 ├┬┘││  ├┤ ├┴┐│ │
 ┴└─┴└─┘└─┘┴ ┴┴ ┴ `}</pre>
        <h1 className="sr">ricekit</h1>
        <p className="tag">outfits for <b>kitty</b> and <b>Claude Code</b>.<br />try them on here. wear them with one command. <span className="dim">keep the receipt.</span></p>
        <CopyCmd big text="curl -fsSL https://ricekit.vercel.app/install | bash" item="install:hero" />
        <p className="dim small">debian · ubuntu · arch. no root for the base install. <a href="#setup">or build your whole setup as one command ↓</a></p>
        <div className="counts" aria-label="what is in the box">
          {([['themes', n.themes, '/themes'], ['makeovers', n.makeovers, '/makeovers'], ['looks', n.looks, '/looks'], ['prompts', n.prompts, '/prompts'], ['tab bars', (n.tabbars ?? 4) + 5, '/looks'], ['claude layouts', n.layouts, '/claude'], ['palettes', n.palettes, '/claude'], ['status lines', n.statuslines, '/claude'], ['reply styles', n.outputStyles, '/claude']] as const)
            .map(([k, v, href]) => <Link key={k} href={href}><b>{v}</b>{k}</Link>)}
          {cm.length + ct.length ? <Link href="/community"><b>{cm.length + ct.length}</b>from the community</Link> : null}
        </div>
        <HeroHint />
      </section>

      <Sec id="setup" cmd="build your setup" note="one paste, done" lede="pick your system and an outfit. you get one command that installs ricekit and puts everything on. the share link opens this page with the same setup chosen, so a friend can copy it too.">
        <SetupBuilder makeovers={[...makeovers, ...cm]} themes={[...themes, ...ct]} looks={looks} prompts={prompts} claude={claude} db={hasDb} />
      </Sec>

      {pop.length ? (
        <Sec cmd="ricekit top" note="copied most this week" lede={tot.installs ? <>{tot.installs.toLocaleString()} installs and {tot.copies.toLocaleString()} copied commands so far.</> : undefined}>
          <div className="pop">{pop.map(p => <Link key={p.kind + p.item} href={`/${p.kind}s/${p.item}`}>{NAMES[p.kind]!(p.item)} <small>{p.kind} · {p.n}</small></Link>)}</div>
        </Sec>
      ) : null}

      <Sec cmd="ricekit list makeovers" note={`# ${n.makeovers}`} lede="theme + font + tab bar + prompt + a few tools, as one outfit. click a window to wear its colors on this page.">
        <MakeoverGrid makeovers={makeovers.slice(0, 6)} />
        <Link className="more" href="/makeovers">all {n.makeovers} makeovers →</Link>
      </Sec>

      <Sec cmd="ricekit list themes" note={`# ${n.themes}`} lede="real kitty theme files with their upstream credit and license kept. click a card to wear it.">
        <ThemeGrid themes={themes} limit={12} />
        <Link className="more" href="/themes">all {n.themes} themes, with search →</Link>
      </Sec>

      <Sec cmd="install" note="pick your poison">
        <InstallBoxes />
        <Faq />
      </Sec>
    </div>
  )
}
