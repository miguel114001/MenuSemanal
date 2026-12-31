import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

/** Impide que los archivos de una capa importen las capas y librerías indicadas. */
function limitarCapa(capa, prohibidas, librerias = []) {
  return {
    files: [`src/${capa}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: prohibidas.flatMap((otra) => [`**/${otra}`, `**/${otra}/**`]),
              message: `La capa ${capa} no puede usar esta otra capa.`,
            },
            ...(librerias.length > 0
              ? [{ group: librerias, message: `La capa ${capa} no puede usar esta librería.` }]
              : []),
          ],
        },
      ],
    },
  };
}

const LIBRERIAS_EXTERNAS = [
  'react',
  'react/*',
  'react-dom',
  'react-dom/*',
  'firebase',
  'firebase/*',
];

export default defineConfig(
  globalIgnores(['node_modules', 'dist', 'coverage']),
  js.configs.recommended,
  {
    files: ['{src,herramientas,pruebas}/**/*.{ts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: { '@typescript-eslint/switch-exhaustiveness-check': 'error' },
  },
  {
    files: ['herramientas/sin-conexion/trabajador.js'],
    languageOptions: {
      globals: Object.fromEntries(
        ['__DATOS__', 'self', 'caches', 'fetch', 'Request', 'URL', 'AbortSignal'].map((nombre) => [
          nombre,
          'readonly',
        ]),
      ),
    },
  },
  limitarCapa('dominio', ['aplicacion', 'infraestructura', 'interfaz'], LIBRERIAS_EXTERNAS),
  limitarCapa('aplicacion', ['infraestructura', 'interfaz'], LIBRERIAS_EXTERNAS),
  // Las pruebas de los servicios usan los repositorios en memoria.
  { files: ['src/aplicacion/**/*.test.ts'], rules: { 'no-restricted-imports': 'off' } },
  limitarCapa('infraestructura', ['aplicacion', 'interfaz']),
  limitarCapa('interfaz', ['infraestructura']),
  prettier,
);
