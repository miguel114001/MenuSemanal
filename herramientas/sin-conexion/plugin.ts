import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

/** Añade a la web generada `trabajador.js`, con la lista de archivos que debe guardar. */
export function sinConexion(): Plugin {
  return {
    name: 'sin-conexion',
    apply: 'build',
    enforce: 'post',
    generateBundle(_opciones, generados) {
      const archivos = Object.keys(generados)
        .filter((nombre) => /\.(js|css)$/.test(nombre))
        .sort();
      // Cambia con cualquier cambio de la web, incluida la página, que no lleva la versión en el nombre.
      const pagina = generados['index.html'];
      const version = createHash('sha256')
        .update(JSON.stringify([archivos, pagina?.type === 'asset' ? pagina.source : '']))
        .digest('hex')
        .slice(0, 12);
      const plantilla = readFileSync(new URL('trabajador.js', import.meta.url), 'utf8');
      this.emitFile({
        type: 'asset',
        fileName: 'trabajador.js',
        source: plantilla.replace('__DATOS__', () => JSON.stringify({ version, archivos })),
      });
    },
  };
}
