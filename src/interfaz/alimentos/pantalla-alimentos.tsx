import { Folders, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import {
  alimentoDe,
  alimentoDeRegistro,
  type IngredienteEncontrado,
  type ServicioAlimentos,
} from '../../aplicacion/servicio-alimentos';
import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import { idDeRegistro, type RegistroFuente } from '../../dominio/alimentos/fuente-alimentos';
import type { Grupo } from '../../dominio/grupos/grupo';
import { Eliminados } from '../comun/eliminados';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { Panel } from '../comun/panel';
import { TEXTOS } from '../comun/textos';
import { usarAviso } from '../comun/usar-aviso';
import { ListaAgrupada } from '../grupos/lista-agrupada';
import { PanelGrupos } from '../grupos/panel-grupos';
import { PanelMover } from '../grupos/panel-mover';
import { BarraEleccion, BotonElegir, usarEleccion } from '../grupos/usar-eleccion';
import { contarPor, usarGrupos } from '../grupos/usar-grupos';
import { ClasificarAlimento } from './clasificar-alimento';
import { DetalleGuardado, DetalleRegistro } from './detalle-alimento';
import { FilaAlimento } from './fila-alimento';
import { FormularioAlimento } from './formulario-alimento';
import { usarAlimentos } from './usar-alimentos';

/** Suficientes para encontrar el que se busca sin llenar la pantalla. */
const MAXIMO_VISIBLE = 50;

type Abierto =
  | { readonly tipo: 'GUARDADO'; readonly id: string }
  | { readonly tipo: 'DE_TABLA'; readonly registro: RegistroFuente }
  | { readonly tipo: 'NUEVO'; readonly nombre: string };

/** Lo que se ve en el panel: un alimento, las carpetas o a cuál mover los elegidos. */
type EnPanel = Abierto | { readonly tipo: 'CARPETAS' } | { readonly tipo: 'MOVER' };

interface Propiedades {
  readonly servicio: ServicioAlimentos;
  readonly servicioCarpetas: ServicioGrupos;
}

export function PantallaAlimentos({ servicio, servicioCarpetas }: Propiedades) {
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState<EnPanel>();
  const [fallo, setFallo] = useState<unknown>();
  const { activos, eliminados, encontrados, error } = usarAlimentos(servicio, texto);
  const { grupos: carpetas, error: errorCarpetas } = usarGrupos(servicioCarpetas);
  const { elegidos, empezar, terminar, alternar } = usarEleccion<Alimento>();
  const { avisar, olvidar, aviso } = usarAviso(setFallo);

  const cerrar = () => {
    setAbierto(undefined);
  };
  const recuperar = (id: string) => {
    olvidar();
    servicio.recuperar(id).catch(setFallo);
  };
  const mover = (carpeta: Grupo | undefined) => {
    if (!elegidos) return;
    cerrar();
    terminar();
    servicio.moverACarpeta([...elegidos.values()], carpeta?.id).then((anteriores) => {
      const textos = TEXTOS.carpetas;
      avisar(
        TEXTOS.grupos.hasMovido(textos.cuantos(elegidos.size), carpeta?.nombre ?? textos.sinGrupo),
        () => servicio.ponerCarpetas(anteriores),
      );
    }, setFallo);
  };
  const { alimentos } = TEXTOS;
  const problema = fallo ?? error ?? errorCarpetas;
  const deLasFilas = {
    elegidos,
    alAlternar: alternar,
    alMarcar: (alimento: Alimento, favorito: boolean) => {
      servicio.marcarFavorito(alimento, favorito).catch(setFallo);
    },
  };

  return (
    <>
      <header className="cabecera">
        <h1>{alimentos.titulo}</h1>
        <button
          type="button"
          className="boton secundario"
          onClick={() => {
            setAbierto({ tipo: 'NUEVO', nombre: '' });
          }}
        >
          <Plus aria-hidden />
          {alimentos.anadirAMano}
        </button>
      </header>
      <label className="buscador">
        <Search aria-hidden />
        <input
          type="search"
          value={texto}
          placeholder={alimentos.buscar}
          aria-label={alimentos.buscar}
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
              setAbierto({ tipo: 'CARPETAS' });
            }}
          >
            <Folders aria-hidden />
            {TEXTOS.carpetas.titulo}
          </button>
          <BotonElegir
            alPulsar={() => {
              cerrar();
              empezar();
            }}
          />
          <span className="tenue">{alimentos.kcalPor100}</span>
        </div>
      )}
      {problema !== undefined && <p role="alert">{mensajeDeError(problema)}</p>}
      {encontrados ? (
        <Encontrados
          {...deLasFilas}
          encontrados={encontrados}
          texto={texto.trim()}
          alAbrir={setAbierto}
        />
      ) : activos && carpetas ? (
        <>
          {activos.length === 0 && <p className="vacio">{alimentos.listaVacia}</p>}
          <ListaAgrupada
            pantalla="alimentos"
            titulo={alimentos.titulo}
            textoSinGrupo={TEXTOS.carpetas.sinGrupo}
            elementos={activos}
            grupos={carpetas}
            esFavorito={({ favorito }) => favorito}
            grupoDe={({ carpeta }) => carpeta}
            alPintar={(alimento) => (
              <FilaAlimento
                key={alimento.id}
                {...deLasFilas}
                alimento={alimento}
                alAbrir={() => {
                  setAbierto({ tipo: 'GUARDADO', id: alimento.id });
                }}
              />
            )}
          />
          <Eliminados elementos={eliminados} alRecuperar={recuperar} />
        </>
      ) : (
        problema === undefined && <p>{TEXTOS.cargando}</p>
      )}
      {elegidos && (
        <BarraEleccion
          cuantos={elegidos.size}
          textoMover={TEXTOS.carpetas.mover}
          alMover={() => {
            setAbierto({ tipo: 'MOVER' });
          }}
          alCancelar={() => {
            cerrar();
            terminar();
          }}
        />
      )}
      {abierto?.tipo === 'CARPETAS' && (
        <PanelGrupos
          textos={TEXTOS.carpetas}
          grupos={carpetas ?? []}
          cuantos={contarPor(activos ?? [], ({ carpeta }) => carpeta)}
          servicio={servicioCarpetas}
          alEliminar={({ id, nombre }) => {
            servicioCarpetas.eliminar(id).then(() => {
              avisar(TEXTOS.hasEliminado(nombre), () => servicioCarpetas.recuperar(id));
            }, setFallo);
          }}
          alCerrar={cerrar}
        >
          {aviso}
        </PanelGrupos>
      )}
      {abierto?.tipo === 'MOVER' && elegidos && (
        <PanelMover
          textos={TEXTOS.carpetas}
          grupos={carpetas ?? []}
          cuantos={elegidos.size}
          servicio={servicioCarpetas}
          alMover={mover}
          alCerrar={cerrar}
        />
      )}
      {abierto && abierto.tipo !== 'CARPETAS' && abierto.tipo !== 'MOVER' && (
        <PanelAlimento
          key={claveDe(abierto)}
          abierto={abierto}
          activos={activos ?? []}
          carpetas={carpetas ?? []}
          servicio={servicio}
          servicioCarpetas={servicioCarpetas}
          alCerrar={cerrar}
          alFallar={setFallo}
          alEliminar={({ id, nombre }) => {
            cerrar();
            avisar(TEXTOS.hasEliminado(nombre), () => servicio.recuperar(id));
          }}
        />
      )}
      {abierto?.tipo !== 'CARPETAS' && aviso}
    </>
  );
}

