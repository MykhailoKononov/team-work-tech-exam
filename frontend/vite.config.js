import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The FastAPI backend (backend/) listens on port 8000. Proxying /api through Vite
// means the browser talks to one origin, so CORS and the dev port don't matter.
const backend = process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:8000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': backend },
  },
  preview: {
    proxy: { '/api': backend },
  },
})
