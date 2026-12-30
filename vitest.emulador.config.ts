import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['pruebas/**/*.emulador.test.ts'], fileParallelism: false },
});
