import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { sinConexion } from './herramientas/sin-conexion/plugin.ts';

export default defineConfig({
  // GitHub Pages publica la web en una carpeta con el nombre del repositorio.
  base: '/MenuSemanal/',
  plugins: [react(), sinConexion()],
});
