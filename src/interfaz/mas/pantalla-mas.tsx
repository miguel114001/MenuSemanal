import type { CargadorTablas, FuenteAlimentos } from '../../dominio/alimentos/fuente-alimentos';
import { CargarTabla } from '../catalogo/cargar-tabla';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  readonly nombre: string;
  readonly fuentes: readonly FuenteAlimentos[];
  readonly cargadorTablas: CargadorTablas;
  readonly alSalir: () => void;
}

export function PantallaMas({ nombre, fuentes, cargadorTablas, alSalir }: Propiedades) {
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
      <CargarTabla fuentes={fuentes} cargador={cargadorTablas} />
    </>
  );
}
