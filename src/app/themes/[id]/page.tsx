import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import CopyCmd from '@/components/CopyCmd'
import Html from '@/components/Html'
import Wear from '@/components/Wear'
import { look, makeovers, theme, themes } from '@/lib/data'
import { contrast } from '@/lib/color'
import { windowHtml } from '@/lib/preview'

export const dynamicParams = false
export const generateStaticParams = () => themes.map(t => ({ id: t.id }))

export async function generateMetadata ({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const t = theme((await params).id)
  return t ? { title: `${t.name} theme for kitty`, description: `${t.name}, a ${t.variant} kitty theme. ${t.credit === 'ricekit original' ? 'A ricekit original' : 'Credit: ' + t.credit}. One command: ricekit theme ${t.id}` } : {}
}

const NAMES = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white']

export default async function Page ({ params }: { params: Promise<{ id: string }> }) {
  const t = theme((await params).id); if (!t) notFound()
  const used = makeovers.filter(m => m.theme === t.id)
  const i = themes.indexOf(t), prev = themes[(i - 1 + themes.length) % themes.length]!, next = themes[(i + 1) % themes.length]!
  const ratio = contrast(t.colors.fg, t.colors.bg).toFixed(1)
  return (
    <section className="page">
      <p className="crumbs"><Link href="/themes">themes</Link> / {t.id}</p>
      <div className="detail">
        <div>
          <Wear id={t.id} label={`wear ${t.name} on this page`}><Html html={windowHtml(t, look('cockpit')!, 'powerline')} /></Wear>
          <div className="pal" aria-label="the 16 terminal colors">
            {t.colors.ansi.map((c, k) => <div key={k} style={{ background: c, color: contrast(c, '#000000') > 8 ? '#000' : '#fff' }} title={`color${k} ${c}`}>{k < 8 ? NAMES[k] : 'br ' + NAMES[k - 8]}</div>)}
          </div>
        </div>
        <div>
          <h1>{t.name}</h1>
          <CopyCmd text={'ricekit theme ' + t.id} item={'theme:' + t.id} />
          <dl className="kv">
            <dt>variant</dt><dd>{t.variant}</dd>
            <dt>tags</dt><dd>{t.tags.join(', ') || '—'}</dd>
            <dt>background</dt><dd>{t.colors.bg}</dd>
            <dt>text</dt><dd>{t.colors.fg} <span className="dim">· contrast {ratio}:1</span></dd>
            <dt>credit</dt><dd>{t.credit}</dd>
            <dt>license</dt><dd>{t.license}</dd>
          </dl>
          {used.length ? <p>part of {used.map((m, k) => <span key={m.id}>{k ? ', ' : ''}<Link href={`/makeovers/${m.id}`}>{m.name}</Link></span>)}</p> : null}
          <div className="row-links">
            <Link href={`/?os=any&t=${t.id}&l=cockpit&p=powerline#setup`}>build a setup with it →</Link>
            <a href={`https://github.com/Mrdoodler/ricekit/blob/main/share/kitty/themes/${t.id}.conf`}>the .conf file</a>
          </div>
          <div className="row-links dim"><Link href={`/themes/${prev.id}`}>← {prev.name}</Link><Link href={`/themes/${next.id}`}>{next.name} →</Link></div>
        </div>
      </div>
    </section>
  )
}
