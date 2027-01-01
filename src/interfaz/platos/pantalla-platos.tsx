import { Copy, Plus, Search, Tags, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { ServicioPlatos } from '../../aplicacion/servicio-platos';
import { filtrarPorNombre } from '../../dominio/alimentos/fuente-alimentos';
import type { Grupo } from '../../dominio/grupos/grupo';
import type { Plato } from '../../dominio/platos/plato';
import { Eliminados } from '../comun/eliminados';
import { BotonFavorito } from '../comun/favorito';
import { FilaLista } from '../comun/fila-lista';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { Panel } from '../comun/panel';
import { usarSalida } from '../comun/sin-guardar';
import { TEXTOS } from '../comun/textos';
import { usarAviso } from '../comun/usar-aviso';
import { ListaAgrupada } from '../grupos/lista-agrupada';
import { PanelGrupos } from '../grupos/panel-grupos';
import { PanelMover } from '../grupos/panel-mover';
import { BarraEleccion, BotonElegir, usarEleccion } from '../grupos/usar-eleccion';
import { contarPor, usarGrupos } from '../grupos/usar-grupos';
import { FormularioPlato, type PlatoEscrito } from './formulario-plato';
import { usarPlatos, type PlatoCalculado } from './usar-platos';

interface Propiedades {
  readonly servicio: ServicioPlatos;
  readonly servicioAlimentos: ServicioAlimentos;
  readonly servicioCategorias: ServicioGrupos;
}

/** Lo que se ve en el panel: un plato, las categorías o a cuál pasar los elegidos. */
type Abierto =
  | { readonly tipo: 'NUEVO' }
  | { readonly tipo: 'CATEGORIAS' }
  | { readonly tipo: 'MOVER' }
  | { readonly tipo: 'EXISTENTE' | 'COPIA'; readonly plato: Plato };

export function PantallaPlatos(propiedades: Propiedades) {
  const { servicio, servicioAlimentos, servicioCategorias } = propiedades;
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState<Abierto>();
  const [fallo, setFallo] = useState<unknown>();
  const { activos, eliminados, alimentos, error } = usarPlatos(servicio, servicioAlimentos);
  const { grupos: categorias, error: errorCategorias } = usarGrupos(servicioCategorias);
  const { elegidos, empezar, terminar, alternar } = usarEleccion<Plato>();
  const { avisar, olvidar, aviso } = usarAviso(setFallo);
  const { platos } = TEXTOS;
  const problema = fallo ?? error ?? errorCategorias;

  const cerrar = () => {
    setAbierto(undefined);
  };
  const recuperar = (id: string) => {
    olvidar();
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

  const mover = (categoria: Grupo | undefined) => {
    if (!elegidos) return;
    cerrar();
    terminar();
    servicio.cambiarCategoria([...elegidos.keys()], categoria?.id).then((anteriores) => {
      const textos = TEXTOS.categorias;
      avisar(
        TEXTOS.grupos.hasMovido(
          textos.cuantos(elegidos.size),
          categoria?.nombre ?? textos.sinGrupo,
        ),
        () => servicio.ponerCategorias(anteriores),
      );
    }, setFallo);
  };
  const marcar = ({ id }: Plato, favorito: boolean) => {
    servicio.marcarFavorito(id, favorito).catch(setFallo);
  };
  const pintar = ({ plato, racion }: PlatoCalculado) => (
    <FilaLista
      key={plato.id}
      nombre={plato.nombre}
      kcal={racion?.valores.kcal ?? null}
      faltanDatos={
        racion !== undefined && racion.alimentosSinDatos.size + racion.platosSinDatos.size > 0
      }
      favorito={plato.favorito}
      // Si aún falta un ingrediente por llegar, al guardar se perdería.
      desactivada={!racion}
      eleccion={
        elegidos && {
          elegido: elegidos.has(plato.id),
          alAlternar: () => {
            alternar(plato);
          },
        }
      }
      alAbrir={() => {
        setAbierto({ tipo: 'EXISTENTE', plato });
      }}
      alMarcar={(favorito) => {
        marcar(plato, favorito);
      }}
    />
  );
  const enFormulario =
    abierto && abierto.tipo !== 'CATEGORIAS' && abierto.tipo !== 'MOVER' ? abierto : undefined;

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
      {!elegidos && (
        <div className="herramientas">
          <button
            type="button"
            className="enlace"
            onClick={() => {
              setAbierto({ tipo: 'CATEGORIAS' });
            }}
          >
            <Tags aria-hidden />
            {TEXTOS.categorias.titulo}
          </button>
          <BotonElegir
            alPulsar={() => {
              cerrar();
              empezar();
            }}
          />
          <span className="tenue">{platos.kcalPorRacion}</span>
        </div>
      )}
      {problema !== undefined && <p role="alert">{mensajeDeError(problema)}</p>}
      {activos && categorias ? (
        <Lista
          todos={activos}
          visibles={texto.trim() === '' ? undefined : buscar(activos, texto)}
          categorias={categorias}
          alPintar={pintar}
        />
      ) : (
        problema === undefined && <p>{TEXTOS.cargando}</p>
      )}
      <Eliminados elementos={eliminados} alRecuperar={recuperar} />
      {elegidos && (
        <BarraEleccion
          cuantos={elegidos.size}
          textoMover={TEXTOS.categorias.mover}
          alMover={() => {
            setAbierto({ tipo: 'MOVER' });
          }}
          alCancelar={() => {
            cerrar();
            terminar();
          }}
        />
      )}
      {abierto?.tipo === 'CATEGORIAS' && (
        <PanelGrupos
          textos={TEXTOS.categorias}
          grupos={categorias ?? []}
          cuantos={contarPor(activos ?? [], ({ plato }) => plato.descripcion.categoria)}
          servicio={servicioCategorias}
          alEliminar={({ id, nombre }) => {
            servicioCategorias.eliminar(id).then(() => {
              avisar(TEXTOS.hasEliminado(nombre), () => servicioCategorias.recuperar(id));
            }, setFallo);
          }}
          alCerrar={cerrar}
        >
          {aviso}
        </PanelGrupos>
      )}
      {abierto?.tipo === 'MOVER' && elegidos && (
        <PanelMover
          textos={TEXTOS.categorias}
          grupos={categorias ?? []}
          cuantos={elegidos.size}
          servicio={servicioCategorias}
          alMover={mover}
          alCerrar={cerrar}
        />
      )}
      {enFormulario && (
        // Cada plato y cada copia es otro formulario: no hereda lo que se estuviera escribiendo.
        <Panel
          key={
            enFormulario.tipo === 'NUEVO'
              ? enFormulario.tipo
              : `${enFormulario.tipo} ${enFormulario.plato.id}`
          }
          titulo={enFormulario.tipo === 'EXISTENTE' ? enFormulario.plato.nombre : platos.nuevo}
          alCerrar={cerrar}
        >
          {enFormulario.tipo === 'EXISTENTE' && (
            <>
              <BotonFavorito
                favorito={estaMarcado(activos, enFormulario.plato)}
                alMarcar={(favorito) => {
                  marcar(enFormulario.plato, favorito);
                }}
              />
              <BotonDuplicar
                alPulsar={() => {
                  setAbierto({ tipo: 'COPIA', plato: enFormulario.plato });
                }}
              />
            </>
          )}
          <FormularioPlato
            {...(enFormulario.tipo === 'EXISTENTE' && { plato: enFormulario.plato })}
            {...(enFormulario.tipo === 'COPIA' && { copiaDe: enFormulario.plato })}
            alimentos={alimentos}
            servicioAlimentos={servicioAlimentos}
            servicioCategorias={servicioCategorias}
            alGuardar={guardar}
            alRecuperar={async (id) => {
              await servicio.recuperar(id);
              cerrar();
            }}
          />
          {enFormulario.tipo === 'EXISTENTE' && (
            <div className="eliminar">
              <button
                type="button"
                className="boton peligro"
                onClick={() => {
                  const { plato } = enFormulario;
                  cerrar();
                  servicio.eliminar(plato.id).then(() => {
                    avisar(TEXTOS.hasEliminado(plato.nombre), () => servicio.recuperar(plato.id));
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
      {abierto?.tipo !== 'CATEGORIAS' && aviso}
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
  /** Los encontrados, si se está buscando. */
  readonly visibles: readonly PlatoCalculado[] | undefined;
  readonly categorias: readonly Grupo[];
  readonly alPintar: (plato: PlatoCalculado) => ReactNode;
}

function Lista({ todos, visibles, categorias, alPintar }: PropiedadesLista) {
  const { platos } = TEXTOS;
  if (todos.length === 0) return <p className="vacio">{platos.listaVacia}</p>;
  if (visibles?.length === 0) return <p>{platos.sinResultados}</p>;
  if (visibles) {
    return (
      <ul className="lista" aria-label={platos.resultados}>
        {visibles.map(alPintar)}
      </ul>
    );
  }
  return (
    <ListaAgrupada
      pantalla="platos"
      titulo={platos.titulo}
      textoSinGrupo={TEXTOS.categorias.sinGrupo}
      elementos={todos}
      grupos={categorias}
      esFavorito={({ plato }) => plato.favorito}
      grupoDe={({ plato }) => plato.descripcion.categoria}
      alPintar={alPintar}
    />
  );
}

/** El del panel es de cuando se abrió. */
function estaMarcado(activos: readonly PlatoCalculado[] | undefined, { id }: Plato): boolean {
  return activos?.find(({ plato }) => plato.id === id)?.plato.favorito ?? false;
}

function buscar(platos: readonly PlatoCalculado[], texto: string): readonly PlatoCalculado[] {
  return filtrarPorNombre(
    platos.map((uno) => ({ ...uno, nombre: uno.plato.nombre, favorito: uno.plato.favorito })),
    texto,
  );
}
