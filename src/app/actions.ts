'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { auth, isAdmin, signIn, signOut } from '@/auth'
import { createSubmission, pendingCount, review } from '@/lib/db'
import { looks, makeovers, prompts, themes } from '@/lib/data'
import { parseKittyTheme } from '@/lib/kitty'

export async function login () { await signIn('github', { redirectTo: '/submit' }) }
export async function logout () { await signOut({ redirectTo: '/' }) }

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
const builtin = new Set([...themes.map(t => t.id), ...makeovers.map(m => m.id)])
const back = (q: Record<string, string>) => redirect('/submit?' + new URLSearchParams(q).toString())

export async function submit (form: FormData) {
  const login = (await auth())?.user?.login
  if (!login) back({ err: 'sign in first' })
  const kind = form.get('kind') === 'makeover' ? 'makeover' : 'theme'
  const name = String(form.get('name') ?? '').trim().slice(0, 40)
  const description = String(form.get('description') ?? '').trim().slice(0, 200)
  const slug = slugify(name)
  if (slug.length < 2) back({ err: 'give it a name (letters or numbers)' })
  if (builtin.has(slug)) back({ err: `"${slug}" is already a built-in name; pick another` })
  if (form.get('mit') !== 'on') back({ err: 'please agree to share it under the MIT license' })
  if (await pendingCount(login!) >= 5) back({ err: 'you have 5 submissions waiting already; give the reviewer a moment' })

  let data: Record<string, unknown>
  if (kind === 'theme') {
    const r = parseKittyTheme(String(form.get('conf') ?? ''))
    if (!r.ok) return back({ err: r.error })
    data = { colors: r.colors, variant: r.variant, conf: r.conf, tags: ['community'], credit: '@' + login, license: 'MIT', accent: r.colors.ansi[5] }
  } else {
    const theme = String(form.get('theme')), look = String(form.get('look')), prompt = String(form.get('prompt'))
    if (!themes.some(t => t.id === theme) || !looks.some(l => l.id === look) || !prompts.some(p => p.id === prompt)) back({ err: 'pick a theme, a look and a prompt' })
    data = { theme, look, prompt, tools: form.get('tools') === 'on', welcome: false }
  }
  const res = await createSubmission({ kind, slug, name, description, author: login!, data: data! })
  if (res === 'taken') back({ err: `the name "${slug}" is taken; pick another` })
  revalidatePath('/submit')
  back({ ok: slug })
}

export async function decide (form: FormData) {
  const login = (await auth())?.user?.login
  if (!isAdmin(login)) throw new Error('not allowed')
  const id = Number(form.get('id')), verdict = form.get('verdict')
  if (!Number.isInteger(id) || (verdict !== 'approved' && verdict !== 'rejected')) throw new Error('bad request')
  await review(id, verdict, login!, String(form.get('note') ?? '').slice(0, 300))
  revalidatePath('/admin'); revalidatePath('/community'); revalidatePath('/')
}
