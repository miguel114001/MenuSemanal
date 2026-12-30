import type { CargadorTablas, FuenteAlimentos } from '../../dominio/alimentos/fuente-alimentos';
import type { Persona } from '../../dominio/hogar/hogar';
import { CargarTabla } from '../catalogo/cargar-tabla';
import { TEXTOS } from '../comun/textos';
import { NombresPersonas } from './nombres-personas';

interface Propiedades {
  readonly nombre: string;
  readonly personas: readonly Persona[];
  readonly alGuardarNombres: (nombres: ReadonlyMap<string, string>) => Promise<void>;
  readonly fuentes: readonly FuenteAlimentos[];
  readonly cargadorTablas: CargadorTablas;
  readonly alSalir: () => void;
}

export function PantallaMas(propiedades: Propiedades) {
  const { nombre, personas, alGuardarNombres, fuentes, cargadorTablas, alSalir } = propiedades;
  return (
    <>
      <h1>{TEXTOS.mas.titulo}</h1>
      <section className="tarjeta">
        <h2>{TEXTOS.mas.cuenta}</h2>
        <p>{TEXTOS.mas.dentroComo(nombre)}</p>
        <button type="button" className="boton secundario" onClick={alSalir}>
          {TEXTOS.salir}
        </button>
      </section>
      <NombresPersonas personas={personas} alGuardar={alGuardarNombres} />
      <CargarTabla fuentes={fuentes} cargador={cargadorTablas} />
    </>
  );
}
