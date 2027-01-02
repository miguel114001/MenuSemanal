import { describe, expect, it } from 'vitest';
import { Fecha } from '../comun/fecha';
import { Historial } from '../comun/historial';
import { ValoresNutricionales } from '../nutricion/valores-nutricionales';
import { OCULTOS } from './ocultos';
import { aplicarTablaPropia, nombreEnTablaPropia, valorPropioDe } from './tabla-propia';
import { DATOS_TABLA_PROPIA } from './tabla-propia-datos';

// 994 es la pechuga de pollo con piel; 691, un queso que solo está en BEDCA.
const ficha = {
  valoresPor100: new ValoresNutricionales({ kcal: 104, proteinas: 23, hidratos: 0, grasas: 1 }),
  origen: 'BEDCA' as const,
  cantidadPorUnidad: 150,
};
const ids = DATOS_TABLA_PROPIA.trim()
  .split('\n')
  .map((linea) => linea.split(' ')[0] ?? '');

describe('Tabla propia', () => {
  it('cambia los valores desde la semana en que se aprobó y conserva las anteriores', () => {
    const fichas = aplicarTablaPropia('bedca-994', Historial.iniciar(ficha));
    expect(fichas.vigenteEn(Fecha.desdeTexto('2026-12-27'))).toEqual(ficha);
    const nueva = fichas.vigenteEn(Fecha.desdeTexto('2026-12-28'));
    expect(nueva).toMatchObject({ origen: 'PROPIA', cantidadPorUnidad: 150 });
    expect(nueva.valoresPor100.kcal).toBe(167);
  });

  it('respeta lo que se cambie después de guardarla', () => {
    const cambiada = Historial.iniciar({ ...ficha, origen: 'PROPIA' as const });
    expect(aplicarTablaPropia('bedca-994', cambiada)).toBe(cambiada);
  });

  it('corrige el arroz integral si se guardó con el valor erróneo, pero no si se cambió', () => {
    const guardado = (kcal: number) =>
      Historial.iniciar({
        ...ficha,
        origen: 'PROPIA' as const,
        valoresPor100: new ValoresNutricionales({
          kcal,
          proteinas: 8.4,
          hidratos: 70.1,
          grasas: 1.5,
        }),
      });
    const corregido = aplicarTablaPropia('bedca-904', guardado(333));
    expect(corregido.actual.valoresPor100).toMatchObject({ kcal: 345, proteinas: 8.1 });
    expect(aplicarTablaPropia('bedca-904', corregido)).toBe(corregido);
    const aMano = guardado(350);
    expect(aplicarTablaPropia('bedca-904', aMano)).toBe(aMano);
  });

  it('no toca los que solo están en BEDCA ni los añadidos a mano', () => {
    const fichas = Historial.iniciar(ficha);
    expect(aplicarTablaPropia('bedca-691', fichas)).toBe(fichas);
    expect(valorPropioDe('994')).toBeUndefined();
  });

  it('dice qué tablas se han usado y cuánto coinciden', () => {
    expect(valorPropioDe('bedca-2660')).toMatchObject({
      confianza: 'ALTA',
      tablas: ['CIQUAL', 'USDA', 'CoFID', 'BLS'],
    });
  });

  it('no repite ingredientes ni incluye los que están ocultos', () => {
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.filter((id) => OCULTOS.has(id))).toEqual([]);
  });

  it('no tiene valores imposibles', () => {
    const imposibles = ids.filter((id) => {
      const { proteinas, hidratos, grasas, kcal } = valorPropioDe(id)?.valores ?? {};
      const suma = (proteinas ?? 0) + (hidratos ?? 0) + (grasas ?? 0);
      return !(suma <= 101.5 && Number(kcal) <= 902);
    });
    expect(imposibles).toEqual([]);
  });

  it('indica que el romero es seco', () => {
    expect(nombreEnTablaPropia('bedca-2586', 'Romero')).toBe('Romero, seco');
    expect(nombreEnTablaPropia('bedca-994', 'Pollo')).toBe('Pollo');
  });
});
