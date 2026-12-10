import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Sec from '@/components/Sec'
import SetupBuilder from '@/components/SetupBuilder'
import { claude, looks, makeovers, prompts, themes } from '@/lib/data'
import { communityThemes, hasDb, loadShare } from '@/lib/db'

type P = { params: Promise<{ code: string }> }
const what = (s: NonNullable<Awaited<ReturnType<typeof loadShare>>>) => s.mode === 'makeover' ? (makeovers.find(m => m.id === s.makeover)?.name ?? s.makeover) : s.theme.replace('community/', '')

export async function generateMetadata ({ params }: P): Promise<Metadata> {
  const s = await loadShare((await params).code, null).catch(() => null)
  if (!s) return { title: 'shared setup' }
  return { title: `${what(s)}: a shared terminal setup`, description: `Someone shared their ricekit setup: ${what(s)}${s.claude ? ' with Claude Code restyled' : ''}. One command to wear it.` }
}

export default async function Page ({ params }: P) {
  const { code } = await params
  const s = await loadShare(code, 'views').catch(() => null)
  if (!s) notFound()
  const ct = await communityThemes().catch(() => [])
  return (
    <Sec h1 id="setup" cmd="a shared setup" note={`/s/${code}`}>
      <SetupBuilder makeovers={makeovers} themes={[...themes, ...ct]} looks={looks} prompts={prompts} claude={claude} db={hasDb} initial={s} shared={{ code, what: what(s) }} />
    </Sec>
  )
}
