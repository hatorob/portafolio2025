import { defineConfig } from 'vitest/config';

// Pruebas de integración contra una PostgreSQL real (en CI, el servicio postgres del workflow).
// Se ejecutan con `pnpm test:e2e` y exigen DATABASE_URL apuntando a una base cuyo nombre termine en _e2e.
export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.e2e-spec.ts'],
    globalSetup: ['test/global-setup.ts'],
    setupFiles: ['test/setup-env.ts'],
    // Comparten una sola base: un archivo a la vez.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
