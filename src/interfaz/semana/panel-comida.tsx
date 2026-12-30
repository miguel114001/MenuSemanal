import { Copy, Trash2, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { LugarComida, ServicioMenu } from '../../aplicacion/servicio-menu';
import type { ServicioPlatos } from '../../aplicacion/servicio-platos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import type { Persona } from '../../dominio/hogar/hogar';
import type { HuecoComida } from '../../dominio/menu/hueco-comida';
import type { Contenido, Seleccion } from '../../dominio/menu/seleccion';
import { CampoDiferido } from '../comun/campo-diferido';
import { conMayuscula, escribirDia } from '../comun/fechas';
import { escribirKcal, escribirParaEditar, leerNumero } from '../comun/numeros';
import { Panel } from '../comun/panel';
import { Segmentos } from '../comun/segmentos';
import { TEXTOS } from '../comun/textos';
import { textoDeMedida } from '../platos/ingredientes-receta';
import type { PlatoCalculado } from '../platos/usar-platos';
import { ElegirContenido } from './elegir-contenido';
import type { Operar } from './usar-operaciones';
import type { Consulta } from './usar-semana';

const TODOS = 'TODOS';

interface Propiedades {
  readonly hueco: HuecoComida;
  readonly personas: readonly Persona[];
  readonly platos: readonly PlatoCalculado[];
  readonly alimentos: readonly Alimento[];
  readonly consulta: Consulta;
  readonly servicio: ServicioMenu;
  readonly servicioPlatos: ServicioPlatos;
  readonly servicioAlimentos: ServicioAlimentos;
  readonly operar: Operar;
  readonly alDuplicar: () => void;
  readonly alCerrar: () => void;
  /** Los avisos van dentro, porque el panel tapa el resto de la pantalla. */
  readonly children: ReactNode;
}

export function PanelComida(propiedades: Propiedades) {
  const { hueco, personas, platos, alimentos, consulta, servicio } = propiedades;
  const { servicioPlatos, servicioAlimentos, operar, alDuplicar, alCerrar, children } = propiedades;
  const [cambiandoId, setCambiandoId] = useState<string>();
  const { semana } = TEXTOS;
  const lugar: LugarComida = { fecha: hueco.fecha, tipo: hueco.tipo };
  const cambiando = cambiandoId === undefined ? undefined : hueco.seleccion(cambiandoId);

  const elegir = (contenido: Contenido, cantidad?: number) => {
    setCambiandoId(undefined);
    if (cambiando) {
      operar(
        () => servicio.sustituir(lugar, cambiando.id, contenido, cantidad),
        semana.hasCambiado(consulta.nombreDe(cambiando.contenido)),
      );
      return;
    }
    // Empieza siendo para todos, y se puede cambiar.
    const ids = personas.map(({ id }) => id);
    operar(() => servicio.agregar(lugar, contenido, ids, cantidad));
  };

  return (
    <Panel
      titulo={`${conMayuscula(escribirDia(hueco.fecha))}, ${TEXTOS.comidas[hueco.tipo].toLowerCase()}`}
      alCerrar={alCerrar}
    >
      {children}
      {!hueco.estaVacia() && (
        <>
          <ul className="puestos" aria-label={semana.enEstaComida}>
            {hueco.selecciones.map((seleccion) => (
              <li key={seleccion.id} className="tarjeta puesto">
                <Puesto
                  seleccion={seleccion}
                  lugar={lugar}
                  personas={personas}
                  alimentos={alimentos}
                  consulta={consulta}
                  servicio={servicio}
                  operar={operar}
                  cambiando={cambiando === seleccion}
                  alCambiarPorOtro={() => {
                    setCambiandoId(cambiando === seleccion ? undefined : seleccion.id);
                  }}
                />
              </li>
            ))}
          </ul>
          <div className="acciones">
            <button type="button" className="boton secundario" onClick={alDuplicar}>
              <Copy aria-hidden />
              {semana.duplicar}
            </button>
            <button
              type="button"
              className="boton peligro"
              onClick={() => {
                operar(() => servicio.vaciarComida(lugar), semana.hasVaciado);
              }}
            >
              <Trash2 aria-hidden />
              {semana.vaciar}
            </button>
          </div>
        </>
      )}
      <ElegirContenido
        key={cambiando?.id}
        enfocar={cambiando !== undefined}
        titulo={
          cambiando ? semana.cambiarPor(consulta.nombreDe(cambiando.contenido)) : semana.anadirAlgo
        }
        platos={platos}
        alimentos={alimentos}
        servicioPlatos={servicioPlatos}
        servicioAlimentos={servicioAlimentos}
        textoGuardar={cambiando ? semana.guardarYCambiar : semana.guardarYAnadir}
        alElegir={elegir}
      />
    </Panel>
  );
}

interface PropiedadesPuesto {
  readonly seleccion: Seleccion;
  readonly lugar: LugarComida;
  readonly personas: readonly Persona[];
  readonly alimentos: readonly Alimento[];
  readonly consulta: Consulta;
  readonly servicio: ServicioMenu;
  readonly operar: Operar;
  readonly cambiando: boolean;
  readonly alCambiarPorOtro: () => void;
}

/** Un plato o ingrediente ya puesto en la comida. Cada cambio se guarda solo. */
function Puesto(propiedades: PropiedadesPuesto) {
  const { seleccion, lugar, personas, alimentos, consulta, servicio, operar } = propiedades;
  const { cambiando, alCambiarPorOtro } = propiedades;
  const [conNota, setConNota] = useState(false);
  const [error, setError] = useState<string>();
  const { semana } = TEXTOS;
  const { id, contenido, nota = '' } = seleccion;
  const nombre = consulta.nombreDe(contenido);
  const suyas = personas.filter((persona) => seleccion.racionDe(persona.id));
  const paraTodos = suyas.length === personas.length;

  return (
    <>
      <div className="puesto-cabecera">
        <span className="fila-nombre">{nombre}</span>
        <button
          type="button"
          className="boton-icono"
          aria-label={TEXTOS.platos.quitar(nombre)}
          onClick={() => {
            operar(() => servicio.quitar(lugar, id), semana.hasQuitado(nombre));
          }}
        >
          <X aria-hidden />
        </button>
      </div>
      <Segmentos
        etiqueta={semana.paraQuien(nombre)}
        opciones={[
          { valor: TODOS, texto: semana.losDos },
          ...personas.map((persona) => ({ valor: persona.id, texto: persona.nombre })),
        ]}
        valor={paraTodos ? TODOS : suyas[0]?.id}
        alCambiar={(elegido) => {
          const ids = personas.map((persona) => persona.id);
          operar(() => servicio.asignar(lugar, id, elegido === TODOS ? ids : [elegido]));
        }}
      />
      <div className="cantidades">
        {suyas.map((persona) => {
          const cantidad = escribirParaEditar(seleccion.racionDe(persona.id)?.cantidad);
          const resultado = consulta.calcular((calculadora) =>
            calculadora.deSeleccion(seleccion, persona.id, lugar.fecha),
          );
          return (
            <CampoDiferido
              key={`${persona.id} ${cantidad}`}
              etiqueta={persona.nombre}
              ayuda={escribirKcal(resultado?.valores.kcal ?? null)}
              unidad={unidadDe(contenido, alimentos)}
              valor={cantidad}
              alGuardar={(texto) => {
                const nueva = leerNumero(texto);
                setError(nueva ? undefined : TEXTOS.numeroMayorQueCero);
                if (nueva) {
                  operar(() => servicio.cambiarRaciones(lugar, id, persona.id, nueva));
                }
              }}
            />
          );
        })}
      </div>
      {error && <p role="alert">{error}</p>}
      {(conNota || nota !== '') && (
        <CampoDiferido
          key={nota}
          etiqueta={semana.nota}
          valor={nota}
          alGuardar={(texto) => {
            const nueva = texto.trim() === '' ? undefined : texto.trim();
            setConNota(false);
            operar(() => servicio.cambiarNota(lugar, id, nueva));
          }}
        />
      )}
      <div className="acciones">
        <button
          type="button"
          className="enlace"
          aria-pressed={cambiando}
          aria-label={semana.cambiarPor(nombre)}
          onClick={alCambiarPorOtro}
        >
          {semana.cambiar}
        </button>
        {!conNota && nota === '' && (
          <button
            type="button"
            className="enlace"
            onClick={() => {
              setConNota(true);
            }}
          >
            {semana.anadirNota}
          </button>
        )}
      </div>
    </>
  );
}

function unidadDe(contenido: Contenido, alimentos: readonly Alimento[]): string {
  if (contenido.tipo === 'PLATO') return TEXTOS.semana.raciones;
  const alimento = alimentos.find(({ id }) => id === contenido.alimentoId);
  return textoDeMedida(contenido.medida, alimento?.unidad ?? 'GRAMOS');
}
