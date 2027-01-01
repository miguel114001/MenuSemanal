import { Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { alimentoDe, type ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import { MEDIDAS, type Alimento, type Medida } from '../../dominio/alimentos/alimento';
import { FormularioAlimento } from '../alimentos/formulario-alimento';
import { usarBusqueda } from '../alimentos/usar-alimentos';
import { Campo } from '../comun/campo';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { escribirKcal } from '../comun/numeros';
import { Panel } from '../comun/panel';
import { TEXTOS } from '../comun/textos';
import { faltaPesoUnidad, lineaNueva, type LineaReceta } from './borrador-receta';

/** Pocos, para que el formulario no salte mientras se escribe. */
const MAXIMO_ENCONTRADOS = 6;

interface Propiedades {
  readonly lineas: readonly LineaReceta[];
  readonly alCambiar: (lineas: readonly LineaReceta[]) => void;
  /** Lo que se lee debajo del nombre, si hace falta. */
  readonly notaDe?: (linea: LineaReceta) => string | undefined;
}

export function LineasReceta({ lineas, alCambiar, notaDe }: Propiedades) {
  const { platos } = TEXTOS;
  const cambiar = (id: string, cambios: Partial<LineaReceta>) => {
    alCambiar(lineas.map((linea) => (linea.alimento.id === id ? { ...linea, ...cambios } : linea)));
  };
  return (
    <ul className="lista" aria-label={platos.ingredientes}>
      {lineas.map((linea) => {
        const { alimento, cantidad, medida, pesoUnidad } = linea;
        const { id, nombre, marca, unidad, activo } = alimento;
        const nota = notaDe?.(linea);
        return (
          <li key={id} className="ingrediente">
            <span className="fila-nombre">
              {nombre}
              {marca && <span className="tenue"> · {marca}</span>}
              {!activo && <span className="tenue"> · {platos.alimentoEliminado}</span>}
              {nota !== undefined && <span className="tenue ingrediente-nota">{nota}</span>}
            </span>
            <input
              // Recién elegido, solo falta escribir cuánto.
              autoFocus={cantidad === ''}
              value={cantidad}
              inputMode="decimal"
              autoComplete="off"
              aria-label={platos.cantidadDe(nombre)}
              onChange={(evento) => {
                cambiar(id, { cantidad: evento.target.value });
              }}
            />
            <select
              value={medida}
              aria-label={platos.medidaDe(nombre)}
              onChange={(evento) => {
                const elegida = MEDIDAS.find((una) => una === evento.target.value);
                if (elegida) cambiar(id, { medida: elegida });
              }}
            >
              {medidasDe(alimento).map((una) => (
                <option key={una} value={una}>
                  {una === 'UNIDADES' ? platos.unidadesCorto : textoDeMedida(una, unidad)}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="boton-icono"
              aria-label={platos.quitar(nombre)}
              onClick={() => {
                alCambiar(lineas.filter((otra) => otra !== linea));
              }}
            >
              <Trash2 aria-hidden />
            </button>
            {faltaPesoUnidad(linea) && (
              <Campo
                etiqueta={platos.pesoUnidadDe(nombre)}
                ayuda={platos.faltaPeso}
                unidad={textoDeMedida('BASE', unidad)}
                valor={pesoUnidad}
                alCambiar={(nuevo) => {
                  cambiar(id, { pesoUnidad: nuevo });
                }}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Las unidades se ofrecen siempre: si falta su peso, se pide ahí mismo. */
function medidasDe(alimento: Alimento): readonly Medida[] {
  return MEDIDAS.filter((medida) => medida === 'UNIDADES' || alimento.admite(medida));
}

export function textoDeMedida(medida: Medida, unidad: Alimento['unidad']): string {
  if (medida === 'UNIDADES') return TEXTOS.platos.unidades;
  return medida === 'MILILITROS' || unidad === 'MILILITROS' ? 'ml' : 'g';
}

interface PropiedadesBuscador {
  readonly servicio: ServicioAlimentos;
  readonly alElegir: (linea: LineaReceta) => void;
}

/** Va fuera del formulario del plato, porque puede abrir otro para añadir un alimento a mano. */
export function BuscadorIngredientes({ servicio, alElegir }: PropiedadesBuscador) {
  const [texto, setTexto] = useState('');
  const [aMano, setAMano] = useState(false);
  const { encontrados, error } = usarBusqueda(servicio, texto, undefined);
  const { alimentos, platos } = TEXTOS;

  const elegir = (alimento: Alimento) => {
    setTexto('');
    setAMano(false);
    alElegir(lineaNueva(alimento));
  };

  return (
    <div className="buscador-ingredientes">
      <label className="buscador">
        <Search aria-hidden />
        <input
          type="search"
          value={texto}
          placeholder={platos.buscarIngrediente}
          aria-label={platos.buscarIngrediente}
          onChange={(evento) => {
            setTexto(evento.target.value);
          }}
        />
      </label>
      {error !== undefined && <p role="alert">{mensajeDeError(error)}</p>}
      {encontrados && (
        <>
          <ul className="lista" aria-label={alimentos.resultados}>
            {encontrados.slice(0, MAXIMO_ENCONTRADOS).map((encontrado) => {
              const alimento = alimentoDe(encontrado);
              const { valoresPor100 } = alimento.fichas.actual;
              return (
                <li key={alimento.id}>
                  <button
                    type="button"
                    className="fila"
                    onClick={() => {
                      elegir(alimento);
                    }}
                  >
                    <span className="fila-nombre">
                      {alimento.nombre}
                      {alimento.marca && <span className="tenue"> · {alimento.marca}</span>}
                    </span>
                    <span className="fila-kcal">
                      <strong>{escribirKcal(valoresPor100.kcal)}</strong>
                      <span className="tenue">{alimentos.por100[alimento.unidad]}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {encontrados.length === 0 && <p>{alimentos.sinResultados(texto.trim())}</p>}
          {encontrados.length > MAXIMO_ENCONTRADOS && (
            <p className="tenue">{alimentos.hayMas(encontrados.length - MAXIMO_ENCONTRADOS)}</p>
          )}
          <button
            type="button"
            className="boton secundario"
            onClick={() => {
              setAMano(true);
            }}
          >
            <Plus aria-hidden />
            {alimentos.anadirNombre(texto.trim())}
          </button>
        </>
      )}
      {aMano && (
        <Panel
          titulo={alimentos.anadirAMano}
          alCerrar={() => {
            setAMano(false);
          }}
        >
          <FormularioAlimento
            nombreInicial={texto.trim()}
            alGuardar={async (datos) => {
              elegir(await servicio.crearManual(datos));
            }}
            alRecuperar={async (id) => {
              elegir(await servicio.recuperar(id));
            }}
          />
        </Panel>
      )}
    </div>
  );
}
