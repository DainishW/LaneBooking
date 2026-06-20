import './env'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { ExpressAuth } from '@auth/express'
import { authConfig } from './auth'
import { registerRouter } from './register'
import { bookingsRouter } from './bookings'

const app = express()
const isProd = process.env.NODE_ENV === 'production'
const port = Number(process.env.PORT ?? 3000)

// Behind the Vite dev proxy (and most hosts) we sit behind a proxy; trust it so
// Auth.js can detect the correct protocol/host for callback URLs.
app.set('trust proxy', true)

// Auth.js owns everything under /auth/*. It reads the raw request body itself,
// so this must be registered BEFORE any body parser.
app.use('/auth', ExpressAuth(authConfig))

// JSON body parsing only for our own API (never for /auth).
app.use('/api', express.json())
app.use('/api', registerRouter)
app.use('/api', bookingsRouter)

// In production, serve the built SPA and fall back to index.html for client
// routes. In dev, Vite serves the frontend and proxies /api + /auth here.
if (isProd) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url))
  const dist = path.resolve(__dirname, '..', 'dist')
  app.use(express.static(dist))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(dist, 'index.html'))
  })
}

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`)
})
