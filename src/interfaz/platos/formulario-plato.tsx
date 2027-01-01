import { useId, useState, type SyntheticEvent } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import { Historial } from '../../dominio/comun/historial';
import {
  NUTRIENTES,
  ValoresNutricionales,
  type Nutriente,
} from '../../dominio/nutricion/valores-nutricionales';
import { ValoresDirectos, type Composicion } from '../../dominio/platos/composicion';
import { Plato, type DescripcionPlato } from '../../dominio/platos/plato';
import { Campo } from '../comun/campo';
import { escribirGramos, escribirKcal, escribirParaEditar, leerNumero } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';
import { usarIntento } from '../comun/usar-intento';
import { ElegirGrupo } from '../grupos/elegir-grupo';
import { existenteDe, usarGrupos } from '../grupos/usar-grupos';
import { leerReceta, lineasDe, type LineaReceta, type RecetaLeida } from './borrador-receta';
import { BuscadorIngredientes, LineasReceta } from './ingredientes-receta';
import { calcularRacion } from './usar-platos';

/** Las recetas se suelen hacer para los dos. */
const RACIONES_INICIALES = '2';
/** Distingue cuál de los dos botones de guardar se ha pulsado. */
const COMO_NUEVO = 'COMO_NUEVO';

export interface PlatoEscrito {
  readonly descripcion: DescripcionPlato;
  readonly composicion: Composicion;
  /** Los ingredientes elegidos, por si alguno todavía no se ha guardado. */
  readonly alimentos: readonly Alimento[];
}

interface Propiedades {
  /** El que se edita. Sin él, se crea uno nuevo. */
  readonly plato?: Plato;
  /** Para uno nuevo que empieza igual que otro. */
  readonly copiaDe?: Plato;
  /** Para uno nuevo, lo que se estaba buscando. */
  readonly nombreInicial?: string;
  readonly textoGuardar?: string;
  readonly alimentos: readonly Alimento[];
  readonly servicioAlimentos: ServicioAlimentos;
  readonly servicioCategorias: ServicioGrupos;
  readonly alGuardar: (escrito: PlatoEscrito) => Promise<void>;
  /** Si está, al editar también se puede dejar el original como estaba y crear otro. */
  readonly alGuardarComoNuevo?: (escrito: PlatoEscrito) => Promise<void>;
  readonly alRecuperar: (id: string) => Promise<void>;
}

