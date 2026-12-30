import { useState, type SyntheticEvent } from 'react';
import type { AlimentoManual } from '../../aplicacion/servicio-alimentos';
import type { Alimento, Unidad } from '../../dominio/alimentos/alimento';
import { NombreRepetidoError } from '../../dominio/comun/errores';
import { NUTRIENTES, type Nutriente } from '../../dominio/nutricion/valores-nutricionales';
import { Campo } from '../comun/campo';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { escribirParaEditar, leerNumero } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  /** El que se edita. Sin él, se añade uno nuevo. */
  readonly alimento?: Alimento;
  readonly nombreInicial?: string;
  readonly alGuardar: (datos: AlimentoManual) => Promise<void>;
  readonly alRecuperar: (id: string) => Promise<void>;
}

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
  const [valores, setValores] = useState<Record<Nutriente, string>>({
    kcal: escribirParaEditar(ficha?.valoresPor100.kcal),
    proteinas: escribirParaEditar(ficha?.valoresPor100.proteinas),
    hidratos: escribirParaEditar(ficha?.valoresPor100.hidratos),
    grasas: escribirParaEditar(ficha?.valoresPor100.grasas),
  });
  const [mensaje, setMensaje] = useState<string>();
  const [eliminadoId, setEliminadoId] = useState<string>();
  const { alimentos } = TEXTOS;
  const simbolo = unidad === 'GRAMOS' ? 'g' : 'ml';

  const intentar = (accion: Promise<void>) => {
    setMensaje(undefined);
    setEliminadoId(undefined);
    accion.catch((error: unknown) => {
      const recuperable = error instanceof NombreRepetidoError && error.sePuedeRecuperar;
      setMensaje(recuperable ? alimentos.yaEliminado : mensajeDeError(error));
      if (recuperable) setEliminadoId(error.existenteId);
    });
  };

  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    const [kcal, proteinas, hidratos, grasas] = NUTRIENTES.map((uno) => leerNumero(valores[uno]));
    const cantidadPorUnidad = leerNumero(peso);
    if (
      kcal === undefined ||
      proteinas === undefined ||
      hidratos === undefined ||
      grasas === undefined ||
      cantidadPorUnidad === undefined
    ) {
      setMensaje(TEXTOS.numeroNoValido);
      return;
    }
    // Quitarlo dejaría sin calcular las recetas que ya usan unidades.
    if (cantidadPorUnidad === 0 || (cantidadPorUnidad === null && ficha?.cantidadPorUnidad)) {
      setMensaje(alimentos.faltaPesoUnidad);
      return;
    }
    intentar(
      alGuardar({
        nombre,
        marca,
        unidad,
        valoresPor100: { kcal, proteinas, hidratos, grasas },
        cantidadPorUnidad: cantidadPorUnidad ?? undefined,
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
      <p className="tenue">{alimento ? alimentos.avisoCorregir : alimentos.avisoVacios}</p>
      <Campo
        etiqueta={alimentos.pesoUnidad}
        ayuda={alimentos.ayudaPesoUnidad}
        unidad={simbolo}
        valor={peso}
        alCambiar={setPeso}
      />
      {mensaje && <p role="alert">{mensaje}</p>}
      {eliminadoId !== undefined && (
        <button
          type="button"
          className="boton secundario"
          onClick={() => {
            intentar(alRecuperar(eliminadoId));
          }}
        >
          {alimentos.recuperar}
        </button>
      )}
      <button type="submit" className="boton">
        {TEXTOS.guardar}
      </button>
    </form>
  );
}
