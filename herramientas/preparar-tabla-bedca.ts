import { readFileSync, writeFileSync } from 'node:fs';
import { convertirBedca, elegirIngredientes } from './convertir-bedca.ts';

// Uso: npm run preparar:bedca -- bedca_foods.csv datos/bedca.json
const [entrada, salida] = process.argv.slice(2);
if (!entrada || !salida) throw new Error('Indica el archivo CSV de BEDCA y el archivo de salida.');

const registros = elegirIngredientes(convertirBedca(readFileSync(entrada, 'utf8')));
writeFileSync(
  salida,
  // El origen va una sola vez, no en cada ingrediente.
  JSON.stringify({
    origen: 'BEDCA',
    registros: registros.map((registro) => ({ ...registro, origen: undefined })),
  }),
);
console.log(`${String(registros.length)} ingredientes`);
