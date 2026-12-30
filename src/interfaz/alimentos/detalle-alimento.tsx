import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { Alimento, Origen } from '../../dominio/alimentos/alimento';
import { gramosPorMililitro } from '../../dominio/alimentos/densidades';
import { idDeRegistro, type RegistroFuente } from '../../dominio/alimentos/fuente-alimentos';
import { valorPropioDe } from '../../dominio/alimentos/tabla-propia';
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
      <p className="tenue">{textoDeOrigen(registro.enTablaPropia ? 'PROPIA' : registro.origen)}</p>
      <TablaValores valores={registro.valoresPor100} titulo={TEXTOS.alimentos.por100.GRAMOS} />
      <Procedencia
        id={idDeRegistro(registro)}
        valores={registro.valoresPor100}
        enTablaPropia={registro.enTablaPropia ?? false}
      />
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
        <p className="tenue">{textoDeOrigen(origen)}</p>
        <TablaValores valores={valoresPor100} titulo={TEXTOS.alimentos.por100[unidad]} />
        <Procedencia id={id} valores={valoresPor100} enTablaPropia={origen === 'PROPIA'} />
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

function textoDeOrigen(origen: Origen): string {
  return origen === 'PROPIA' ? TEXTOS.alimentos.tablaPropia : TEXTOS.alimentos.origenFijo(origen);
}

interface DeProcedencia {
  readonly id: string;
  readonly valores: DatosNutricionales;
  readonly enTablaPropia: boolean;
}

/** De qué tablas salen los valores, o cuáles no da BEDCA como número. */
function Procedencia({ id, valores, enTablaPropia }: DeProcedencia) {
  const propio = enTablaPropia ? valorPropioDe(id) : undefined;
  if (propio) {
    const { tablasOficiales, contrastado, confianzas } = TEXTOS.alimentos;
    const tablas = new Intl.ListFormat('es').format(
      propio.tablas.map((tabla) => tablasOficiales[tabla]),
    );
    return (
      <p className="tenue">
        {contrastado(tablas)} {confianzas[propio.confianza]}
      </p>
    );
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
