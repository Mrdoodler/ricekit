import NextAuth, { type DefaultSession } from 'next-auth'
import GitHub from 'next-auth/providers/github'

// Sign-in exists for community submissions only. Sessions are signed cookies (JWT); no user table.
export const authConfigured = Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET && process.env.AUTH_SECRET)

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
  trustHost: true,
  session: { strategy: 'jwt' },
  callbacks: {
    jwt ({ token, profile }) {
      if (profile && typeof profile.login === 'string') token.login = profile.login
      return token
    },
    session ({ session, token }) {
      if (typeof token.login === 'string') session.user.login = token.login
      return session
    },
  },
})

export const admins = () => (process.env.ADMIN_LOGINS ?? 'Mrdoodler').split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
export const isAdmin = (login?: string | null) => Boolean(login && admins().includes(login.toLowerCase()))

declare module 'next-auth' {
  interface Session { user: DefaultSession['user'] & { login?: string } }
}
