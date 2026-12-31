import { Moon, Sun } from 'lucide-react';
import { elegirTema, usarTema } from '../comun/tema';
import { TEXTOS } from '../comun/textos';
import { PANTALLAS, type IdPantalla } from './pantallas';

/** Menú lateral en el ordenador y barra inferior en el móvil. */
export function Navegacion({ actual }: { readonly actual: IdPantalla }) {
  const otro = usarTema() === 'claro' ? 'oscuro' : 'claro';
  const IconoTema = otro === 'oscuro' ? Moon : Sun;
  return (
    <nav className="navegacion" aria-label={TEXTOS.navegacion}>
      {PANTALLAS.map(({ id, texto, Icono }) => (
        <a key={id} href={`#${id}`} aria-current={id === actual ? 'page' : undefined}>
          <Icono aria-hidden />
          {texto}
        </a>
      ))}
      {/* En el móvil no cabe y está en «Más». */}
      <button
        type="button"
        className="cambiar-tema"
        aria-label={TEXTOS.mas.cambiarTema[otro]}
        onClick={() => {
          elegirTema(otro);
        }}
      >
        <IconoTema aria-hidden />
        {TEXTOS.mas.temas[otro]}
      </button>
    </nav>
  );
}
