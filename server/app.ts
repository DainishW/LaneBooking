import './env'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { ExpressAuth } from '@auth/express'
import { authConfig } from './auth'
import { registerRouter } from './register'
import { bookingsRouter } from './bookings'

// The configured Express app, with no app.listen(). server/index.ts adds the
// listener for local dev; api/index.ts exports this app as a Vercel function.
export const app = express()

// Behind the Vite dev proxy and Vercel's edge we sit behind a proxy; trust it so
// Auth.js detects the correct protocol/host for callback + cookie security.
app.set('trust proxy', true)

// Auth.js owns everything under /auth/*. It reads the raw request body itself,
// so this must be registered BEFORE any body parser.
app.use('/auth', ExpressAuth(authConfig))

// JSON body parsing only for our own API (never for /auth).
app.use('/api', express.json())
app.use('/api', registerRouter)
app.use('/api', bookingsRouter)

// Serve the built SPA when running as a standalone Node server in production
// (`npm start`). On Vercel the platform serves dist/ statically, so skip it.
if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  const dist = path.resolve(__dirname, '..', 'dist')
  app.use(express.static(dist))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(dist, 'index.html'))
  })
}

export default app
