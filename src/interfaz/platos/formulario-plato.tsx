import { useId, useState, type SyntheticEvent } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import { Historial } from '../../dominio/comun/historial';
import { TIPOS_COMIDA, type TipoComida } from '../../dominio/menu/tipo-comida';
import {
  NUTRIENTES,
  ValoresNutricionales,
  type Nutriente,
} from '../../dominio/nutricion/valores-nutricionales';
import { ValoresDirectos, type Composicion } from '../../dominio/platos/composicion';
import {
  CATEGORIAS_PLATO,
  Plato,
  type CategoriaPlato,
  type DescripcionPlato,
} from '../../dominio/platos/plato';
import { Campo } from '../comun/campo';
import { escribirParaEditar, leerNumero } from '../comun/numeros';
import { Selector } from '../comun/selector';
import { TablaValores } from '../comun/tabla-valores';
import { TEXTOS } from '../comun/textos';
import { usarIntento } from '../comun/usar-intento';
import { leerReceta, lineasDe, type LineaReceta, type RecetaLeida } from './borrador-receta';
import { BuscadorIngredientes, LineasReceta } from './ingredientes-receta';
import { calcularRacion } from './usar-platos';

/** Las recetas se suelen hacer para los dos. */
const RACIONES_INICIALES = '2';

export interface PlatoEscrito {
  readonly descripcion: DescripcionPlato;
  readonly composicion: Composicion;
  /** Los ingredientes elegidos, por si alguno todavía no se ha guardado. */
  readonly alimentos: readonly Alimento[];
}

interface Propiedades {
  /** El que se edita. Sin él, se crea uno nuevo. */
  readonly plato?: Plato;
  readonly alimentos: readonly Alimento[];
  readonly servicioAlimentos: ServicioAlimentos;
  readonly alGuardar: (escrito: PlatoEscrito) => Promise<void>;
  readonly alRecuperar: (id: string) => Promise<void>;
}

export function FormularioPlato(propiedades: Propiedades) {
  const { plato, alimentos, servicioAlimentos, alGuardar, alRecuperar } = propiedades;
  const inicial = plato?.descripcion;
  const composicion = plato?.composiciones.actual;
  const receta = composicion?.tipo === 'RECETA' ? composicion : undefined;
  const directos = composicion?.tipo === 'VALORES_DIRECTOS' ? composicion.porRacion : undefined;

  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [categoria, setCategoria] = useState<CategoriaPlato | ''>(inicial?.categoria ?? '');
  const [tiposAptos, setTiposAptos] = useState<readonly TipoComida[]>(inicial?.tiposAptos ?? []);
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
  const { avisar, intentar, resultado } = usarIntento(alRecuperar);
  const idFormulario = useId();
  const { platos } = TEXTOS;
  const leida = leerReceta(lineas, raciones);

  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    const leidos = leerValores(valores);
    const tiempo = leerNumero(minutos);
    if (categoria === '' || tiposAptos.length === 0) {
      avisar(platos.faltaComida);
      return;
    }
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
      categoria,
      tiposAptos,
      minutos: tiempo ?? undefined,
      notas: notas.trim() === '' ? undefined : notas.trim(),
    };
    intentar(() =>
      alGuardar({
        descripcion,
        composicion: nueva,
        alimentos: conReceta ? (leida?.alimentos ?? []) : [],
      }),
    );
  };

  return (
    <div className="formulario">
      <form id={idFormulario} className="formulario" onSubmit={enviar}>
        <Campo etiqueta={platos.nombre} valor={nombre} alCambiar={setNombre} obligatorio />
        <Selector
          etiqueta={platos.categoria}
          valor={categoria}
          opciones={CATEGORIAS_PLATO}
          textos={TEXTOS.categorias}
          vacio={platos.eligeCategoria}
          alCambiar={setCategoria}
          obligatorio
        />
        <fieldset className="opciones">
          <legend>{platos.sirvePara}</legend>
          {TIPOS_COMIDA.map((tipo) => (
            <label key={tipo}>
              <input
                type="checkbox"
                checked={tiposAptos.includes(tipo)}
                onChange={() => {
                  // Se guardan en el orden del día, no en el que se marcan.
                  setTiposAptos((anteriores) =>
                    TIPOS_COMIDA.filter((otro) =>
                      otro === tipo ? !anteriores.includes(otro) : anteriores.includes(otro),
                    ),
                  );
                }}
              />
              {TEXTOS.comidas[tipo]}
            </label>
          ))}
        </fieldset>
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
        {conReceta ? (
          <>
            <Campo
              etiqueta={platos.raciones}
              valor={raciones}
              alCambiar={setRaciones}
              numerico
              obligatorio
            />
            {lineas.length > 0 && <LineasReceta lineas={lineas} alCambiar={setLineas} />}
          </>
        ) : (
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
              />
            ))}
          </fieldset>
        )}
      </form>
      {conReceta ? (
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
      ) : (
        <p className="tenue">{TEXTOS.alimentos.avisoVacios}</p>
      )}
      <Campo
        etiqueta={platos.minutos}
        unidad="min"
        valor={minutos}
        alCambiar={setMinutos}
        formulario={idFormulario}
      />
      <Campo etiqueta={platos.notas} valor={notas} alCambiar={setNotas} formulario={idFormulario} />
      {plato && <p className="tenue">{platos.avisoCorregir}</p>}
      {resultado}
      <button type="submit" form={idFormulario} className="boton">
        {TEXTOS.guardar}
      </button>
    </div>
  );
}

interface PropiedadesCalorias {
  readonly lineas: readonly LineaReceta[];
  readonly leida: RecetaLeida | undefined;
}

/** Se recalculan mientras se escribe, antes de guardar nada. */
function CaloriasPorRacion({ lineas, leida }: PropiedadesCalorias) {
  const { platos } = TEXTOS;
  if (lineas.length === 0) return <p className="tenue">{platos.sinIngredientes}</p>;
  if (!leida) return <p className="tenue">{platos.faltanCantidades}</p>;
  const borrador = new Plato({
    id: 'borrador',
    nombre: platos.nuevo,
    categoria: 'OTRO',
    tiposAptos: [],
    composiciones: Historial.iniciar(leida.receta),
  });
  const racion = calcularRacion(borrador, leida.alimentos);
  if (!racion) return null;
  const sinDatos = leida.alimentos
    .filter(({ id }) => racion.alimentosSinDatos.has(id))
    .map(({ nombre }) => nombre);
  return (
    <>
      <TablaValores valores={racion.valores} titulo={platos.porRacion} />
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
