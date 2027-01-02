import { Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { Fecha } from '../../dominio/comun/fecha';
import type { Perfil, Peso } from '../../dominio/perfil/perfil';
import { Campo } from '../comun/campo';
import { escribirFechaDe } from '../comun/fechas';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { escribirKilos } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';
import { leerKilos } from './borrador-perfil';

interface Propiedades {
  readonly perfil: Perfil;
  readonly alApuntar: (peso: Peso) => Promise<void>;
  readonly alQuitar: (fecha: Fecha) => Promise<void>;
}

/** Apuntar el peso y ver los anteriores, del más reciente al más antiguo. */
export function Pesos({ perfil, alApuntar, alQuitar }: Propiedades) {
  const hoy = Fecha.hoy();
  const [texto, setTexto] = useState('');
  const [dia, setDia] = useState(hoy.aTexto());
  const [aviso, setAviso] = useState<string>();
  const { pesos: textos, perfil: textosPerfil } = TEXTOS.sugerencias;
  const { pesos } = perfil.datos;

  const ejecutar = (accion: Promise<void>, alTerminar?: () => void) => {
    setAviso(undefined);
    accion.then(alTerminar).catch((error: unknown) => {
      setAviso(mensajeDeError(error));
    });
  };
  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    const kilos = leerKilos(texto);
    if (kilos === undefined) {
      setAviso(textosPerfil.sinPeso);
      return;
    }
    if (dia === '' || dia > hoy.aTexto()) {
      setAviso(textos.diaNoValido);
      return;
    }
    ejecutar(alApuntar({ fecha: Fecha.desdeTexto(dia), kilos }), () => {
      setTexto('');
      setDia(hoy.aTexto());
    });
  };

  return (
    <>
      <form className="formulario" onSubmit={enviar}>
        <p className="tenue">{textos.ayuda}</p>
        <div className="cantidades">
          <Campo etiqueta={textos.peso} unidad="kg" valor={texto} alCambiar={setTexto} />
          <Campo
            etiqueta={textos.dia}
            tipo="date"
            maximo={hoy.aTexto()}
            valor={dia}
            alCambiar={setDia}
          />
        </div>
        {aviso && <p role="alert">{aviso}</p>}
        <button type="submit" className="boton">
          {textos.apuntar}
        </button>
      </form>
      <ul className="lista" aria-label={textos.apuntados}>
        {pesos.toReversed().map(({ fecha, kilos }) => {
          const escrita = escribirFechaDe(fecha.aTexto());
          return (
            <li key={fecha.aTexto()} className="opcion">
              <span className="fila">
                <span>{escrita}</span>
                <strong>{escribirKilos(kilos)}</strong>
              </span>
              {/* Siempre queda uno, porque sin peso no hay objetivo. */}
              {pesos.length > 1 && (
                <button
                  type="button"
                  className="boton-icono"
                  aria-label={textos.quitar(escrita)}
                  onClick={() => {
                    ejecutar(alQuitar(fecha));
                  }}
                >
                  <Trash2 aria-hidden />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
