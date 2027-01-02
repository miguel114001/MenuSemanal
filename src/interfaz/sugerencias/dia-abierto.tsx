import { useState } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { ServicioMenu } from '../../aplicacion/servicio-menu';
import type { Alimento } from '../../dominio/alimentos/alimento';
import { Fecha } from '../../dominio/comun/fecha';
import type { Persona } from '../../dominio/hogar/hogar';
import type { MenuDia } from '../../dominio/menu/menu-semanal';
import type { TipoComida } from '../../dominio/menu/tipo-comida';
import type { ObjetivoDiario } from '../../dominio/perfil/objetivo-diario';
import type { Plato } from '../../dominio/platos/plato';
import {
  aplicarCambios,
  cumple,
  type Propuesta,
  type ResultadoPersona,
} from '../../dominio/sugerencias/ajustar-dia';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { escribirKcal } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';
import { colorDe } from '../semana/personas';
import { usarOperaciones } from '../semana/usar-operaciones';
import { ComidasDelDia } from './comidas-del-dia';
import { EstadoDelDia } from './estado-del-dia';
import { usarSugerencia } from './usar-sugerencia';

interface Propiedades {
  readonly dia: MenuDia;
  readonly personas: readonly Persona[];
  /** Las del filtro. */
  readonly visibles: readonly Persona[];
  readonly objetivos: readonly ObjetivoDiario[];
  readonly platos: readonly Plato[];
  readonly alimentos: readonly Alimento[];
  readonly servicioMenu: ServicioMenu;
  readonly servicioAlimentos: ServicioAlimentos;
  /** Por qué una persona no tiene objetivo. */
  readonly sinMeta: (persona: Persona) => string;
}

/** El estado de un día y los cambios que se proponen. Lo fijado se olvida al cambiar de día. */
export function DiaAbierto(propiedades: Propiedades) {
  const { dia, personas, visibles, objetivos, servicioMenu, servicioAlimentos } = propiedades;
  const [fijados, setFijados] = useState<ReadonlySet<string>>(new Set());
  const [descartadas, setDescartadas] = useState<ReadonlySet<TipoComida>>(new Set());
  const [aplicando, setAplicando] = useState(false);
  const { operar, avisos } = usarOperaciones(servicioMenu);
  const { consulta, propuesta, error } = usarSugerencia({
    dia,
    personaIds: visibles.map(({ id }) => id),
    objetivos,
    fijados,
    platos: propiedades.platos,
    alimentos: propiedades.alimentos,
    servicio: servicioAlimentos,
  });
  const { sugerencias } = TEXTOS;
  const elegidos = propuesta?.cambios.filter(({ tipo }) => !descartadas.has(tipo)) ?? [];
  const elegidas = new Set(elegidos.map(({ tipo }) => tipo));
  const despues = elegidos.length > 0 ? aplicarCambios(dia, elegidos) : undefined;
  const totalDe = (deCual: MenuDia, id: string) =>
    deCual.huecos.some((hueco) => hueco.selecciones.some((una) => una.racionDe(id)))
      ? consulta.calcular((calculadora) => calculadora.deDia(deCual, id))
      : undefined;

  const aplicar = () => {
    setAplicando(true);
    operar(async () => {
      try {
        for (const { antes, despues: nueva } of elegidos) {
          const { contenido } = nueva;
          if (antes || contenido.tipo !== 'ALIMENTO') continue;
          const alimento = consulta.calcular((una) => una.alimento(contenido.alimentoId));
          if (alimento) await servicioAlimentos.guardarUsado(alimento);
        }
        return await servicioMenu.aplicarSugerencia(dia, elegidos);
      } finally {
        setAplicando(false);
      }
    }, sugerencias.ajuste.aplicados);
  };

  return (
    <div className="sugerencias">
      <div className="estados">
        {visibles.map((persona) => {
          const { id, nombre } = persona;
          const ahora = totalDe(dia, id);
          const total = despues ? totalDe(despues, id) : ahora;
          const resultado = propuesta?.personas.find(({ personaId }) => personaId === id);
          const todoElegido = despues && elegidos.length === propuesta?.cambios.length;
          const noLlega =
            todoElegido && resultado?.meta && total && !cumple(total.valores, resultado.meta);
          return (
            <EstadoDelDia
              key={id}
              nombre={nombre}
              color={colorDe(personas, id)}
              meta={objetivos.find(({ personaId }) => personaId === id)?.metas.vigenteEn(dia.fecha)}
              sinMeta={<p>{propiedades.sinMeta(persona)}</p>}
              total={total}
              antes={ahora}
              notas={[
                ...(resultado ? escribirPendientes(nombre, resultado) : []),
                ...(noLlega ? [sugerencias.ajuste.noLlega(nombre)] : []),
              ]}
            />
          );
        })}
        <p className="tenue">{sugerencias.orientacion}</p>
      </div>
      {dia.huecos.every((hueco) => hueco.estaVacia()) ? (
        <div className="vacio">
          <p>{sugerencias.vacio}</p>
          <a href="#semana">{sugerencias.planificar}</a>
        </div>
      ) : (
        <div className="propuesta">
          {error !== undefined && <p role="alert">{mensajeDeError(error)}</p>}
          <Resumen dia={dia} propuesta={propuesta} />
          <ComidasDelDia
            dia={dia}
            personas={personas}
            visibles={visibles}
            objetivos={objetivos}
            consulta={consulta}
            propuesta={propuesta}
            elegidas={elegidas}
            alElegir={(tipo) => {
              setDescartadas(alternar(descartadas, tipo));
            }}
            fijados={fijados}
            alFijar={(cual) => {
              setFijados(alternar(fijados, cual));
            }}
          />
          {(propuesta?.cambios.length ?? 0) > 0 && (
            <div className="barra-eleccion">
              <strong>{sugerencias.ajuste.elegidas(elegidas.size)}</strong>
              <button
                type="button"
                className="boton"
                disabled={aplicando || elegidas.size === 0}
                onClick={aplicar}
              >
                {sugerencias.ajuste.aplicar}
              </button>
            </div>
          )}
        </div>
      )}
      {avisos}
    </div>
  );
}

/** Por qué no se propone nada, si no se propone nada. */
function Resumen({
  dia,
  propuesta,
}: {
  readonly dia: MenuDia;
  readonly propuesta: Propuesta | undefined;
}) {
  const { pasado, ajuste } = TEXTOS.sugerencias;
  if (dia.fecha.esAnteriorA(Fecha.hoy())) return <p className="tenue">{pasado}</p>;
  const calculadas = propuesta?.personas.filter(({ situacion }) => situacion === 'CALCULADA') ?? [];
  if (calculadas.length === 0 || propuesta?.cambios.length !== 0) return null;
  return (
    <p className="nota">
      {calculadas.every(({ yaCumple }) => yaCumple) ? ajuste.yaCumple : ajuste.sinMejora}
    </p>
  );
}

function escribirPendientes(nombre: string, { pendientes, meta }: ResultadoPersona): string[] {
  if (!meta || pendientes.length === 0) return [];
  const { ajuste } = TEXTOS.sugerencias;
  const comidas = pendientes.map((tipo) => ajuste.comidas[tipo]);
  return [ajuste.pendientes(nombre, comidas, escribirKcal(meta.kcal))];
}

function alternar<T>(conjunto: ReadonlySet<T>, cual: T): ReadonlySet<T> {
  const nuevo = new Set(conjunto);
  if (!nuevo.delete(cual)) nuevo.add(cual);
  return nuevo;
}
