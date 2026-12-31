import type { CargadorTablas, FuenteAlimentos } from '../../dominio/alimentos/fuente-alimentos';
import type { CreadorCopias } from '../../dominio/copia/copia-seguridad';
import type { Persona } from '../../dominio/hogar/hogar';
import { CargarTabla } from '../catalogo/cargar-tabla';
import { Segmentos } from '../comun/segmentos';
import { elegirTema, usarTema } from '../comun/tema';
import { TEXTOS } from '../comun/textos';
import { CopiaDeSeguridad } from './copia-de-seguridad';
import { NombresPersonas } from './nombres-personas';

interface Propiedades {
  readonly nombre: string;
  readonly personas: readonly Persona[];
  readonly alGuardarNombres: (nombres: ReadonlyMap<string, string>) => Promise<void>;
  readonly fuentes: readonly FuenteAlimentos[];
  readonly cargadorTablas: CargadorTablas;
  readonly creadorCopias: CreadorCopias;
  readonly alSalir: () => void;
}

export function PantallaMas(propiedades: Propiedades) {
  const { nombre, personas, alGuardarNombres, fuentes, cargadorTablas, creadorCopias, alSalir } =
    propiedades;
  const tema = usarTema();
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
      <section className="tarjeta formulario">
        <h2>{TEXTOS.mas.aspecto}</h2>
        <Segmentos
          etiqueta={TEXTOS.mas.aspecto}
          opciones={[
            { valor: 'claro', texto: TEXTOS.mas.temas.claro },
            { valor: 'oscuro', texto: TEXTOS.mas.temas.oscuro },
          ]}
          valor={tema}
          alCambiar={elegirTema}
        />
        <p className="tenue">{TEXTOS.mas.aspectoExplicacion}</p>
      </section>
      <CopiaDeSeguridad creador={creadorCopias} />
      <CargarTabla fuentes={fuentes} cargador={cargadorTablas} />
    </>
  );
}
