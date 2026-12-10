import type { Metadata } from 'next'
import Link from 'next/link'
import Html from '@/components/Html'
import Sec from '@/components/Sec'
import ThemeGrid from '@/components/ThemeGrid'
import Wear from '@/components/Wear'
import { look, theme } from '@/lib/data'
import { communityMakeovers, communityThemes, hasDb } from '@/lib/db'
import { windowHtml } from '@/lib/preview'
import CopyCmd from '@/components/CopyCmd'

export const revalidate = 60
export const metadata: Metadata = { title: 'community', description: 'Kitty themes and makeovers made by ricekit users, reviewed before they go up.' }

export default async function Page () {
  const [ct, cm] = await Promise.all([communityThemes().catch(() => []), communityMakeovers().catch(() => [])])
  return (
    <>
      <Sec h1 cmd="ricekit list --community" note={`# ${ct.length + cm.length}`} lede={<>themes and makeovers from people who use ricekit. each one is checked by a human before it shows up here. made one? <Link href="/submit">submit it →</Link></>}>
        {!hasDb ? <p className="notice">community submissions open soon.</p> : ct.length + cm.length === 0 ? <p className="dim">nothing here yet. <Link href="/submit">be the first</Link>.</p> : null}
        {cm.length ? <>
          <h3>makeovers</h3>
          <div className="grid wide">{cm.map(m => {
            const t = theme(m.theme) ?? ct.find(x => x.id === m.theme), l = look(m.look)
            if (!t || !l) return null
            const cmd = `ricekit theme ${m.theme} && ricekit look ${m.look} && ricekit prompt ${m.prompt}${m.tools ? ' && ricekit tools' : ''}`
            return <article key={m.id} className="card mkcard">
              <Wear id={t} label={`wear ${m.name} colors`}><Html html={windowHtml(t, l, m.prompt)} /></Wear>
              <div className="meta"><div className="name"><Link href={`/community/${m.id.slice(10)}`}>{m.name}</Link><small>by @{m.community?.author}</small></div><div className="desc">{m.description}</div><CopyCmd text={cmd} item={'makeover:' + m.id} /></div>
            </article>
          })}</div>
        </> : null}
        {ct.length ? <><h3>themes</h3><p className="dim small">community themes need ricekit 0.2.0 or newer (<code>ricekit version</code>).</p><ThemeGrid themes={ct} /></> : null}
      </Sec>
    </>
  )
}
