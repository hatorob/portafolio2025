import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Con VITE_DATA_SOURCE=graphql, el frontend llama a rutas relativas (/api/...): la API y la web comparten origen, así
  // la cookie de sesión (Secure, SameSite=Strict, solo /api/auth) funciona sin CORS. En desarrollo, Vite hace de proxy.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    server: { proxy: { '/api': { target: env.VITE_DEV_API ?? 'http://localhost:3000', changeOrigin: true } } },
    // Pruebas de la lógica (cliente de la API, repositorios): sin navegador, con fetch simulado.
    test: { include: ['core/**/*.test.ts', 'src/**/*.test.{ts,tsx}'], environment: 'node' },
  }
})