/** Distinta para cada alimento, para que al abrir otro no quede nada del anterior. */
function claveDe(abierto: Abierto): string {
  switch (abierto.tipo) {
    case 'GUARDADO':
      return abierto.id;
    case 'DE_TABLA':
      return `${abierto.registro.origen}-${abierto.registro.codigo}`;
    case 'NUEVO':
      return `NUEVO ${abierto.nombre}`;
  }
}

interface PropiedadesEncontrados extends Omit<
  Parameters<typeof FilaAlimento>[0],
  'alimento' | 'alAbrir'
> {
  readonly encontrados: readonly IngredienteEncontrado[];
  readonly texto: string;
  readonly alAbrir: (abierto: Abierto) => void;
}

function Encontrados({ encontrados, texto, alAbrir, ...deLasFilas }: PropiedadesEncontrados) {
  const { alimentos } = TEXTOS;
  return (
    <>
      <ul className="lista" aria-label={alimentos.resultados}>
        {encontrados.slice(0, MAXIMO_VISIBLE).map((uno) => {
          const alimento = alimentoDe(uno);
          return (
            <FilaAlimento
              key={alimento.id}
              {...deLasFilas}
              alimento={alimento}
              alAbrir={() => {
                alAbrir(
                  uno.tipo === 'GUARDADO'
                    ? { tipo: 'GUARDADO', id: alimento.id }
                    : { tipo: 'DE_TABLA', registro: uno.registro },
                );
              }}
            />
          );
        })}
      </ul>
      {encontrados.length === 0 && <p>{alimentos.sinResultados(texto)}</p>}
      {encontrados.length > MAXIMO_VISIBLE && (
        <p className="tenue">{alimentos.hayMas(encontrados.length - MAXIMO_VISIBLE)}</p>
      )}
      <button
        type="button"
        className="boton secundario"
        onClick={() => {
          alAbrir({ tipo: 'NUEVO', nombre: texto });
        }}
      >
        <Plus aria-hidden />
        {alimentos.anadirNombre(texto)}
      </button>
    </>
  );
}

