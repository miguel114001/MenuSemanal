import { TEXTOS } from './comun/textos';

export function Aplicacion() {
  return (
    <main className="portada">
      <h1>{TEXTOS.nombre}</h1>
      <p>{TEXTOS.enConstruccion}</p>
    </main>
  );
}