export function FormularioPlato(propiedades: Propiedades) {
  const { plato, copiaDe, nombreInicial = '', textoGuardar = TEXTOS.guardar } = propiedades;
  const { alimentos, servicioAlimentos, servicioCategorias } = propiedades;
  const { alGuardar, alGuardarComoNuevo, alRecuperar } = propiedades;
  const partida = plato ?? copiaDe;
  const inicial = partida?.descripcion;
  const composicion = partida?.composiciones.actual;
  const receta = composicion?.tipo === 'RECETA' ? composicion : undefined;
  const directos = composicion?.tipo === 'VALORES_DIRECTOS' ? composicion.porRacion : undefined;

  const [nombre, setNombre] = useState(inicial?.nombre ?? nombreInicial);
  const [categoria, setCategoria] = useState(inicial?.categoria);
  const [minutos, setMinutos] = useState(escribirParaEditar(inicial?.minutos));
  const [notas, setNotas] = useState(inicial?.notas ?? '');
  const [conReceta, setConReceta] = useState(directos === undefined);
  const [raciones, setRaciones] = useState(
    receta ? escribirParaEditar(receta.raciones) : RACIONES_INICIALES,
  );
  const [lineas, setLineas] = useState<readonly LineaReceta[]>(() =>
    receta ? lineasDe(receta, alimentos) : [],
  );
  const [valores, setValores] = useState<Record<Nutriente, string>>({
    kcal: escribirParaEditar(directos?.kcal),
    proteinas: escribirParaEditar(directos?.proteinas),
    hidratos: escribirParaEditar(directos?.hidratos),
    grasas: escribirParaEditar(directos?.grasas),
  });
  const { grupos: categorias } = usarGrupos(servicioCategorias);
  const { avisar, intentar, resultado } = usarIntento(alRecuperar, [
    nombre,
    categoria,
    minutos,
    notas,
    conReceta,
    raciones,
    valores,
    lineas.map(({ alimento, cantidad, medida, pesoUnidad }) => [
      alimento.id,
      cantidad,
      medida,
      pesoUnidad,
    ]),
  ]);
  const idFormulario = useId();
  const { platos } = TEXTOS;
  const leida = leerReceta(lineas, raciones);

  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    const pulsado = evento.nativeEvent instanceof SubmitEvent && evento.nativeEvent.submitter;
    const comoNuevo = pulsado instanceof HTMLButtonElement && pulsado.value === COMO_NUEVO;
    const guardar = (comoNuevo && alGuardarComoNuevo) || alGuardar;
    const leidos = leerValores(valores);
    const tiempo = leerNumero(minutos);
    if (tiempo === undefined || tiempo === 0) {
      avisar(TEXTOS.numeroMayorQueCero);
      return;
    }
    if (conReceta ? !leida : !leidos) {
      avisar(conReceta ? platos.revisaCantidades : TEXTOS.numeroNoValido);
      return;
    }
    const nueva = conReceta ? leida?.receta : leidos && new ValoresDirectos(leidos);
    if (!nueva) return;
    const descripcion = {
      nombre,
      // Si su categoría se ha eliminado, al guardar se queda sin ninguna.
      categoria: categorias ? existenteDe(categorias, categoria) : categoria,
      minutos: tiempo ?? undefined,
      notas: notas.trim() === '' ? undefined : notas.trim(),
    };
    intentar(() =>
      guardar({
        descripcion,
        composicion: nueva,
        alimentos: conReceta ? (leida?.alimentos ?? []) : [],
      }),
    );
  };

  return (
    <div className="formulario">
      <form id={idFormulario} className="formulario" onSubmit={enviar}>
        <Campo
          etiqueta={platos.nombre}
          valor={nombre}
          alCambiar={setNombre}
          obligatorio
          {...(copiaDe && { ayuda: platos.cambiaNombre })}
        />
        {conReceta && (
          <>
            <label className="raciones">
              <span>{platos.ingredientesPara}</span>
              <input
                value={raciones}
                required
                inputMode="decimal"
                autoComplete="off"
                aria-label={platos.raciones}
                onChange={(evento) => {
                  setRaciones(evento.target.value);
                }}
              />
              <span>{TEXTOS.semana.raciones}</span>
            </label>
            {lineas.length > 0 && <LineasReceta lineas={lineas} alCambiar={setLineas} />}
          </>
        )}
      </form>
      {conReceta && (
        <>
          <BuscadorIngredientes
            servicio={servicioAlimentos}
            alElegir={(nueva) => {
              // Un alimento no se repite: si ya está, se cambia su cantidad en la lista.
              setLineas((anteriores) =>
                anteriores.some(({ alimento }) => alimento.id === nueva.alimento.id)
                  ? anteriores
                  : [...anteriores, nueva],
              );
            }}
          />
          <CaloriasPorRacion lineas={lineas} leida={leida} />
        </>
      )}
      {/* Se abre sola si el plato tiene ahí sus calorías. */}
      <details className="mas-opciones" open={directos !== undefined}>
        <summary>
          <strong>{platos.masOpciones}</strong>
          <span className="tenue">{platos.cualesOpciones}</span>
        </summary>
        <div className="formulario">
          <ElegirGrupo
            textos={TEXTOS.categorias}
            grupos={categorias ?? []}
            servicio={servicioCategorias}
            valor={categoria}
            alCambiar={setCategoria}
          />
          <fieldset className="opciones">
            <legend>{platos.calorias}</legend>
            {[true, false].map((opcion) => (
              <label key={String(opcion)}>
                <input
                  type="radio"
                  name="calorias"
                  checked={conReceta === opcion}
                  onChange={() => {
                    setConReceta(opcion);
                  }}
                />
                {opcion ? platos.conReceta : platos.conValores}
              </label>
            ))}
          </fieldset>
          {!conReceta && (
            <>
              <fieldset className="nutrientes">
                <legend>{platos.ayudaValores}</legend>
                {NUTRIENTES.map((nutriente) => (
                  <Campo
                    key={nutriente}
                    etiqueta={TEXTOS.alimentos.nutrientes[nutriente]}
                    unidad={nutriente === 'kcal' ? 'kcal' : 'g'}
                    valor={valores[nutriente]}
                    alCambiar={(valor) => {
                      setValores((anteriores) => ({ ...anteriores, [nutriente]: valor }));
                    }}
                    formulario={idFormulario}
                  />
                ))}
              </fieldset>
              <p className="tenue">{TEXTOS.alimentos.avisoVacios}</p>
            </>
          )}
          <Campo
            etiqueta={platos.minutos}
            unidad="min"
            valor={minutos}
            alCambiar={setMinutos}
            formulario={idFormulario}
          />
          <Campo
            etiqueta={platos.notas}
            valor={notas}
            alCambiar={setNotas}
            formulario={idFormulario}
          />
        </div>
      </details>
      {plato && <p className="tenue">{platos.avisoCorregir}</p>}
      <div className="guardar">
        {resultado}
        <button type="submit" form={idFormulario} className="boton">
          {textoGuardar}
        </button>
      </div>
      {alGuardarComoNuevo && (
        <>
          <button type="submit" form={idFormulario} className="boton secundario" value={COMO_NUEVO}>
            {platos.guardarComoNuevo}
          </button>
          <p className="tenue">{platos.ayudaComoNuevo}</p>
        </>
      )}
    </div>
  );
}

