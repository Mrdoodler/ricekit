import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import CopyCmd from '@/components/CopyCmd'
import Html from '@/components/Html'
import Wear from '@/components/Wear'
import { look, makeover, makeovers, prompts, theme } from '@/lib/data'
import { windowHtml } from '@/lib/preview'
import { command, DEFAULT_SETUP } from '@/lib/setup'

export const dynamicParams = false
export const generateStaticParams = () => makeovers.map(m => ({ id: m.id }))

export async function generateMetadata ({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const m = makeover((await params).id)
  return m ? { title: `${m.name}: a kitty makeover`, description: `${m.description} One command on Debian, Ubuntu or Arch: ricekit makeover ${m.id}` } : {}
}

export default async function Page ({ params }: { params: Promise<{ id: string }> }) {
  const m = makeover((await params).id); if (!m) notFound()
  const t = theme(m.theme)!, l = look(m.look)!, p = prompts.find(x => x.id === m.prompt)!
  const fresh = command({ ...DEFAULT_SETUP, makeover: m.id, claude: false })
  return (
    <section className="page">
      <p className="crumbs"><Link href="/makeovers">makeovers</Link> / {m.id}</p>
      <div className="detail">
        <Wear id={t.id} label={`wear ${m.name} colors on this page`}><Html html={windowHtml(t, l, m.prompt)} /></Wear>
        <div>
          <h1>{m.name}</h1>
          <p>{m.description}</p>
          <p className="dim small">have ricekit already:</p>
          <CopyCmd text={'ricekit makeover ' + m.id} item={'makeover:' + m.id} />
          <p className="dim small">a fresh machine, any linux:</p>
          <CopyCmd text={fresh} item={'makeover:' + m.id} />
          <dl className="kv">
            <dt>theme</dt><dd><Link href={`/themes/${t.id}`}>{t.name}</Link></dd>
            <dt>look</dt><dd>{l.name} <span className="dim">· {l.description}</span></dd>
            <dt>font</dt><dd>{l.font}</dd>
            <dt>prompt</dt><dd>{p.name} <span className="dim">· {p.description}</span></dd>
            <dt>tools</dt><dd>{m.tools ? 'eza, bat, fzf, zoxide' : 'none'}{m.welcome ? ', fastfetch on new shells' : ''}</dd>
          </dl>
          <div className="row-links"><Link href={`/?os=any&m=${m.id}#setup`}>add Claude Code and share it →</Link></div>
        </div>
      </div>
    </section>
  )
}
