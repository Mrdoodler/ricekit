import 'server-only'
import { neon } from '@neondatabase/serverless'
import { createHash } from 'node:crypto'
import { canonical, type Setup } from './setup'
import type { Makeover, Theme } from './data'

const url = process.env.DATABASE_URL
export const hasDb = Boolean(url)
const sql = url ? neon(url) : null

// ---- counts ------------------------------------------------------------------------------------------------
export const EVENT_KINDS = ['copy', 'install', 'share', 'view'] as const
export type EventKind = (typeof EVENT_KINDS)[number]

export async function bump (kind: EventKind, item: string, by = 1): Promise<void> {
  if (!sql) return
  try {
    await sql`insert into counts (kind, item, day, n) values (${kind}, ${item}, current_date, ${by})
      on conflict (kind, item, day) do update set n = counts.n + excluded.n`
  } catch (e) { console.error('bump failed', e) }
}

/** most copied items of a kind prefix ("makeover:", "theme:") in the last 7 days */
export async function popular (prefix: string, limit = 6): Promise<{ item: string; n: number }[]> {
  if (!sql) return []
  try {
    const rows = await sql`select item, sum(n)::int as n from counts
      where kind in ('copy', 'install') and item like ${prefix + '%'} and day > current_date - 7
      group by item order by n desc limit ${limit}`
    return rows.map(r => ({ item: String(r.item).slice(prefix.length), n: Number(r.n) }))
  } catch { return [] }
}

export async function totals (): Promise<{ installs: number; copies: number; shares: number }> {
  if (!sql) return { installs: 0, copies: 0, shares: 0 }
  try {
    const [r] = await sql`select
      coalesce(sum(n) filter (where kind = 'install'), 0)::int as installs,
      coalesce(sum(n) filter (where kind = 'copy'), 0)::int as copies,
      coalesce(sum(n) filter (where kind = 'share'), 0)::int as shares from counts`
    return { installs: Number(r?.installs ?? 0), copies: Number(r?.copies ?? 0), shares: Number(r?.shares ?? 0) }
  } catch { return { installs: 0, copies: 0, shares: 0 } }
}

// ---- short share links -----------------------------------------------------------------------------------------
const B32 = 'abcdefghijkmnpqrstuvwxyz23456789'
export const shareCode = (s: Setup) => {
  const h = createHash('sha256').update(canonical(s)).digest()
  return Array.from(h.subarray(0, 7), b => B32[b % 32]).join('')
}
export async function saveShare (s: Setup): Promise<string | null> {
  if (!sql) return null
  const code = shareCode(s)
  await sql`insert into shares (code, setup) values (${code}, ${JSON.stringify(s)}::jsonb) on conflict (code) do nothing`
  return code
}
export async function loadShare (code: string, field: 'views' | 'installs' | null): Promise<Setup | null> {
  if (!sql || !/^[a-z0-9]{7}$/.test(code)) return null
  const rows = field === 'views' ? await sql`update shares set views = views + 1 where code = ${code} returning setup`
    : field === 'installs' ? await sql`update shares set installs = installs + 1 where code = ${code} returning setup`
    : await sql`select setup from shares where code = ${code}`
  return (rows[0]?.setup as Setup | undefined) ?? null
}

// ---- community submissions -----------------------------------------------------------------------------------
export type Submission = {
  id: number; kind: 'theme' | 'makeover'; slug: string; name: string; description: string; author: string
  data: Record<string, unknown>; status: 'pending' | 'approved' | 'rejected'; note: string; created_at: string
}
const asSub = (r: Record<string, unknown>) => ({ ...r, id: Number(r.id), created_at: String(r.created_at) }) as Submission

export async function submissions (status: Submission['status'] | 'mine', author?: string): Promise<Submission[]> {
  if (!sql) return []
  const rows = status === 'mine'
    ? await sql`select * from submissions where author = ${author ?? ''} order by created_at desc limit 50`
    : await sql`select * from submissions where status = ${status} order by created_at desc limit 200`
  return rows.map(asSub)
}
export async function submission (slug: string): Promise<Submission | null> {
  if (!sql) return null
  const rows = await sql`select * from submissions where slug = ${slug} and status = 'approved'`
  return rows[0] ? asSub(rows[0]) : null
}
export async function pendingCount (author: string): Promise<number> {
  if (!sql) return 0
  const [r] = await sql`select count(*)::int as n from submissions where author = ${author} and status = 'pending'`
  return Number(r?.n ?? 0)
}
export async function createSubmission (x: Pick<Submission, 'kind' | 'slug' | 'name' | 'description' | 'author' | 'data'>): Promise<'ok' | 'taken'> {
  if (!sql) throw new Error('no database')
  const rows = await sql`insert into submissions (kind, slug, name, description, author, data)
    values (${x.kind}, ${x.slug}, ${x.name}, ${x.description}, ${x.author}, ${JSON.stringify(x.data)}::jsonb)
    on conflict (slug) do nothing returning id`
  return rows.length ? 'ok' : 'taken'
}
export async function review (id: number, status: 'approved' | 'rejected', by: string, note: string): Promise<void> {
  if (!sql) return
  await sql`update submissions set status = ${status}, note = ${note}, reviewed_by = ${by}, reviewed_at = now() where id = ${id}`
}

/** approved community themes and makeovers, shaped like the built-in ones */
export async function communityThemes (): Promise<Theme[]> {
  const subs = (await submissions('approved')).filter(s => s.kind === 'theme')
  return subs.map(s => ({ ...(s.data as unknown as Theme), id: 'community/' + s.slug, name: s.name, community: { author: s.author } }))
}
export async function communityMakeovers (): Promise<Makeover[]> {
  const subs = (await submissions('approved')).filter(s => s.kind === 'makeover')
  return subs.map(s => ({ ...(s.data as unknown as Makeover), id: 'community/' + s.slug, name: s.name, description: s.description, community: { author: s.author } }))
}
