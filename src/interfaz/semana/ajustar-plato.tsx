import { useState, type SyntheticEvent } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import { sonIguales, type Receta } from '../../dominio/platos/composicion';
import { escribirCantidad } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';
import { usarIntento } from '../comun/usar-intento';
import { leerReceta, lineasDe, type LineaReceta } from '../platos/borrador-receta';
import { CaloriasPorRacion } from '../platos/formulario-plato';
import { BuscadorIngredientes, LineasReceta } from '../platos/ingredientes-receta';

/** Aquí se escriben las cantidades de una ración, porque cada persona ya tiene las suyas. */
const UNA_RACION = '1';

interface Propiedades {
  /** La receta del plato que vale en la fecha de la comida. */
  readonly receta: Receta;
  readonly ajuste: Receta | undefined;
  readonly alimentos: readonly Alimento[];
  readonly servicioAlimentos: ServicioAlimentos;
  /** Sin ajuste, vuelve a la receta del plato. */
  readonly alGuardar: (ajuste: Receta | undefined, usados: readonly Alimento[]) => Promise<void>;
}

/** Los ingredientes de un plato solo en una comida. */
export function AjustarPlato(propiedades: Propiedades) {
  const { receta, ajuste, alimentos, servicioAlimentos, alGuardar } = propiedades;
  const delPlato = receta.porRacion();
  const [lineas, setLineas] = useState<readonly LineaReceta[]>(() =>
    lineasDe(ajuste ?? delPlato, alimentos),
  );
  const { avisar, intentar, resultado } = usarIntento(
    () => Promise.resolve(),
    lineas.map(({ alimento, cantidad, medida, pesoUnidad }) => [
      alimento.id,
      cantidad,
      medida,
      pesoUnidad,
    ]),
  );
  const textos = TEXTOS.semana.ajuste;
  const leida = leerReceta(lineas, UNA_RACION);

  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    if (lineas.length === 0) {
      avisar(textos.sinIngredientes);
      return;
    }
    if (!leida) {
      avisar(textos.revisa);
      return;
    }
    // Si queda igual que el plato, no hace falta ajustar nada.
    const nuevo = sonIguales(leida.receta, delPlato) ? undefined : leida.receta;
    intentar(() => alGuardar(nuevo, leida.alimentos));
  };
  const notaDe = ({ alimento, cantidad, medida }: LineaReceta) => {
    const original = delPlato.ingredientes.find(({ alimentoId }) => alimentoId === alimento.id);
    if (!original) return textos.soloAqui;
    const [igual] = lineasDe(delPlato, [alimento]);
    if (igual?.cantidad === cantidad && igual.medida === medida) return undefined;
    return textos.enElPlato(escribirCantidad(original.cantidad, original.medida, alimento.unidad));
  };

  return (
    <div className="formulario">
      <p className="tenue">{textos.explicacion}</p>
      <h3>{textos.cantidades}</h3>
      {lineas.length > 0 && <LineasReceta lineas={lineas} alCambiar={setLineas} notaDe={notaDe} />}
      <BuscadorIngredientes
        servicio={servicioAlimentos}
        alElegir={(nueva) => {
          setLineas((anteriores) =>
            anteriores.some(({ alimento }) => alimento.id === nueva.alimento.id)
              ? anteriores
              : [...anteriores, nueva],
          );
        }}
      />
      {lineas.length > 0 && (
        <CaloriasPorRacion lineas={lineas} leida={leida} faltan={textos.faltanCantidades} />
      )}
      <form className="guardar" onSubmit={enviar}>
        {resultado}
        <button type="submit" className="boton">
          {textos.guardar}
        </button>
      </form>
      {ajuste && (
        <button
          type="button"
          className="boton secundario"
          onClick={() => {
            intentar(() => alGuardar(undefined, []));
          }}
        >
          {textos.volver}
        </button>
      )}
    </div>
  );
}
