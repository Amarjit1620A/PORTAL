import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import path from 'path'
import { fileURLToPath } from 'url'
import { attachPortalMiddlewares } from './server/authApi.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// https://vite.dev/config/
export default defineConfig({
  server: {
    host: true
  },
  plugins: [
    react(),
    {
      name: 'portal-backend-api',
      configureServer(server) {
        attachPortalMiddlewares(server, __dirname)
      },
      configurePreviewServer(server) {
        attachPortalMiddlewares(server, __dirname)
      }
    }
  ],
})
