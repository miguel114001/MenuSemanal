import { useState, type SyntheticEvent } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { AlimentosElegidos } from '../../aplicacion/servicio-perfiles';
import { presenciaDe } from '../../dominio/alimentos/delicados';
import { MetaImposibleError } from '../../dominio/comun/errores';
import { Fecha } from '../../dominio/comun/fecha';
import {
  metaDe,
  objetivosDisponibles,
  type ResultadoMeta,
} from '../../dominio/perfil/calcular-meta';
import { PATOLOGIAS } from '../../dominio/perfil/patologias';
import { ACTIVIDADES, OBJETIVOS, RITMOS, SEXOS, type Perfil } from '../../dominio/perfil/perfil';
import { Campo } from '../comun/campo';
import { escribirFechaDe } from '../comun/fechas';
import { escribirGramosEnteros, escribirKcal, escribirKilos } from '../comun/numeros';
import { Segmentos } from '../comun/segmentos';
import { TEXTOS } from '../comun/textos';
import { usarIntento } from '../comun/usar-intento';
import { borradorDe, leerBorrador, type BorradorPerfil } from './borrador-perfil';
import { ElegirAlimentos } from './elegir-alimentos';

interface Propiedades {
  /** Sin él, se rellena por primera vez. */
  readonly perfil: Perfil | undefined;
  readonly elegidos: AlimentosElegidos;
  readonly servicioAlimentos: ServicioAlimentos;
  readonly alGuardar: (perfil: Perfil, elegidos: AlimentosElegidos) => Promise<void>;
}

