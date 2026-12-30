import type { Unidad } from '../../dominio/alimentos/alimento';
import type { DatosNutricionales } from '../../dominio/nutricion/valores-nutricionales';
import { escribirGramos, escribirKcal } from '../comun/numeros';
import { TEXTOS } from '../comun/textos';

interface Propiedades {
  readonly valores: DatosNutricionales;
  readonly unidad: Unidad;
}

export function TablaValores({ valores, unidad }: Propiedades) {
  const { nutrientes, por100 } = TEXTOS.alimentos;
  return (
    <table className="valores">
      <caption>{por100[unidad]}</caption>
      <tbody>
        <tr>
          <th scope="row">{nutrientes.kcal}</th>
          <td>{escribirKcal(valores.kcal)}</td>
        </tr>
        {(['proteinas', 'hidratos', 'grasas'] as const).map((nutriente) => (
          <tr key={nutriente}>
            <th scope="row">{nutrientes[nutriente]}</th>
            <td>{escribirGramos(valores[nutriente])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
