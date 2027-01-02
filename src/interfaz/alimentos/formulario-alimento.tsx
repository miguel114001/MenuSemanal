import { useState, type SyntheticEvent } from 'react';
import type { AlimentoManual } from '../../aplicacion/servicio-alimentos';
import type { Alimento, Unidad } from '../../dominio/alimentos/alimento';
import { DELICADOS, type Marcas, type Presencia } from '../../dominio/alimentos/delicados';
import {
  COMPLEMENTARIOS,
  NUTRIENTES,
  type Complementario,
  type Nutriente,
} from '../../dominio/nutricion/valores-nutricionales';
import { Campo } from '../comun/campo';
import { escribirParaEditar, leerNumero } from '../comun/numeros';
import { Segmentos } from '../comun/segmentos';
import { TEXTOS } from '../comun/textos';
import { usarIntento } from '../comun/usar-intento';

interface Propiedades {
  /** El que se edita. Sin él, se añade uno nuevo. */
  readonly alimento?: Alimento;
  readonly nombreInicial?: string;
  readonly alGuardar: (datos: AlimentoManual) => Promise<void>;
  readonly alRecuperar: (id: string) => Promise<void>;
}

const PRESENCIAS = ['LLEVA', 'NO_LLEVA', 'SIN_CONFIRMAR'] as const;

/** Para los alimentos que no están en las tablas. */
export function FormularioAlimento({
  alimento,
  nombreInicial = '',
  alGuardar,
  alRecuperar,
}: Propiedades) {
  const ficha = alimento?.fichas.actual;
  const [nombre, setNombre] = useState(alimento?.nombre ?? nombreInicial);
  const [marca, setMarca] = useState(alimento?.marca ?? '');
  const [unidad, setUnidad] = useState<Unidad>(alimento?.unidad ?? 'GRAMOS');
  const [peso, setPeso] = useState(escribirParaEditar(ficha?.cantidadPorUnidad));
  const [valores, setValores] = useState<Record<Nutriente | Complementario, string>>({
    kcal: escribirParaEditar(ficha?.valoresPor100.kcal),
    proteinas: escribirParaEditar(ficha?.valoresPor100.proteinas),
    hidratos: escribirParaEditar(ficha?.valoresPor100.hidratos),
    grasas: escribirParaEditar(ficha?.valoresPor100.grasas),
    fibra: escribirParaEditar(ficha?.valoresPor100.fibra),
    saturadas: escribirParaEditar(ficha?.valoresPor100.saturadas),
    sal: escribirParaEditar(ficha?.valoresPor100.sal),
  });
  const [marcas, setMarcas] = useState<Marcas>(ficha?.marcas ?? {});
  const { avisar, intentar, resultado } = usarIntento(alRecuperar, [
    nombre,
    marca,
    unidad,
    peso,
    valores,
    marcas,
  ]);
  const { alimentos } = TEXTOS;
  const simbolo = unidad === 'GRAMOS' ? 'g' : 'ml';

  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    const [kcal, proteinas, hidratos, grasas] = NUTRIENTES.map((uno) => leerNumero(valores[uno]));
    const [fibra, saturadas, sal] = COMPLEMENTARIOS.map((uno) => leerNumero(valores[uno]));
    const cantidadPorUnidad = leerNumero(peso);
    if (
      kcal === undefined ||
      proteinas === undefined ||
      hidratos === undefined ||
      grasas === undefined ||
      fibra === undefined ||
      saturadas === undefined ||
      sal === undefined ||
      cantidadPorUnidad === undefined
    ) {
      avisar(TEXTOS.numeroNoValido);
      return;
    }
    // Quitarlo dejaría sin calcular las recetas que ya usan unidades.
    if (cantidadPorUnidad === 0 || (cantidadPorUnidad === null && ficha?.cantidadPorUnidad)) {
      avisar(alimentos.faltaPesoUnidad);
      return;
    }
    intentar(() =>
      alGuardar({
        nombre,
        marca,
        unidad,
        valoresPor100: { kcal, proteinas, hidratos, grasas, fibra, saturadas, sal },
        cantidadPorUnidad: cantidadPorUnidad ?? undefined,
        marcas,
      }),
    );
  };

  return (
    <form className="formulario" onSubmit={enviar}>
      <Campo etiqueta={alimentos.nombre} valor={nombre} alCambiar={setNombre} obligatorio />
      <Campo etiqueta={alimentos.marca} valor={marca} alCambiar={setMarca} />
      {!alimento && (
        <fieldset className="opciones">
          <legend>{alimentos.valoresPor}</legend>
          {(['GRAMOS', 'MILILITROS'] as const).map((opcion) => (
            <label key={opcion}>
              <input
                type="radio"
                name="unidad"
                checked={unidad === opcion}
                onChange={() => {
                  setUnidad(opcion);
                }}
              />
              {alimentos.cien[opcion]}
            </label>
          ))}
        </fieldset>
      )}
      <fieldset className="nutrientes">
        <legend>{alimentos.valoresDeLaEtiqueta(alimentos.por100[unidad])}</legend>
        {NUTRIENTES.map((nutriente) => (
          <Campo
            key={nutriente}
            etiqueta={alimentos.nutrientes[nutriente]}
            unidad={nutriente === 'kcal' ? 'kcal' : 'g'}
            valor={valores[nutriente]}
            alCambiar={(valor) => {
              setValores((anteriores) => ({ ...anteriores, [nutriente]: valor }));
            }}
          />
        ))}
      </fieldset>
      <fieldset className="nutrientes">
        <legend>{alimentos.complementarios}</legend>
        {COMPLEMENTARIOS.map((cual) => (
          <Campo
            key={cual}
            etiqueta={alimentos.nutrientes[cual]}
            unidad="g"
            valor={valores[cual]}
            alCambiar={(valor) => {
              setValores((anteriores) => ({ ...anteriores, [cual]: valor }));
            }}
          />
        ))}
      </fieldset>
      <p className="tenue">{alimento ? alimentos.avisoCorregir : alimentos.avisoVacios}</p>
      <Campo
        etiqueta={alimentos.pesoUnidad}
        ayuda={alimentos.ayudaPesoUnidad}
        unidad={simbolo}
        valor={peso}
        alCambiar={setPeso}
      />
      <fieldset className="marcas">
        <legend>{alimentos.marcas}</legend>
        {DELICADOS.map((cual) => (
          <div key={cual}>
            <span aria-hidden>{alimentos.delicados[cual]}</span>
            <Segmentos
              etiqueta={alimentos.delicados[cual]}
              opciones={PRESENCIAS.map((valor) => ({ valor, texto: alimentos.presencias[valor] }))}
              valor={aPresencia(marcas[cual])}
              alCambiar={(valor) => {
                setMarcas((anteriores) => ({ ...anteriores, [cual]: dePresencia(valor) }));
              }}
            />
          </div>
        ))}
        <p className="tenue">{alimentos.ayudaMarcas}</p>
      </fieldset>
      <div className="guardar">
        {resultado}
        <button type="submit" className="boton">
          {TEXTOS.guardar}
        </button>
      </div>
    </form>
  );
}

function aPresencia(marca: boolean | undefined): Presencia {
  if (marca === undefined) return 'SIN_CONFIRMAR';
  return marca ? 'LLEVA' : 'NO_LLEVA';
}

function dePresencia(presencia: Presencia): boolean | undefined {
  return presencia === 'SIN_CONFIRMAR' ? undefined : presencia === 'LLEVA';
}
