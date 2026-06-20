import type { ExpressAuthConfig } from '@auth/express'
import { getSession as expressGetSession } from '@auth/express'
import Credentials from '@auth/core/providers/credentials'
import bcrypt from 'bcryptjs'
import type { Request } from 'express'
import { prisma } from './prisma'

// All Auth.js routes are served under /auth/* (see index.ts).
export const AUTH_BASE_PATH = '/auth'

export const authConfig: ExpressAuthConfig = {
  basePath: AUTH_BASE_PATH,
  // Trust the incoming Host header (needed outside a managed proxy, e.g. localhost).
  trustHost: true,
  secret: process.env.AUTH_SECRET,
  // The Credentials provider only supports stateless JWT sessions.
  session: { strategy: 'jwt' },
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? '')
          .trim()
          .toLowerCase()
        const password = String(credentials?.password ?? '')
        if (!email || !password) return null

        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) return null

        const ok = await bcrypt.compare(password, user.passwordHash)
        if (!ok) return null

        // Returned object is encoded into the JWT (minus sensitive fields).
        return { id: user.id, email: user.email, name: user.name }
      },
    }),
  ],
  callbacks: {
    // Persist the user id (and name) onto the token at sign-in.
    jwt({ token, user }) {
      if (user) {
        token.id = (user as { id: string }).id
        token.name = user.name ?? token.name
      }
      return token
    },
    // Surface the user id on the session so API routes can attribute bookings.
    session({ session, token }) {
      if (session.user) {
        ;(session.user as { id?: string }).id = token.id as string | undefined
      }
      return session
    },
  },
}

export type SessionUser = {
  id: string
  name?: string | null
  email?: string | null
}

// Reads the current session (JWT) from the request cookies.
export async function getSessionUser(req: Request): Promise<SessionUser | null> {
  const session = await expressGetSession(req, authConfig)
  const user = session?.user as SessionUser | undefined
  if (!user?.id) return null
  return user
}
