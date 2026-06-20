// Loads .env into process.env using Node's built-in loader (no dependency).
// Imported first (before auth/prisma) so AUTH_SECRET and DATABASE_URL are set
// by the time those modules read them.
try {
  process.loadEnvFile()
} catch {
  // No .env file — rely on env vars already present in the environment.
}
