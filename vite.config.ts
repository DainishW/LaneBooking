import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// In dev the SPA runs on :5173 and the Express API/Auth.js server on :3000.
// Proxy /api and /auth to the backend so the browser sees a single origin
// (cookies and Auth.js redirect URLs just work). changeOrigin:false keeps the
// localhost:5173 Host header so Auth.js builds correct callback URLs.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: false },
      '/auth': { target: 'http://localhost:3000', changeOrigin: false },
    },
  },
})
