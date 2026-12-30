import { useEffect, useState, type ChangeEvent } from 'react';
import type { CargadorTablas, FuenteAlimentos } from '../../dominio/alimentos/fuente-alimentos';
import { DatosNoValidosError } from '../../dominio/comun/errores';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  readonly fuentes: readonly FuenteAlimentos[];
  readonly cargador: CargadorTablas;
}

interface Tabla {
  readonly origen: string;
  readonly cantidad: number;
}

/** Muestra qué tablas de ingredientes están cargadas y permite cargar las que faltan. */
export function CargarTabla({ fuentes, cargador }: Propiedades) {
  const [tablas, setTablas] = useState<readonly Tabla[]>();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let activo = true;
    contar(fuentes).then(
      (contadas) => {
        if (activo) setTablas(contadas);
      },
      (fallo: unknown) => {
        if (activo) setError(mensajeDeError(fallo));
      },
    );
    return () => {
      activo = false;
    };
  }, [fuentes]);

  const cargar = async (archivo: File) => {
    setCargando(true);
    setError(undefined);
    try {
      await cargador.cargar(await archivo.text());
      setTablas(await contar(fuentes));
    } catch (fallo) {
      setError(
        fallo instanceof DatosNoValidosError ? TEXTOS.archivoNoValido : mensajeDeError(fallo),
      );
    } finally {
      setCargando(false);
    }
  };

  const alElegir = (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0];
    // Se vacía para poder elegir otra vez el mismo archivo si falla.
    evento.target.value = '';
    if (archivo) void cargar(archivo);
  };

  return (
    <section className="tarjeta">
      <h2>{TEXTOS.tablas}</h2>
      {tablas?.map(({ origen, cantidad }) => (
        <p key={origen}>{TEXTOS.estadoTabla(origen, cantidad)}</p>
      ))}
      {tablas?.some(({ cantidad }) => cantidad === 0) && (
        <label className="boton">
          {cargando ? TEXTOS.cargando : TEXTOS.cargarTabla}
          <input
            type="file"
            accept=".json,application/json"
            disabled={cargando}
            onChange={alElegir}
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <p className="tenue">{TEXTOS.citaTablas}</p>
    </section>
  );
}

async function contar(fuentes: readonly FuenteAlimentos[]): Promise<Tabla[]> {
  return Promise.all(
    fuentes.map(async (fuente) => ({
      origen: fuente.origen,
      cantidad: (await fuente.obtenerTodos()).length,
    })),
  );
}
