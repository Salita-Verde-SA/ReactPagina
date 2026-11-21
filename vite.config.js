import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Proxy del backend: el frontend llama a `/api` (relativo) tanto en dev como en preview.
// Se quita el header Origin: para el navegador la llamada es same-origin (pasa por Vite),
// así el backend no la rechaza por CORS cuando se abre desde otro dispositivo de la red
// (p. ej. http://192.168.x.x:5173 desde el celular).
const proxyApi = {
  '/api': {
    target: process.env.VITE_PROXY_TARGET || 'http://localhost:8090',
    changeOrigin: true,
    configure: (proxy) => {
      proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'))
    },
  },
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
