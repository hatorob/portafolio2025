import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // Arranque y cableado de módulos (se ejercitan en los e2e) y código generado.
      exclude: ['src/**/*.spec.ts', 'src/generated/**', 'src/main.ts', 'src/**/*.module.ts', 'src/scripts/seed.ts'],
      reporter: ['text-summary', 'text'],
      // Medido: 88 / 81 / 79 / 86. Piso un poco por debajo; subirlo cuando suba lo medido, nunca bajarlo para que pase.
      thresholds: { statements: 82, branches: 75, functions: 72, lines: 80 },
    },
  },
});
