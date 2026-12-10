import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import CopyCmd from '@/components/CopyCmd'
import Html from '@/components/Html'
import Wear from '@/components/Wear'
import { look, type Theme, theme } from '@/lib/data'
import { submission } from '@/lib/db'
import { windowHtml } from '@/lib/preview'

export const revalidate = 300
type P = { params: Promise<{ slug: string }> }

export async function generateMetadata ({ params }: P): Promise<Metadata> {
  const s = await submission((await params).slug).catch(() => null)
  return s ? { title: `${s.name} by @${s.author}`, description: s.description || `A community ${s.kind} for kitty, on ricekit.` } : {}
}

export default async function Page ({ params }: P) {
  const s = await submission((await params).slug).catch(() => null)
  if (!s) notFound()
  const d = s.data as Record<string, unknown>
  const t: Theme | undefined = s.kind === 'theme' ? { ...(d as unknown as Theme), id: 'community/' + s.slug, name: s.name, community: { author: s.author } } : theme(String(d.theme))
  const l = look(s.kind === 'theme' ? 'cockpit' : String(d.look))!
  if (!t) notFound()
  const cmd = s.kind === 'theme' ? `ricekit theme community/${s.slug}` : `ricekit theme ${d.theme} && ricekit look ${d.look} && ricekit prompt ${d.prompt}${d.tools ? ' && ricekit tools' : ''}`
  return (
    <section className="page">
      <p className="crumbs"><Link href="/community">community</Link> / {s.slug}</p>
      <div className="detail">
        <Wear id={t} label={`wear ${s.name} on this page`}><Html html={windowHtml(t, l, s.kind === 'theme' ? 'powerline' : String(d.prompt))} /></Wear>
        <div>
          <h1>{s.name}</h1>
          <p className="dim">a community {s.kind} by <a href={`https://github.com/${s.author}`}>@{s.author}</a> · MIT</p>
          {s.description ? <p>{s.description}</p> : null}
          <CopyCmd text={cmd} item={(s.kind === 'theme' ? 'theme:' : 'makeover:') + 'community/' + s.slug} />
          {s.kind === 'theme' ? <p className="dim small">needs ricekit 0.2.0 or newer. the file: <a href={`/c/${s.slug}.conf`}>/c/{s.slug}.conf</a></p> : null}
        </div>
      </div>
    </section>
  )
}
