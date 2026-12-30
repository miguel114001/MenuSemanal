import { Copy, Plus, Search, Trash2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { ServicioPlatos } from '../../aplicacion/servicio-platos';
import { filtrarPorNombre } from '../../dominio/alimentos/fuente-alimentos';
import { CATEGORIAS_PLATO, type CategoriaPlato, type Plato } from '../../dominio/platos/plato';
import { AvisoDeshacer } from '../comun/aviso-deshacer';
import { Eliminados } from '../comun/eliminados';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { escribirGramosEnteros, escribirKcal } from '../comun/numeros';
import { Panel } from '../comun/panel';
import { Selector } from '../comun/selector';
import { usarSalida } from '../comun/sin-guardar';
import { TEXTOS } from '../comun/textos';
import { FormularioPlato, type PlatoEscrito } from './formulario-plato';
import { usarPlatos, type PlatoCalculado } from './usar-platos';

interface Propiedades {
  readonly servicio: ServicioPlatos;
  readonly servicioAlimentos: ServicioAlimentos;
}

type Abierto =
  { readonly tipo: 'NUEVO' } | { readonly tipo: 'EXISTENTE' | 'COPIA'; readonly plato: Plato };

export function PantallaPlatos({ servicio, servicioAlimentos }: Propiedades) {
  const [texto, setTexto] = useState('');
  const [categoria, setCategoria] = useState<CategoriaPlato | ''>('');
  const [abierto, setAbierto] = useState<Abierto>();
  const [eliminado, setEliminado] = useState<Plato>();
  const [fallo, setFallo] = useState<unknown>();
  const { activos, eliminados, alimentos, error } = usarPlatos(servicio, servicioAlimentos);
  const olvidarEliminado = useCallback(() => {
    setEliminado(undefined);
  }, []);
  const { platos } = TEXTOS;
  const problema = fallo ?? error;

  const cerrar = () => {
    setAbierto(undefined);
  };
  const recuperar = (id: string) => {
    setEliminado(undefined);
    servicio.recuperar(id).catch(setFallo);
  };
  const guardar = async ({ descripcion, composicion, alimentos: usados }: PlatoEscrito) => {
    for (const alimento of usados) await servicioAlimentos.guardarUsado(alimento);
    if (abierto?.tipo === 'EXISTENTE') {
      await servicio.editar(abierto.plato.id, descripcion, composicion);
    } else {
      await servicio.crear(descripcion, composicion);
    }
    cerrar();
  };

  return (
    <>
      <header className="cabecera">
        <h1>{platos.titulo}</h1>
        <button
          type="button"
          className="boton"
          onClick={() => {
            setAbierto({ tipo: 'NUEVO' });
          }}
        >
          <Plus aria-hidden />
          {platos.nuevo}
        </button>
      </header>
      <div className="filtros">
        <label className="buscador">
          <Search aria-hidden />
          <input
            type="search"
            value={texto}
            placeholder={platos.buscar}
            aria-label={platos.buscar}
            onChange={(evento) => {
              setTexto(evento.target.value);
            }}
          />
        </label>
        <Selector
          etiqueta={platos.filtroCategoria}
          valor={categoria}
          opciones={CATEGORIAS_PLATO}
          textos={TEXTOS.categorias}
          vacio={platos.todas}
          alCambiar={setCategoria}
        />
      </div>
      {problema !== undefined && <p role="alert">{mensajeDeError(problema)}</p>}
      {activos ? (
        <ListaPlatos
          todos={activos}
          visibles={filtrar(activos, texto, categoria)}
          alAbrir={(plato) => {
            setAbierto({ tipo: 'EXISTENTE', plato });
          }}
        />
      ) : (
        problema === undefined && <p>{TEXTOS.cargando}</p>
      )}
      <Eliminados elementos={eliminados} alRecuperar={recuperar} />
      {abierto && (
        // Cada plato y cada copia es otro formulario: no hereda lo que se estuviera escribiendo.
        <Panel
          key={abierto.tipo === 'NUEVO' ? abierto.tipo : `${abierto.tipo} ${abierto.plato.id}`}
          titulo={abierto.tipo === 'EXISTENTE' ? abierto.plato.nombre : platos.nuevo}
          alCerrar={cerrar}
        >
          {abierto.tipo === 'EXISTENTE' && (
            <BotonDuplicar
              alPulsar={() => {
                setAbierto({ tipo: 'COPIA', plato: abierto.plato });
              }}
            />
          )}
          <FormularioPlato
            {...(abierto.tipo === 'EXISTENTE' && { plato: abierto.plato })}
            {...(abierto.tipo === 'COPIA' && { copiaDe: abierto.plato })}
            alimentos={alimentos}
            servicioAlimentos={servicioAlimentos}
            alGuardar={guardar}
            alRecuperar={async (id) => {
              await servicio.recuperar(id);
              cerrar();
            }}
          />
          {abierto.tipo === 'EXISTENTE' && (
            <div className="eliminar">
              <button
                type="button"
                className="boton peligro"
                onClick={() => {
                  const { plato } = abierto;
                  cerrar();
                  servicio.eliminar(plato.id).then(() => {
                    setEliminado(plato);
                  }, setFallo);
                }}
              >
                <Trash2 aria-hidden />
                {TEXTOS.eliminar}
              </button>
            </div>
          )}
        </Panel>
      )}
      {eliminado && (
        <AvisoDeshacer
          key={eliminado.id}
          texto={TEXTOS.hasEliminado(eliminado.nombre)}
          alDeshacer={() => {
            recuperar(eliminado.id);
          }}
          alTerminar={olvidarEliminado}
        />
      )}
    </>
  );
}

/** La copia sale del plato guardado, así que descarta lo que se estuviera escribiendo. */
function BotonDuplicar({ alPulsar }: { readonly alPulsar: () => void }) {
  const salir = usarSalida();
  return (
    <button
      type="button"
      className="boton secundario"
      onClick={() => {
        salir(alPulsar);
      }}
    >
      <Copy aria-hidden />
      {TEXTOS.platos.duplicar}
    </button>
  );
}

interface PropiedadesLista {
  readonly todos: readonly PlatoCalculado[];
  readonly visibles: readonly PlatoCalculado[];
  readonly alAbrir: (plato: Plato) => void;
}

function ListaPlatos({ todos, visibles, alAbrir }: PropiedadesLista) {
  const { platos } = TEXTOS;
  if (todos.length === 0) return <p className="vacio">{platos.listaVacia}</p>;
  if (visibles.length === 0) return <p>{platos.sinResultados}</p>;
  return (
    <ul className="lista" aria-label={platos.titulo}>
      {visibles.map(({ plato, racion }) => (
        <li key={plato.id}>
          <button
            type="button"
            className="fila"
            // Si aún falta un ingrediente por llegar, al guardar se perdería.
            disabled={!racion}
            onClick={() => {
              alAbrir(plato);
            }}
          >
            <span className="fila-texto">
              <span className="fila-nombre">{plato.nombre}</span>
              <span className="tenue">{TEXTOS.categorias[plato.descripcion.categoria]}</span>
              {racion && (
                <span className="tenue">
                  {TEXTOS.alimentos.macros(
                    escribirGramosEnteros(racion.valores.proteinas),
                    escribirGramosEnteros(racion.valores.hidratos),
                    escribirGramosEnteros(racion.valores.grasas),
                  )}
                </span>
              )}
              {racion && racion.alimentosSinDatos.size + racion.platosSinDatos.size > 0 && (
                <span className="etiqueta alerta">{TEXTOS.faltanDatos}</span>
              )}
            </span>
            <span className="fila-kcal">
              <strong>{escribirKcal(racion?.valores.kcal ?? null)}</strong>
              <span className="tenue">{platos.porRacion}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function filtrar(
  platos: readonly PlatoCalculado[],
  texto: string,
  categoria: CategoriaPlato | '',
): readonly PlatoCalculado[] {
  const deLosFiltros = platos.filter(
    ({ plato }) => categoria === '' || plato.descripcion.categoria === categoria,
  );
  if (texto.trim() === '') return deLosFiltros;
  return filtrarPorNombre(
    deLosFiltros.map((uno) => ({ ...uno, nombre: uno.plato.nombre })),
    texto,
  );
}
