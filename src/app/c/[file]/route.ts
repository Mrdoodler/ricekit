import { submission } from '@/lib/db'
import { themeConf } from '@/lib/kitty'

// The CLI fetches approved community themes from /c/<slug>.conf
export const revalidate = 300
export async function GET (_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const m = /^([a-z0-9-]{2,40})\.conf$/.exec((await params).file)
  const s = m ? await submission(m[1]!).catch(() => null) : null
  if (!s || s.kind !== 'theme') return new Response('not found\n', { status: 404, headers: { 'Content-Type': 'text/plain' } })
  return new Response(themeConf(s.name, s.author, String(s.data.conf ?? '')), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
