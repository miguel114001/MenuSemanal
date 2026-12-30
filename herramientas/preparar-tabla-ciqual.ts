import { readFileSync, writeFileSync } from 'node:fs';
import { convertirCiqual } from './convertir-ciqual.ts';
import { INGREDIENTES_CIQUAL } from './seleccion-ciqual.ts';

// Uso: npm run preparar:ciqual -- ciqual.csv datos/ciqual.json
const [entrada, salida] = process.argv.slice(2);
if (!entrada || !salida) throw new Error('Indica el archivo CSV de CIQUAL y el archivo de salida.');

const registros = convertirCiqual(readFileSync(entrada, 'utf8'), INGREDIENTES_CIQUAL);
writeFileSync(
  salida,
  // El origen va una sola vez, no en cada ingrediente.
  JSON.stringify({
    origen: 'CIQUAL',
    registros: registros.map((registro) => ({ ...registro, origen: undefined })),
  }),
);
console.log(`${String(registros.length)} ingredientes`);
