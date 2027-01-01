import { Plus } from 'lucide-react';
import { useState } from 'react';
import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { Grupo } from '../../dominio/grupos/grupo';
import { TEXTOS } from '../comun/textos';
import { EscribirNombre } from './escribir-nombre';
import type { TextosGrupos } from './usar-grupos';

interface Propiedades {
  readonly textos: TextosGrupos;
  readonly servicio: ServicioGrupos;
  readonly alCrear?: (grupo: Grupo) => void;
}

/** Un botón que, al pulsarlo, pide el nombre. */
export function CrearGrupo({ textos, servicio, alCrear }: Propiedades) {
  const [abierto, setAbierto] = useState(false);
  if (!abierto) {
    return (
      <button
        type="button"
        className="boton secundario"
        onClick={() => {
          setAbierto(true);
        }}
      >
        <Plus aria-hidden />
        {textos.nueva}
      </button>
    );
  }
  const cerrar = () => {
    setAbierto(false);
  };
  return (
    <EscribirNombre
      etiqueta={textos.nombreNueva}
      textoGuardar={TEXTOS.grupos.crear}
      alGuardar={async (nombre) => {
        const grupo = await servicio.crear(nombre);
        cerrar();
        alCrear?.(grupo);
      }}
      alCancelar={cerrar}
    />
  );
}
