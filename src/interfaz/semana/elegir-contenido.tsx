import { Copy, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { alimentoDe, type ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { ServicioPlatos } from '../../aplicacion/servicio-platos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import { filtrarPorNombre } from '../../dominio/alimentos/fuente-alimentos';
import { claveDeNombre } from '../../dominio/comun/nombre';
import type { Contenido } from '../../dominio/menu/seleccion';
import type { Plato } from '../../dominio/platos/plato';
import { usarBusqueda } from '../alimentos/usar-alimentos';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { escribirKcal } from '../comun/numeros';
import { Panel } from '../comun/panel';
import { Selector } from '../comun/selector';
import { TEXTOS } from '../comun/textos';
import { opcionesDe } from '../grupos/elegir-grupo';
import { existenteDe, usarGrupos } from '../grupos/usar-grupos';
import { leerReceta, lineaNueva, type LineaReceta } from '../platos/borrador-receta';
import { FormularioPlato } from '../platos/formulario-plato';
import { LineasReceta } from '../platos/ingredientes-receta';
import type { PlatoCalculado } from '../platos/usar-platos';

const MAXIMO_INGREDIENTES = 8;
const SIN_CATEGORIA = 'SIN_CATEGORIA';

interface Propiedades {
  readonly titulo: string;
  /** Lleva al buscador al aparecer, por si queda fuera de la vista. */
  readonly enfocar: boolean;
  readonly platos: readonly PlatoCalculado[];
  /** En cuántas comidas recientes está cada plato. */
  readonly usos: ReadonlyMap<string, number>;
  readonly alimentos: readonly Alimento[];
  readonly servicioPlatos: ServicioPlatos;
  readonly servicioAlimentos: ServicioAlimentos;
  readonly servicioCategorias: ServicioGrupos;
  /** El botón que guarda un plato nuevo y lo pone en la comida. */
  readonly textoGuardar: string;
  readonly alElegir: (contenido: Contenido, nombre: string, cantidad?: number) => void;
}

/** Busca a la vez en los platos y en los ingredientes. */
export function ElegirContenido(propiedades: Propiedades) {
  const { titulo, enfocar, platos, alimentos, servicioPlatos, servicioAlimentos } = propiedades;
  const { servicioCategorias, textoGuardar, alElegir } = propiedades;
  const categorias = usarGrupos(servicioCategorias).grupos ?? [];
  const buscador = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState('');
  const [categoria, setCategoria] = useState('');
  const [linea, setLinea] = useState<LineaReceta>();
  /** El plato nuevo que se está creando, y de cuál parte si es una copia. */
  const [creando, setCreando] = useState<{ readonly copiaDe?: Plato }>();
  const { encontrados, error } = usarBusqueda(servicioAlimentos, texto, undefined);
  // Los de cuando se abrió, para que la lista no se mueva al añadir.
  const [usos] = useState(propiedades.usos);
  const { semana } = TEXTOS;

  useEffect(() => {
    if (!enfocar) return;
    // El panel, si se está abriendo ahora, enfoca lo que tenga este atributo.
    buscador.current?.setAttribute('autofocus', '');
    buscador.current?.focus();
  }, [enfocar]);

  const elegir = (contenido: Contenido, nombre: string, cantidad?: number) => {
    setTexto('');
    setLinea(undefined);
    setCreando(undefined);
    alElegir(contenido, nombre, cantidad);
  };
  if (linea) {
    return (
      <CantidadIngrediente
        linea={linea}
        servicio={servicioAlimentos}
        alCambiar={setLinea}
        alAnadir={elegir}
      />
    );
  }

  const usosDe = ({ plato }: PlatoCalculado) => usos.get(plato.id) ?? 0;
  const esDeLaCategoria = ({ plato }: PlatoCalculado) =>
    categoria === '' ||
    (existenteDe(categorias, plato.descripcion.categoria) ?? SIN_CATEGORIA) === categoria;
  const deLaCategoria = platos
    .filter(esDeLaCategoria)
    .map((uno) => ({ ...uno, nombre: uno.plato.nombre, favorito: uno.plato.favorito }))
    .sort(
      (uno, otro) => Number(otro.favorito) - Number(uno.favorito) || usosDe(otro) - usosDe(uno),
    );
  const hayFavoritos = deLaCategoria.some(({ favorito }) => favorito);
  const hayUsos = deLaCategoria.some((uno) => usosDe(uno) > 0);
  const visibles = texto.trim() === '' ? deLaCategoria : filtrarPorNombre(deLaCategoria, texto);
  const clave = claveDeNombre(texto);
  const yaExiste = visibles.some(({ nombre }) => claveDeNombre(nombre) === clave);
  return (
    <section className="elegir" aria-label={titulo}>
      <h3>{titulo}</h3>
      <label className="buscador">
        <Search aria-hidden />
        <input
          ref={buscador}
          type="search"
          value={texto}
          placeholder={semana.buscar}
          aria-label={semana.buscar}
          onChange={(evento) => {
            setTexto(evento.target.value);
          }}
        />
      </label>
      {error !== undefined && <p role="alert">{mensajeDeError(error)}</p>}
      <div className="cabecera">
        <span className="tenue">{texto.trim() === '' && textoDelOrden(hayFavoritos, hayUsos)}</span>
        <Selector
          etiqueta={TEXTOS.categorias.una}
          valor={categoria}
          {...opcionesDe([
            ...categorias,
            { id: SIN_CATEGORIA, nombre: TEXTOS.categorias.sinGrupo },
          ])}
          vacio={TEXTOS.platos.todas}
          alCambiar={setCategoria}
        />
      </div>
      {visibles.length === 0 && (
        <p className="tenue">{platos.length === 0 ? semana.sinPlatos : semana.ningunPlato}</p>
      )}
      {visibles.length > 0 && (
        <ul className="lista" aria-label={TEXTOS.platos.titulo}>
          {visibles.map(({ plato, racion }) => (
            <Opcion
              key={plato.id}
              nombre={plato.nombre}
              kcal={racion?.valores.kcal ?? null}
              por={TEXTOS.platos.porRacion}
              alElegir={() => {
                elegir({ tipo: 'PLATO', platoId: plato.id }, plato.nombre);
              }}
            >
              <button
                type="button"
                className="boton-icono"
                aria-label={semana.duplicarPlato(plato.nombre)}
                title={TEXTOS.platos.duplicar}
                // Si aún falta un ingrediente por llegar, la copia lo perdería.
                disabled={!racion}
                onClick={() => {
                  setCreando({ copiaDe: plato });
                }}
              >
                <Copy aria-hidden />
              </button>
            </Opcion>
          ))}
        </ul>
      )}
      {encontrados && (
        <>
          <h3>{semana.ingredientes}</h3>
          {encontrados.length === 0 && <p className="tenue">{semana.ningunIngrediente}</p>}
          <ul className="lista" aria-label={semana.ingredientes}>
            {encontrados.slice(0, MAXIMO_INGREDIENTES).map((encontrado) => {
              const alimento = alimentoDe(encontrado);
              return (
                <Opcion
                  key={alimento.id}
                  nombre={
                    alimento.marca ? `${alimento.nombre} · ${alimento.marca}` : alimento.nombre
                  }
                  kcal={alimento.fichas.actual.valoresPor100.kcal}
                  por={TEXTOS.alimentos.por100[alimento.unidad]}
                  alElegir={() => {
                    setLinea(lineaNueva(alimento));
                  }}
                />
              );
            })}
          </ul>
          {encontrados.length > MAXIMO_INGREDIENTES && (
            <p className="tenue">
              {TEXTOS.alimentos.hayMas(encontrados.length - MAXIMO_INGREDIENTES)}
            </p>
          )}
        </>
      )}
      {!encontrados && <p className="tenue">{semana.ayudaIngredientes}</p>}
      {!yaExiste && (
        <button
          type="button"
          className={visibles.length > 0 ? 'boton secundario' : 'boton'}
          onClick={() => {
            setCreando({});
          }}
        >
          <Plus aria-hidden />
          {semana.crearPlato(texto.trim())}
        </button>
      )}
      {creando && (
        <Panel
          titulo={TEXTOS.platos.nuevo}
          alCerrar={() => {
            setCreando(undefined);
          }}
        >
          <FormularioPlato
            nombreInicial={texto.trim()}
            {...creando}
            textoGuardar={textoGuardar}
            alimentos={alimentos}
            servicioAlimentos={servicioAlimentos}
            servicioCategorias={servicioCategorias}
            alGuardar={async ({ descripcion, composicion, alimentos: usados }) => {
              for (const alimento of usados) await servicioAlimentos.guardarUsado(alimento);
              const { id, nombre } = await servicioPlatos.crear(descripcion, composicion);
              elegir({ tipo: 'PLATO', platoId: id }, nombre);
            }}
            alRecuperar={async (id) => {
              const { nombre } = await servicioPlatos.recuperar(id);
              elegir({ tipo: 'PLATO', platoId: id }, nombre);
            }}
          />
        </Panel>
      )}
    </section>
  );
}

function textoDelOrden(hayFavoritos: boolean, hayUsos: boolean): string | undefined {
  const { semana } = TEXTOS;
  if (hayFavoritos) return hayUsos ? semana.favoritosYUsados : semana.losFavoritos;
  return hayUsos ? semana.losMasUsados : undefined;
}

interface PropiedadesOpcion {
  readonly nombre: string;
  readonly kcal: number | null;
  readonly por: string;
  readonly alElegir: () => void;
  /** Otro botón, al lado. */
  readonly children?: ReactNode;
}

function Opcion({ nombre, kcal, por, alElegir, children }: PropiedadesOpcion) {
  return (
    <li className="opcion">
      <button type="button" className="fila" onClick={alElegir}>
        <span className="fila-texto">
          <span className="fila-nombre">{nombre}</span>
          <span className="tenue">
            {escribirKcal(kcal)} {por}
          </span>
        </span>
        <Plus aria-hidden />
      </button>
      {children}
    </li>
  );
}

interface PropiedadesCantidad {
  readonly linea: LineaReceta;
  readonly servicio: ServicioAlimentos;
  readonly alCambiar: (linea: LineaReceta | undefined) => void;
  readonly alAnadir: (contenido: Contenido, nombre: string, cantidad: number) => void;
}

/** Se escribe una cantidad para empezar. Después se puede cambiar la de cada persona. */
function CantidadIngrediente({ linea, servicio, alCambiar, alAnadir }: PropiedadesCantidad) {
  const [mensaje, setMensaje] = useState<string>();
  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    const leida = leerReceta([linea], '1');
    const ingrediente = leida?.receta.ingredientes[0];
    const alimento = leida?.alimentos[0];
    if (!ingrediente || !alimento) {
      setMensaje(TEXTOS.numeroMayorQueCero);
      return;
    }
    const { alimentoId, medida, cantidad } = ingrediente;
    servicio.guardarUsado(alimento).then(
      () => {
        alAnadir({ tipo: 'ALIMENTO', alimentoId, medida }, alimento.nombre, cantidad);
      },
      (error: unknown) => {
        setMensaje(mensajeDeError(error));
      },
    );
  };
  return (
    <form className="formulario" onSubmit={enviar}>
      <h3>{TEXTOS.semana.cantidadCadaUno}</h3>
      <LineasReceta
        lineas={[linea]}
        alCambiar={([nueva]) => {
          setMensaje(undefined);
          alCambiar(nueva);
        }}
      />
      {mensaje && <p role="alert">{mensaje}</p>}
      <button type="submit" className="boton">
        {TEXTOS.semana.anadir}
      </button>
    </form>
  );
}
