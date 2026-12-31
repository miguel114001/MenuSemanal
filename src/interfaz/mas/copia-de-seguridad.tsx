import { useState } from 'react';
import type { CreadorCopias } from '../../dominio/copia/copia-seguridad';
import { Fecha } from '../../dominio/comun/fecha';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { TEXTOS } from '../comun/textos';

export function CopiaDeSeguridad({ creador }: { readonly creador: CreadorCopias }) {
  const [estado, setEstado] = useState<'LISTO' | 'PREPARANDO' | 'DESCARGADA'>('LISTO');
  const [error, setError] = useState<string>();
  const { copia } = TEXTOS.mas;

  const descargar = async () => {
    setEstado('PREPARANDO');
    setError(undefined);
    try {
      const contenido = JSON.stringify(await creador.crear(), undefined, 2);
      descargarArchivo(copia.archivo(Fecha.hoy().aTexto()), contenido);
      setEstado('DESCARGADA');
    } catch (fallo) {
      setError(mensajeDeError(fallo));
      setEstado('LISTO');
    }
  };
  return (
    <section className="tarjeta formulario">
      <h2>{copia.titulo}</h2>
      <p>{copia.explicacion}</p>
      {error && <p role="alert">{error}</p>}
      {estado === 'DESCARGADA' && <p role="status">{copia.descargada}</p>}
      <button
        type="button"
        className="boton secundario"
        disabled={estado === 'PREPARANDO'}
        onClick={() => {
          void descargar();
        }}
      >
        {copia.descargar}
      </button>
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
