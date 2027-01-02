import { useState, type ChangeEvent } from 'react';
import { Fecha } from '../../dominio/comun/fecha';
import type {
  CopiaSeguridad,
  RepositorioCopias,
  ResumenCopia,
} from '../../dominio/copia/copia-seguridad';
import { escribirFechaDe } from '../comun/fechas';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { TEXTOS } from '../comun/textos';
import { ImportarCopia } from './importar-copia';

interface Elegida {
  readonly copia: CopiaSeguridad;
  readonly suya: ResumenCopia;
  readonly ahora: ResumenCopia;
}

interface Propiedades {
  readonly copias: RepositorioCopias;
  /** Quien ha entrado. La copia solo lleva su perfil. */
  readonly personaId: string;
}

export function CopiaDeSeguridad({ copias, personaId }: Propiedades) {
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState<{ readonly texto: string; readonly fallo: boolean }>();
  const [elegida, setElegida] = useState<Elegida>();
  const { copia: textos } = TEXTOS.mas;

  const descargar = async () => {
    const contenido = JSON.stringify(await copias.crear(personaId), undefined, 2);
    descargarArchivo(textos.archivo(Fecha.hoy().aTexto()), contenido);
  };
  const ejecutar = async (accion: () => Promise<void>) => {
    setOcupado(true);
    setMensaje(undefined);
    try {
      await accion();
    } catch (error) {
      setMensaje({ texto: mensajeDeError(error), fallo: true });
    }
    setOcupado(false);
  };
  const abrir = async (archivo: File) => {
    const contenido = await archivo.text();
    let copia: CopiaSeguridad;
    try {
      copia = copias.leer(contenido);
    } catch {
      setMensaje({ texto: textos.noValida, fallo: true });
      return;
    }
    const ahora = copias.resumir(await copias.crear(personaId));
    setElegida({ copia, suya: copias.resumir(copia), ahora });
  };
  const alElegir = (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0];
    // Para que avise también si se vuelve a elegir el mismo archivo.
    evento.target.value = '';
    if (archivo) void ejecutar(() => abrir(archivo));
  };
  return (
    <section className="tarjeta formulario">
      <h2>{textos.titulo}</h2>
      <p>{textos.explicacion}</p>
      {mensaje && <p role={mensaje.fallo ? 'alert' : 'status'}>{mensaje.texto}</p>}
      <button
        type="button"
        className="boton secundario"
        disabled={ocupado}
        onClick={() => {
          void ejecutar(async () => {
            await descargar();
            setMensaje({ texto: textos.descargada, fallo: false });
          });
        }}
      >
        {textos.descargar}
      </button>
      <label className="boton secundario">
        {ocupado ? TEXTOS.cargando : textos.importar}
        <input
          type="file"
          accept=".json,application/json"
          aria-label={textos.importar}
          disabled={ocupado}
          onChange={alElegir}
        />
      </label>
      {elegida && (
        <ImportarCopia
          {...elegida}
          descargarActual={descargar}
          importar={() => copias.importar(elegida.copia, personaId)}
          alTerminar={() => {
            setElegida(undefined);
            setMensaje({
              texto: textos.importada(escribirFechaDe(elegida.copia.creada)),
              fallo: false,
            });
          }}
          alCancelar={() => {
            setElegida(undefined);
          }}
        />
      )}
    </section>
  );
}

function descargarArchivo(nombre: string, contenido: string): void {
  const direccion = URL.createObjectURL(new Blob([contenido], { type: 'application/json' }));
  const enlace = document.createElement('a');
  enlace.href = direccion;
  enlace.download = nombre;
  enlace.click();
  // Algunos navegadores empiezan la descarga un poco después de pulsar.
  setTimeout(() => {
    URL.revokeObjectURL(direccion);
  }, 60_000);
}
