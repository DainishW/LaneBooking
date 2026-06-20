import app from './app'

// Local dev / standalone production server. (On Vercel, api/index.ts is used
// instead and there is no long-running listener.)
const port = Number(process.env.PORT ?? 3000)

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`)
})
