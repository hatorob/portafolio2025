// Entorno de las pruebas e2e. DATABASE_URL viene de fuera (CI); el resto es fijo.
// Se importa desde global-setup solo por la constante; en los workers lo ejecuta Vitest (setupFiles) antes de cargar la app.
export const E2E_STORAGE_DIR = './storage-e2e';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.WEB_ORIGIN = 'http://localhost:5173';
process.env.JWT_SECRET = 'e2e-secret-e2e-secret-e2e-secret-e2e-secret';
process.env.STORAGE_DIR = E2E_STORAGE_DIR;
