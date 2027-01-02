import type { Persona } from '../../dominio/hogar/hogar';
import { HuecoComida } from '../../dominio/menu/hueco-comida';
import type { MenuDia } from '../../dominio/menu/menu-semanal';
import type { TipoComida } from '../../dominio/menu/tipo-comida';
import { ACEITE } from '../../dominio/sugerencias/ingredientes';
import type { Opcion } from '../../dominio/sugerencias/opciones';
import { escribirKcal } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';
import type { Consulta } from '../semana/usar-semana';

interface Propiedades {
  readonly tipo: TipoComida;
  readonly fecha: MenuDia['fecha'];
  readonly opciones: readonly Opcion[];
  readonly visibles: readonly Persona[];
  readonly consulta: Consulta;
  readonly alElegir: (opcionId: string) => void;
}

/** Lo que se podría comer en lugar de lo que hay o de lo que se propone. */
export function OtrasOpciones(propiedades: Propiedades) {
  const { tipo, fecha, opciones, visibles, consulta, alElegir } = propiedades;
  const { relleno } = TEXTOS.sugerencias;
  const escribirKcalDe = ({ selecciones }: Opcion) =>
    visibles
      .flatMap(({ id, nombre }) => {
        if (!selecciones.some((una) => una.racionDe(id))) return [];
        const hueco = new HuecoComida(fecha, tipo, selecciones);
        const total = consulta.calcular((una) => una.deComida(hueco, id));
        const kcal = escribirKcal(total?.valores.kcal ?? null);
        return [visibles.length > 1 ? relleno.deQuien(nombre, kcal) : kcal];
      })
      .join(' · ');
  return (
    <details className="otras-opciones">
      <summary aria-label={relleno.otrasPara(TEXTOS.sugerencias.ajuste.comidas[tipo])}>
        {relleno.otras}
      </summary>
      <p className="tenue">{relleno.alElegir}</p>
      <ul className="lista">
        {opciones.map((opcion) => (
          <li key={opcion.id}>
            <button
              type="button"
              className="fila"
              onClick={() => {
                alElegir(opcion.id);
              }}
            >
              <span>
                <strong>{nombreDeOpcion(opcion, consulta)}</strong>
                <small className="tenue">{escribirKcalDe(opcion)}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

function nombreDeOpcion({ selecciones }: Opcion, consulta: Consulta): string {
  return selecciones
    .filter(({ contenido }) => contenido.tipo === 'PLATO' || contenido.alimentoId !== ACEITE.id)
    .map(({ contenido }) => consulta.nombreDe(contenido))
    .join(' + ');
}
