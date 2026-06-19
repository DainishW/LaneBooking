import type { Config } from '@react-router/dev/config'
import { vercelPreset } from '@vercel/react-router/vite'

export default {
  // Server-side rendering — required so loaders/actions run on the server,
  // where Auth.js, Prisma, and Neon live.
  ssr: true,
  // Emits a Vercel Build Output API bundle when building on Vercel.
  presets: [vercelPreset()],
} satisfies Config