interface PropiedadesCalorias {
  readonly lineas: readonly LineaReceta[];
  readonly leida: RecetaLeida | undefined;
  /** Lo que se lee mientras falta algún número. */
  readonly faltan?: string;
}

/** Se recalculan mientras se escribe, antes de guardar nada. */
export function CaloriasPorRacion({
  lineas,
  leida,
  faltan = TEXTOS.platos.faltanCantidades,
}: PropiedadesCalorias) {
  const { platos } = TEXTOS;
  if (lineas.length === 0) return <p className="tenue">{platos.sinIngredientes}</p>;
  if (!leida) return <p className="tenue">{faltan}</p>;
  const borrador = new Plato({
    id: 'borrador',
    nombre: platos.nuevo,
    composiciones: Historial.iniciar(leida.receta),
  });
  const racion = calcularRacion(borrador, leida.alimentos);
  if (!racion) return null;
  const sinDatos = leida.alimentos
    .filter(({ id }) => racion.alimentosSinDatos.has(id))
    .map(({ nombre }) => nombre);
  return (
    <>
      <div className="resumen">
        <strong>
          {escribirKcal(racion.valores.kcal)} {platos.porRacion}
        </strong>
        <span className="tenue">
          {TEXTOS.alimentos.macros(
            escribirGramos(racion.valores.proteinas),
            escribirGramos(racion.valores.hidratos),
            escribirGramos(racion.valores.grasas),
          )}
        </span>
      </div>
      {sinDatos.length > 0 && <p className="tenue">{platos.sinDatosDe(sinDatos)}</p>}
    </>
  );
}

function leerValores(
  textos: Readonly<Record<Nutriente, string>>,
): ValoresNutricionales | undefined {
  const [kcal, proteinas, hidratos, grasas] = NUTRIENTES.map((uno) => leerNumero(textos[uno]));
  if (
    kcal === undefined ||
    proteinas === undefined ||
    hidratos === undefined ||
    grasas === undefined
  ) {
    return undefined;
  }
  return new ValoresNutricionales({ kcal, proteinas, hidratos, grasas });
}
