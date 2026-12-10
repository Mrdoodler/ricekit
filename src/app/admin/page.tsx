import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { auth, isAdmin } from '@/auth'
import Html from '@/components/Html'
import Sec from '@/components/Sec'
import { look, type Theme, theme } from '@/lib/data'
import { submissions } from '@/lib/db'
import { windowHtml } from '@/lib/preview'
import { decide } from '../actions'

export const metadata: Metadata = { title: 'review', robots: { index: false } }
export const dynamic = 'force-dynamic'

export default async function Page () {
  const who = (await auth().catch(() => null))?.user?.login
  if (!isAdmin(who)) notFound()
  const pending = await submissions('pending')
  return (
    <Sec h1 cmd="ricekit review" note={`# ${pending.length} waiting`}>
      {pending.length ? null : <p className="dim">inbox zero.</p>}
      <div className="queue">
        {pending.map(s => {
          const d = s.data
          const t: Theme | undefined = s.kind === 'theme' ? { ...(d as unknown as Theme), id: 'community/' + s.slug, name: s.name } : theme(String(d.theme))
          const l = look(s.kind === 'theme' ? 'cockpit' : String(d.look))!
          return (
            <article key={s.id}>
              {t ? <Html html={windowHtml(t, l, s.kind === 'theme' ? 'powerline' : String(d.prompt))} /> : <p>broken: unknown theme</p>}
              <div>
                <b>{s.name}</b> <span className="badge">{s.kind}</span> <span className="dim small">by <a href={`https://github.com/${s.author}`}>@{s.author}</a> · {new Date(s.created_at).toLocaleDateString('en-GB')}</span>
                <p>{s.description || <span className="dim">no description</span>}</p>
                {s.kind === 'makeover' ? <p className="dim small">{String(d.theme)} · {String(d.look)} · {String(d.prompt)}{d.tools ? ' · tools' : ''}</p> : null}
                <form action={decide}>
                  <input type="hidden" name="id" value={s.id} />
                  <input type="text" name="note" placeholder="note to the author (optional)" maxLength={300} />
                  <button className="btn-main" name="verdict" value="approved" type="submit">approve</button>
                  <button className="btn-ghost" name="verdict" value="rejected" type="submit">reject</button>
                </form>
              </div>
            </article>
          )
        })}
      </div>
    </Sec>
  )
}
