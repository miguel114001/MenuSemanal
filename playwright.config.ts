import { defineConfig, devices } from '@playwright/test';

const DIRECCION = 'http://127.0.0.1:4174/MenuSemanal/';

export default defineConfig({
  testDir: 'pruebas/navegador',
  forbidOnly: true,
  use: { baseURL: DIRECCION, locale: 'es-ES' },
  projects: [
    { name: 'movil', use: devices['Pixel 7'] },
    { name: 'ordenador', use: devices['Desktop Chrome'] },
  ],
  webServer: {
    command: 'npx vite --host 127.0.0.1 --port 4174 --strictPort',
    url: DIRECCION,
  },
});
