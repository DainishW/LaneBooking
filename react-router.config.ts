import type { Config } from '@react-router/dev/config'

export default {
  // Server-side rendering — required so loaders/actions run on the server,
  // where Auth.js, Prisma, and Neon live.
  ssr: true,
} satisfies Config