export function FormularioPerfil(propiedades: Propiedades) {
  const { perfil, servicioAlimentos, alGuardar } = propiedades;
  const [borrador, setBorrador] = useState(() => borradorDe(perfil));
  const [excluidos, setExcluidos] = useState(propiedades.elegidos.excluidos);
  const [tolerados, setTolerados] = useState(propiedades.elegidos.tolerados);
  const { avisar, intentar, resultado } = usarIntento(
    () => Promise.resolve(),
    [borrador, excluidos, tolerados],
  );
  const { perfil: textos, motivos } = TEXTOS.sugerencias;
  const hoy = Fecha.hoy();
  const pesos = perfil?.datos.pesos ?? [];
  const leido = leerBorrador(borrador, pesos, hoy);
  // Para saber qué objetivos ofrecer basta con el resto de los datos.
  const sinObjetivo = leerBorrador({ ...borrador, objetivo: 'MANTENER', aMano: false }, pesos, hoy);
  const disponibles = sinObjetivo.perfil && objetivosDisponibles(sinObjetivo.perfil, hoy);

  const cambiar = (cambios: Partial<BorradorPerfil>) => {
    setBorrador((anterior) => ({ ...anterior, ...cambios }));
  };
  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    if (!leido.perfil) {
      avisar(leido.falta);
      return;
    }
    const nuevo = leido.perfil;
    const meta = metaSegura(nuevo, hoy);
    // Lo que se puede corregir aquí no se guarda. Lo demás se guarda sin objetivo.
    if (meta === undefined) {
      avisar(textos.metaImposible);
    } else if (
      meta.tipo === 'SIN_META' &&
      (meta.motivo === 'OBJETIVO_NO_DISPONIBLE' || meta.motivo === 'DEMASIADO_BAJA')
    ) {
      avisar(motivos[meta.motivo]);
    } else {
      intentar(() => alGuardar(nuevo.conComidas(perfil?.datos.comidas), { excluidos, tolerados }));
    }
  };

  return (
    <form className="formulario" onSubmit={enviar}>
      <p className="tenue">{textos.privado}</p>
      <Campo
        etiqueta={textos.nacimiento}
        tipo="date"
        maximo={hoy.aTexto()}
        valor={borrador.nacimiento}
        alCambiar={(nacimiento) => {
          cambiar({ nacimiento });
        }}
      />
      <Campo
        etiqueta={textos.altura}
        unidad="cm"
        valor={borrador.altura}
        alCambiar={(altura) => {
          cambiar({ altura });
        }}
      />
      {perfil ? (
        <p>
          {textos.pesoActual(
            escribirKilos(perfil.peso.kilos),
            escribirFechaDe(perfil.peso.fecha.aTexto()),
          )}
        </p>
      ) : (
        <Campo
          etiqueta={textos.peso}
          unidad="kg"
          valor={borrador.peso}
          alCambiar={(peso) => {
            cambiar({ peso });
          }}
        />
      )}
      <div className="campo">
        <strong aria-hidden>{textos.sexo}</strong>
        <Segmentos
          etiqueta={textos.sexo}
          opciones={SEXOS.map((valor) => ({ valor, texto: textos.sexos[valor] }))}
          valor={borrador.sexo}
          alCambiar={(sexo) => {
            cambiar({ sexo });
          }}
        />
      </div>
      <fieldset className="opciones explicadas">
        <legend>{textos.actividad}</legend>
        <p className="tenue">{textos.ayudaActividad}</p>
        {ACTIVIDADES.map((actividad) => (
          <label key={actividad}>
            <input
              type="radio"
              name="actividad"
              checked={borrador.actividad === actividad}
              onChange={() => {
                cambiar({ actividad });
              }}
            />
            <span>
              {textos.actividades[actividad]}
              <small className="tenue">{textos.ejemplos[actividad]}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <Casilla
        texto={textos.fuerza}
        marcada={borrador.entrenaFuerza}
        alCambiar={(entrenaFuerza) => {
          cambiar({ entrenaFuerza });
        }}
      />
      <div className="campo">
        <strong aria-hidden>{textos.objetivo}</strong>
        <Segmentos
          etiqueta={textos.objetivo}
          opciones={OBJETIVOS.map((valor) => ({
            valor,
            texto: textos.objetivos[valor],
            desactivada: disponibles?.has(valor) === false,
          }))}
          valor={borrador.objetivo}
          alCambiar={(objetivo) => {
            cambiar({ objetivo });
          }}
        />
        {disponibles?.has('PERDER_GRASA') === false && (
          <small className="tenue">{textos.sinPerder}</small>
        )}
        {disponibles?.has('GANAR_MUSCULO') === false && (
          <small className="tenue">{textos.sinGanar}</small>
        )}
      </div>
      {borrador.objetivo !== undefined && borrador.objetivo !== 'MANTENER' && (
        <div className="campo">
          <strong aria-hidden>{textos.ritmo}</strong>
          <Segmentos
            etiqueta={textos.ritmo}
            opciones={RITMOS.map((valor) => ({ valor, texto: textos.ritmos[valor] }))}
            valor={borrador.ritmo}
            alCambiar={(ritmo) => {
              cambiar({ ritmo });
            }}
          />
        </div>
      )}
      <fieldset className="opciones explicadas">
        <legend>{textos.salud}</legend>
        <Casilla
          texto={textos.necesitaProfesional}
          explicacion={textos.situaciones}
          marcada={borrador.necesitaProfesional}
          alCambiar={(necesitaProfesional) => {
            cambiar({ necesitaProfesional });
          }}
        />
      </fieldset>
      <fieldset className="opciones explicadas">
        <legend>{textos.patologias}</legend>
        <p className="tenue">{textos.ayudaPatologias}</p>
        {PATOLOGIAS.map((patologia) => (
          <Casilla
            key={patologia}
            texto={textos.nombresPatologias[patologia]}
            marcada={borrador.patologias.includes(patologia)}
            alCambiar={(marcada) => {
              cambiar({
                patologias: PATOLOGIAS.filter((una) =>
                  una === patologia ? marcada : borrador.patologias.includes(una),
                ),
              });
            }}
          />
        ))}
        {borrador.patologias.includes('OVARIO_POLIQUISTICO') && (
          <p className="nota">{textos.avisoOvario}</p>
        )}
      </fieldset>
      {borrador.patologias.includes('INTOLERANCIA_LACTOSA') && (
        <ElegirAlimentos
          textos={textos.tolerados}
          elegidos={tolerados}
          alCambiar={setTolerados}
          servicio={servicioAlimentos}
          valen={(alimento) => presenciaDe(alimento, 'lactosa') !== 'NO_LLEVA'}
        />
      )}
      <ElegirAlimentos
        textos={textos.excluidos}
        elegidos={excluidos}
        alCambiar={setExcluidos}
        servicio={servicioAlimentos}
      />
      <ObjetivoCalculado
        perfil={sinMetaAMano(borrador, pesos, hoy)}
        hoy={hoy}
        aMano={borrador.aMano}
        alCambiarAMano={(aMano) => {
          cambiar({ aMano });
        }}
      />
      {borrador.aMano && (
        <fieldset className="nutrientes">
          <legend>{textos.aManoTitulo}</legend>
          <Campo
            etiqueta={textos.kcal}
            unidad="kcal"
            valor={borrador.kcal}
            alCambiar={(kcal) => {
              cambiar({ kcal });
            }}
          />
          <Campo
            etiqueta={textos.proteinas}
            unidad="g"
            valor={borrador.proteinas}
            alCambiar={(proteinas) => {
              cambiar({ proteinas });
            }}
          />
        </fieldset>
      )}
      <div className="guardar">
        {resultado}
        <button type="submit" className="boton">
          {TEXTOS.guardar}
        </button>
      </div>
    </form>
  );
}

/** El calculado se sigue viendo aunque haya otro escrito a mano. */
function sinMetaAMano(borrador: BorradorPerfil, ...resto: [Perfil['datos']['pesos'], Fecha]) {
  return leerBorrador({ ...borrador, aMano: false }, ...resto).perfil;
}

/** `undefined` si lo escrito a mano no puede ser. */
function metaSegura(perfil: Perfil, hoy: Fecha): ResultadoMeta | undefined {
  try {
    return metaDe(perfil, hoy);
  } catch (error) {
    if (error instanceof MetaImposibleError) return undefined;
    throw error;
  }
}

interface PropiedadesObjetivo {
  readonly perfil: Perfil | undefined;
  readonly hoy: Fecha;
  readonly aMano: boolean;
  readonly alCambiarAMano: (aMano: boolean) => void;
}

/** Se recalcula mientras se escribe, antes de guardar nada. */
function ObjetivoCalculado({ perfil, hoy, aMano, alCambiarAMano }: PropiedadesObjetivo) {
  const { perfil: textos, motivos, orientacion } = TEXTOS.sugerencias;
  const calculado = perfil && metaDe(perfil, hoy);
  return (
    <div className="resumen" aria-live="polite">
      <span>{textos.calculado}</span>
      {!calculado && <span className="tenue">{textos.faltan}</span>}
      {calculado?.tipo === 'META' && (
        <strong>
          {textos.meta(
            escribirKcal(calculado.meta.kcal),
            escribirGramosEnteros(calculado.meta.proteinas),
          )}
        </strong>
      )}
      {calculado?.tipo === 'SIN_META' && <span>{motivos[calculado.motivo]}</span>}
      <span className="tenue">{orientacion}</span>
      <button
        type="button"
        className="enlace"
        onClick={() => {
          alCambiarAMano(!aMano);
        }}
      >
        {aMano ? textos.usarCalculado : textos.aMano}
      </button>
    </div>
  );
}

interface PropiedadesCasilla {
  readonly texto: string;
  readonly explicacion?: string;
  readonly marcada: boolean;
  readonly alCambiar: (marcada: boolean) => void;
}

function Casilla({ texto, explicacion, marcada, alCambiar }: PropiedadesCasilla) {
  return (
    <label className="casilla">
      <input
        type="checkbox"
        checked={marcada}
        onChange={(evento) => {
          alCambiar(evento.target.checked);
        }}
      />
      <span>
        {texto}
        {explicacion && <small className="tenue">{explicacion}</small>}
      </span>
    </label>
  );
}
