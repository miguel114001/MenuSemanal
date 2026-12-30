import { Plus, Search } from 'lucide-react';
import { useCallback, useState } from 'react';
import type { IngredienteEncontrado, ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import type { RegistroFuente } from '../../dominio/alimentos/fuente-alimentos';
import { AvisoDeshacer } from '../comun/aviso-deshacer';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { Panel } from '../comun/panel';
import { TEXTOS } from '../comun/textos';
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

export function PantallaAlimentos({ servicio }: { readonly servicio: ServicioAlimentos }) {
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState<Abierto>();
  const [eliminado, setEliminado] = useState<Alimento>();
  const [fallo, setFallo] = useState<unknown>();
  const { activos, eliminados, encontrados, error } = usarAlimentos(servicio, texto);
  const olvidarEliminado = useCallback(() => {
    setEliminado(undefined);
  }, []);

  const cerrar = () => {
    setAbierto(undefined);
  };
  const recuperar = (id: string) => {
    setEliminado(undefined);
    servicio.recuperar(id).catch(setFallo);
  };
  const { alimentos } = TEXTOS;
  const problema = fallo ?? error;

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
      {problema !== undefined && <p role="alert">{mensajeDeError(problema)}</p>}
      {encontrados ? (
        <Encontrados encontrados={encontrados} texto={texto.trim()} alAbrir={setAbierto} />
      ) : (
        <Guardados
          activos={activos}
          eliminados={eliminados}
          alAbrir={setAbierto}
          alRecuperar={recuperar}
        />
      )}
      {abierto && (
        <PanelAlimento
          key={abierto.tipo === 'GUARDADO' ? abierto.id : abierto.tipo}
          abierto={abierto}
          activos={activos ?? []}
          servicio={servicio}
          alAbrir={setAbierto}
          alCerrar={cerrar}
          alEliminar={(alimento) => {
            cerrar();
            setEliminado(alimento);
          }}
        />
      )}
      {eliminado && (
        <AvisoDeshacer
          key={eliminado.id}
          texto={alimentos.hasEliminado(eliminado.nombre)}
          alDeshacer={() => {
            recuperar(eliminado.id);
          }}
          alTerminar={olvidarEliminado}
        />
      )}
    </>
  );
}

interface PropiedadesEncontrados {
  readonly encontrados: readonly IngredienteEncontrado[];
  readonly texto: string;
  readonly alAbrir: (abierto: Abierto) => void;
}

function Encontrados({ encontrados, texto, alAbrir }: PropiedadesEncontrados) {
  const { alimentos } = TEXTOS;
  return (
    <>
      <ul className="lista" aria-label={alimentos.resultados}>
        {encontrados.slice(0, MAXIMO_VISIBLE).map((uno) =>
          uno.tipo === 'GUARDADO' ? (
            <FilaGuardado key={uno.alimento.id} alimento={uno.alimento} alAbrir={alAbrir} />
          ) : (
            <FilaAlimento
              key={`${uno.registro.origen}-${uno.registro.codigo}`}
              nombre={uno.nombre}
              unidad="GRAMOS"
              valores={uno.registro.valoresPor100}
              deTabla
              alAbrir={() => {
                alAbrir({ tipo: 'DE_TABLA', registro: uno.registro });
              }}
            />
          ),
        )}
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

interface PropiedadesGuardados {
  readonly activos: readonly Alimento[] | undefined;
  readonly eliminados: readonly Alimento[];
  readonly alAbrir: (abierto: Abierto) => void;
  readonly alRecuperar: (id: string) => void;
}

function Guardados({ activos, eliminados, alAbrir, alRecuperar }: PropiedadesGuardados) {
  const { alimentos } = TEXTOS;
  if (!activos) return <p>{TEXTOS.cargando}</p>;
  return (
    <>
      {activos.length === 0 && <p className="vacio">{alimentos.listaVacia}</p>}
      <ul className="lista" aria-label={alimentos.titulo}>
        {activos.map((alimento) => (
          <FilaGuardado key={alimento.id} alimento={alimento} alAbrir={alAbrir} />
        ))}
      </ul>
      {eliminados.length > 0 && (
        <details>
          <summary>{alimentos.eliminados(eliminados.length)}</summary>
          <ul className="lista">
            {eliminados.map(({ id, nombre, marca }) => (
              <li key={id} className="fila">
                <span className="fila-nombre">
                  {nombre}
                  {marca && <span className="tenue"> · {marca}</span>}
                </span>
                <button
                  type="button"
                  className="boton secundario"
                  onClick={() => {
                    alRecuperar(id);
                  }}
                >
                  {alimentos.recuperar}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

interface PropiedadesFila {
  readonly alimento: Alimento;
  readonly alAbrir: (abierto: Abierto) => void;
}

function FilaGuardado({ alimento, alAbrir }: PropiedadesFila) {
  return (
    <FilaAlimento
      nombre={alimento.nombre}
      marca={alimento.marca}
      unidad={alimento.unidad}
      valores={alimento.fichas.actual.valoresPor100}
      deTabla={alimento.esFijo}
      alAbrir={() => {
        alAbrir({ tipo: 'GUARDADO', id: alimento.id });
      }}
    />
  );
}

interface PropiedadesPanel {
  readonly abierto: Abierto;
  readonly activos: readonly Alimento[];
  readonly servicio: ServicioAlimentos;
  readonly alAbrir: (abierto: Abierto) => void;
  readonly alCerrar: () => void;
  readonly alEliminar: (alimento: Alimento) => void;
}

function PanelAlimento(propiedades: PropiedadesPanel) {
  const { abierto, activos, servicio, alAbrir, alCerrar, alEliminar } = propiedades;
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
      return (
        <Panel titulo={abierto.registro.nombre} alCerrar={alCerrar}>
          <DetalleRegistro
            registro={abierto.registro}
            servicio={servicio}
            alGuardar={({ id }) => {
              alAbrir({ tipo: 'GUARDADO', id });
            }}
          />
        </Panel>
      );
    case 'GUARDADO': {
      const alimento = activos.find(({ id }) => id === abierto.id);
      // Puede faltar si la otra persona lo acaba de eliminar.
      if (!alimento) return null;
      return (
        <Panel titulo={alimento.nombre} alCerrar={alCerrar}>
          <DetalleGuardado
            alimento={alimento}
            servicio={servicio}
            alTerminar={alCerrar}
            alEliminar={alEliminar}
          />
        </Panel>
      );
    }
  }
}
