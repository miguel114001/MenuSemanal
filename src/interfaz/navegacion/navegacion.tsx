import { TEXTOS } from '../comun/textos';
import { PANTALLAS, type IdPantalla } from './pantallas';

/** Menú lateral en el ordenador y barra inferior en el móvil. */
export function Navegacion({ actual }: { readonly actual: IdPantalla }) {
  return (
    <nav className="navegacion" aria-label={TEXTOS.navegacion}>
      <p className="navegacion-nombre">{TEXTOS.nombre}</p>
      {PANTALLAS.map(({ id, texto, Icono }) => (
        <a key={id} href={`#${id}`} aria-current={id === actual ? 'page' : undefined}>
          <Icono aria-hidden />
          {texto}
        </a>
      ))}
    </nav>
  );
}
