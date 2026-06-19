import { Auth, type AuthConfig } from '@auth/core'
import GitHub from '@auth/core/providers/github'
import { PrismaAdapter } from '@auth/prisma-adapter'
import { prisma } from './prisma.server'

// All Auth.js routes are served under /auth/* (see routes/auth.$.tsx).
export const AUTH_BASE_PATH = '/auth'

export const authConfig: AuthConfig = {
  adapter: PrismaAdapter(prisma),
  basePath: AUTH_BASE_PATH,
  // Trust the incoming Host header (needed outside Vercel, e.g. localhost).
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  session: { strategy: 'database' },
  providers: [
    GitHub({
      clientId: process.env.AUTH_GITHUB_ID,
      clientSecret: process.env.AUTH_GITHUB_SECRET,
    }),
  ],
  callbacks: {
    // Database sessions: surface the user id on the session so loaders/actions
    // can attribute bookings to the signed-in user.
    session({ session, user }) {
      if (session.user) {
        ;(session.user as { id?: string }).id = user.id
      }
      return session
    },
  },
}

export type SessionUser = {
  id: string
  name?: string | null
  email?: string | null
  image?: string | null
}

export type Session = {
  user?: SessionUser
  expires?: string
}

// Handles every request to /auth/* by delegating to the Auth.js core handler.
export function handleAuth(request: Request): Promise<Response> {
  return Auth(request, authConfig)
}

// Reads the current session by invoking the Auth.js /auth/session endpoint
// with the incoming request's cookies.
export async function getSession(request: Request): Promise<Session | null> {
  const url = new URL(`${AUTH_BASE_PATH}/session`, request.url)
  const response = await Auth(
    new Request(url, { headers: request.headers }),
    authConfig,
  )

  if (!response.ok) return null

  const session = (await response.json()) as Session | null
  if (!session || Object.keys(session).length === 0) return null
  return session
}
