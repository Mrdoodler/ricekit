import Link from 'next/link'
import { type Makeover, look, theme } from '@/lib/data'
import { windowHtml } from '@/lib/preview'
import CopyCmd from './CopyCmd'
import Html from './Html'
import Wear from './Wear'

export default function MakeoverGrid ({ makeovers }: { makeovers: Makeover[] }) {
  return (
    <div className="grid wide">
      {makeovers.map(m => {
        const t = theme(m.theme)!, l = look(m.look)!
        return (
          <article key={m.id} className="card mkcard">
            <Wear id={t.id} label={`wear ${m.name} colors on this page`}><Html html={windowHtml(t, l, m.prompt)} /></Wear>
            <div className="meta">
              <div className="name"><Link href={`/makeovers/${m.id}`}>{m.name}</Link><small>{t.name} · {l.name}</small></div>
              <div className="desc">{m.description}</div>
              <CopyCmd text={'ricekit makeover ' + m.id} item={'makeover:' + m.id} />
            </div>
          </article>
        )
      })}
    </div>
  )
}
