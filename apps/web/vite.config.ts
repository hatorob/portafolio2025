import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Pruebas de la lógica (cliente de la API, repositorios): sin navegador, con fetch simulado.
  test: { include: ['core/**/*.test.ts', 'src/**/*.test.ts'], environment: 'node' },
})
