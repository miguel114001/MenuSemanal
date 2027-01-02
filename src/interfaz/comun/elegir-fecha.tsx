import { CalendarDays } from 'lucide-react';
import { Fecha } from '../../dominio/comun/fecha';
import { TEXTOS } from './textos';

interface Propiedades {
  readonly valor: Fecha;
  readonly alCambiar: (fecha: Fecha) => void;
}

/** Un botón con un icono que abre el calendario del dispositivo. */
export function ElegirFecha({ valor, alCambiar }: Propiedades) {
  return (
    <label className="boton-icono semana-fecha">
      <CalendarDays aria-hidden />
      <input
        type="date"
        aria-label={TEXTOS.semana.irA}
        value={valor.aTexto()}
        // Al pulsar en cualquier parte se abre el calendario, no solo en su icono.
        onClick={(evento) => {
          evento.currentTarget.showPicker();
        }}
        onChange={(evento) => {
          // Vacío mientras se borra o se escribe a medias.
          if (evento.target.value) alCambiar(Fecha.desdeTexto(evento.target.value));
        }}
      />
    </label>
  );
}
