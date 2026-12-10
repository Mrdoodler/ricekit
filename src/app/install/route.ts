import { after } from 'next/server'
import install from '@/data/install.json'
import { bump } from '@/lib/db'

// The one-line installer: curl -fsSL https://ricekit.vercel.app/install | bash
// Counted (one number per day, nothing about who) so the site can show how many installs there are.
export function GET (req: Request) {
  if (!/mozilla/i.test(req.headers.get('user-agent') ?? '')) after(() => bump('install', 'any'))
  return new Response(install.script, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
}
