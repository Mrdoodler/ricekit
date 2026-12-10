import { bump } from '@/lib/db'
import { claude, looks, makeovers, prompts, themes } from '@/lib/data'
import { isCommunity } from '@/lib/setup'

// Counts a copied command. Only known ids are counted, so nobody can write junk into "popular".
const KNOWN: Record<string, (id: string) => boolean> = {
  makeover: id => makeovers.some(x => x.id === id) || isCommunity(id),
  theme: id => themes.some(x => x.id === id) || isCommunity(id),
  look: id => looks.some(x => x.id === id),
  prompt: id => prompts.some(x => x.id === id),
  install: id => id === 'hero',
  claude: id => claude.layouts.some(x => x.id === id),
}

export async function POST (req: Request) {
  const text = await req.text().catch(() => '')
  if (text.length > 300) return new Response(null, { status: 413 })
  let body: unknown
  try { body = JSON.parse(text) } catch { return new Response(null, { status: 400 }) }
  const { kind, item } = (body ?? {}) as { kind?: unknown; item?: unknown }
  if ((kind !== 'copy' && kind !== 'share') || typeof item !== 'string') return new Response(null, { status: 400 })
  const [k, ...rest] = item.split(':'), id = rest.join(':')
  if (!k || !KNOWN[k]?.(id)) return new Response(null, { status: 400 })
  await bump(kind, item)
  return new Response(null, { status: 204 })
}
