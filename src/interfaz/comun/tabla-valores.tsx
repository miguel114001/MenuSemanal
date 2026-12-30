import type { DatosNutricionales } from '../../dominio/nutricion/valores-nutricionales';
import { escribirGramos, escribirKcal } from './numeros';
import { TEXTOS } from './textos';

interface Propiedades {
  readonly valores: DatosNutricionales;
  /** A qué cantidad se refieren, como «por 100 g». */
  readonly titulo: string;
}

export function TablaValores({ valores, titulo }: Propiedades) {
  const { nutrientes } = TEXTOS.alimentos;
  return (
    <table className="valores">
      <caption>{titulo}</caption>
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
