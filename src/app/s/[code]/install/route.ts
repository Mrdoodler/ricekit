import { after } from 'next/server'
import { bump, loadShare } from '@/lib/db'
import { SITE, steps } from '@/lib/setup'

// curl -fsSL https://ricekit.vercel.app/s/<code>/install | bash
// A tiny script that runs the normal installer with this setup's steps. Every id in it was validated when it was saved.
export async function GET (_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const s = await loadShare(code, 'installs').catch(() => null)
  if (!s) return new Response(`echo "ricekit: no shared setup '${code.replace(/[^a-z0-9]/g, '')}'" >&2; exit 1\n`, { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  after(() => bump('install', s.mode === 'makeover' ? 'makeover:' + s.makeover : 'theme:' + s.theme))
  const args = steps(s).map(x => x.join(' ')).join(' + ')
  const script = `#!/usr/bin/env bash
# ricekit: the setup shared at ${SITE}/s/${code}
# it runs the normal installer (${SITE}/install) with these steps:
#   ${args}
set -euo pipefail
curl -fsSL ${SITE}/install | bash -s -- ${args}
`
  return new Response(script, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
}
