import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import { correccionDe } from '../../dominio/alimentos/correcciones';
import { gramosPorMililitro } from '../../dominio/alimentos/densidades';
import { idDeRegistro, type RegistroFuente } from '../../dominio/alimentos/fuente-alimentos';
import { loCompletado } from '../../dominio/alimentos/valores-completados';
import type { DatosNutricionales } from '../../dominio/nutricion/valores-nutricionales';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { escribirGramos } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';
import { EliminarAlimento } from './eliminar-alimento';
import { FormularioAlimento } from './formulario-alimento';
import { PesoUnidad } from './peso-unidad';
import { TablaValores } from '../comun/tabla-valores';

interface DeTabla {
  readonly registro: RegistroFuente;
  readonly servicio: ServicioAlimentos;
  readonly alGuardar: (alimento: Alimento) => void;
}

/** Un ingrediente de las tablas que todavía no se ha usado. */
export function DetalleRegistro({ registro, servicio, alGuardar }: DeTabla) {
  const [error, setError] = useState<string>();
  return (
    <>
      <p className="tenue">{TEXTOS.alimentos.origenFijo(registro.origen)}</p>
      <TablaValores valores={registro.valoresPor100} titulo={TEXTOS.alimentos.por100.GRAMOS} />
      <Completados id={idDeRegistro(registro)} valores={registro.valoresPor100} />
      <Equivalencia id={idDeRegistro(registro)} />
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        className="boton"
        onClick={() => {
          servicio.guardarDeFuente(registro).then(alGuardar, (fallo: unknown) => {
            setError(mensajeDeError(fallo));
          });
        }}
      >
        <Plus aria-hidden />
        {TEXTOS.alimentos.anadirALista}
      </button>
    </>
  );
}

interface Guardado {
  readonly alimento: Alimento;
  readonly servicio: ServicioAlimentos;
  readonly alTerminar: () => void;
  readonly alEliminar: (alimento: Alimento) => void;
}

/** Uno ya usado o añadido. Solo se edita entero si no viene de las tablas. */
export function DetalleGuardado({ alimento, servicio, alTerminar, alEliminar }: Guardado) {
  const { id, unidad, fichas } = alimento;
  if (alimento.esFijo) {
    const { origen, valoresPor100, cantidadPorUnidad } = fichas.actual;
    return (
      <>
        <p className="tenue">{TEXTOS.alimentos.origenFijo(origen)}</p>
        <TablaValores valores={valoresPor100} titulo={TEXTOS.alimentos.por100[unidad]} />
        <Completados id={id} valores={valoresPor100} />
        <Equivalencia id={id} />
        <PesoUnidad
          inicial={cantidadPorUnidad}
          alGuardar={(gramos) => servicio.indicarCantidadPorUnidad(id, gramos)}
        />
      </>
    );
  }
  return (
    <>
      <FormularioAlimento
        alimento={alimento}
        alGuardar={async (datos) => {
          await servicio.editarManual(id, datos);
          alTerminar();
        }}
        alRecuperar={async (eliminadoId) => {
          await servicio.recuperar(eliminadoId);
          alTerminar();
        }}
      />
      <EliminarAlimento
        buscarPlatos={async () => (await servicio.platosQueLoUsan(id)).map(({ nombre }) => nombre)}
        alEliminar={async () => {
          await servicio.eliminar(id);
          alEliminar(alimento);
        }}
      />
    </>
  );
}

interface DeCompletados {
  readonly id: string;
  readonly valores: DatosNutricionales;
}

/** De dónde sale cada valor que no es el que da BEDCA como número. */
function Completados({ id, valores }: DeCompletados) {
  const correccion = correccionDe(id);
  if (correccion) {
    return <p className="tenue">{TEXTOS.alimentos.corregido(correccion.ciqual)}</p>;
  }
  const completado = loCompletado(id, valores);
  if (!completado) return null;
  const { nutrientes, trazas, deCiqual } = TEXTOS.alimentos;
  const nombres = completado.nutrientes
    .map((nutriente) => nutrientes[nutriente].toLowerCase())
    .join(', ');
  return (
    <p className="tenue">
      {completado.ciqual === undefined ? trazas(nombres) : deCiqual(nombres, completado.ciqual)}
    </p>
  );
}

function Equivalencia({ id }: { readonly id: string }) {
  const densidad = gramosPorMililitro(id);
  if (densidad === undefined) return null;
  return <p className="tenue">{TEXTOS.alimentos.equivalencia(escribirGramos(densidad * 100))}</p>;
}
