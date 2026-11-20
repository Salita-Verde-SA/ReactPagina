import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Proxy del backend: el frontend llama a `/api` (relativo) tanto en dev como en preview.
const proxyApi = {
  '/api': { target: 'http://localhost:8090', changeOrigin: true },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: proxyApi },
  preview: { proxy: proxyApi },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.js',
    css: false,
  },
})
