import { defineConfig, devices } from '@playwright/test';

const DIRECCION = 'http://127.0.0.1:4174/MenuSemanal/';
/** La web generada, como la que se publica. */
export const DIRECCION_GENERADA = 'http://127.0.0.1:4175/MenuSemanal/';

export default defineConfig({
  testDir: 'pruebas/navegador',
  forbidOnly: true,
  use: { baseURL: DIRECCION, locale: 'es-ES' },
  projects: [
    { name: 'movil', use: devices['Pixel 7'] },
    { name: 'ordenador', use: devices['Desktop Chrome'] },
  ],
  webServer: [
    { command: 'npx vite --host 127.0.0.1 --port 4174 --strictPort', url: DIRECCION },
    {
      // La web generada, porque solo ella se guarda en el dispositivo.
      command: 'npx vite build && npx vite preview --host 127.0.0.1 --port 4175 --strictPort',
      url: DIRECCION_GENERADA,
    },
  ],
});