interface PropiedadesPanel {
  readonly abierto: Abierto;
  readonly activos: readonly Alimento[];
  readonly carpetas: readonly Grupo[];
  readonly servicio: ServicioAlimentos;
  readonly servicioCarpetas: ServicioGrupos;
  readonly alCerrar: () => void;
  readonly alFallar: (error: unknown) => void;
  readonly alEliminar: (alimento: Alimento) => void;
}

function PanelAlimento(propiedades: PropiedadesPanel) {
  const { abierto, activos, carpetas, servicio, servicioCarpetas } = propiedades;
  const { alCerrar, alFallar, alEliminar } = propiedades;
  const clasificar = (alimento: Alimento) => (
    <ClasificarAlimento
      alimento={alimento}
      servicio={servicio}
      carpetas={carpetas}
      servicioCarpetas={servicioCarpetas}
      alFallar={alFallar}
    />
  );
  switch (abierto.tipo) {
    case 'NUEVO':
      return (
        <Panel titulo={TEXTOS.alimentos.anadirAMano} alCerrar={alCerrar}>
          <FormularioAlimento
            nombreInicial={abierto.nombre}
            alGuardar={async (datos) => {
              await servicio.crearManual(datos);
              alCerrar();
            }}
            alRecuperar={async (id) => {
              await servicio.recuperar(id);
              alCerrar();
            }}
          />
        </Panel>
      );
    case 'DE_TABLA':
    case 'GUARDADO': {
      const id = abierto.tipo === 'GUARDADO' ? abierto.id : idDeRegistro(abierto.registro);
      const alimento = activos.find((uno) => uno.id === id);
      if (alimento) {
        return (
          <Panel titulo={alimento.nombre} alCerrar={alCerrar}>
            {clasificar(alimento)}
            <DetalleGuardado
              alimento={alimento}
              servicio={servicio}
              alTerminar={alCerrar}
              alEliminar={alEliminar}
            />
          </Panel>
        );
      }
      // Puede faltar si la otra persona lo acaba de eliminar.
      if (abierto.tipo === 'GUARDADO') return null;
      return (
        <Panel titulo={abierto.registro.nombre} alCerrar={alCerrar}>
          {clasificar(alimentoDeRegistro(abierto.registro))}
          <DetalleRegistro registro={abierto.registro} />
        </Panel>
      );
    }
  }
}
