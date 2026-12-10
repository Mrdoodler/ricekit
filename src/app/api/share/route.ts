import { bump, saveShare } from '@/lib/db'
import { longUrl, normalize, SITE } from '@/lib/setup'

// POST a setup, get back a short link. The same setup always gets the same code.
export async function POST (req: Request) {
  const body = await req.json().catch(() => null)
  const s = body && typeof body === 'object' ? normalize(body) : null
  if (!s) return Response.json({ error: 'not a valid setup' }, { status: 400 })
  try {
    const code = await saveShare(s)
    await bump('share', s.mode === 'makeover' ? 'makeover:' + s.makeover : 'theme:' + s.theme)
    return Response.json({ url: code ? `${SITE}/s/${code}` : longUrl(s), code })
  } catch (e) {
    console.error('share failed', e)
    return Response.json({ url: longUrl(s), code: null })
  }
}
