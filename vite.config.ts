import tailwind from '@tailwindcss/vite'
import ssl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  root: 'web',
  // Phones only allow the microphone on https, so "npm run dev:phone" turns it on.
  plugins: [react(), tailwind(), mode === 'phone' && ssl()],
  build: { outDir: '../dist', emptyOutDir: true },
  server: {
    port: 5173,
    allowedHosts: ['.app.github.dev'],
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
}))
