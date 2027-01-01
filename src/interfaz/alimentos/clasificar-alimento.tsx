import type { ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import type { ServicioGrupos } from '../../aplicacion/servicio-grupos';
import type { Alimento } from '../../dominio/alimentos/alimento';
import type { Grupo } from '../../dominio/grupos/grupo';
import { BotonFavorito } from '../comun/favorito';
import { TEXTOS } from '../comun/textos';
import { ElegirGrupo } from '../grupos/elegir-grupo';

interface Propiedades {
  readonly alimento: Alimento;
  readonly servicio: ServicioAlimentos;
  readonly carpetas: readonly Grupo[];
  readonly servicioCarpetas: ServicioGrupos;
  readonly alFallar: (error: unknown) => void;
}

/** Favorito y carpeta, también en los de las tablas. Cada cambio se guarda solo. */
export function ClasificarAlimento(propiedades: Propiedades) {
  const { alimento, servicio, carpetas, servicioCarpetas, alFallar } = propiedades;
  return (
    <div className="formulario">
      <BotonFavorito
        favorito={alimento.favorito}
        alMarcar={(favorito) => {
          servicio.marcarFavorito(alimento, favorito).catch(alFallar);
        }}
      />
      <ElegirGrupo
        textos={TEXTOS.carpetas}
        grupos={carpetas}
        servicio={servicioCarpetas}
        valor={alimento.carpeta}
        alCambiar={(carpeta) => {
          servicio.moverACarpeta([alimento], carpeta).catch(alFallar);
        }}
      />
    </div>
  );
}
