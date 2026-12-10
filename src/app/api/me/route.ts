import { auth, authConfigured, isAdmin } from '@/auth'

export async function GET () {
  if (!authConfigured) return Response.json({ login: null, admin: false, auth: false })
  const login = (await auth())?.user?.login ?? null
  return Response.json({ login, admin: isAdmin(login), auth: true }, { headers: { 'Cache-Control': 'private, no-store' } })
}
