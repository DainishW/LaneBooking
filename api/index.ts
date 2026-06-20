// Vercel serverless entry point. Vercel treats any file under /api as a Node
// function; an Express app is itself a (req, res) handler, so we export it
// directly. The vercel.json rewrites send /api/* and /auth/* here.
import app from '../server/app'

export default app
