import type { RepositorioAlimentos } from '../dominio/alimentos/repositorio-alimentos';
import { CalculadoraNutricion } from '../dominio/nutricion/calculadora-nutricion';
import type { RepositorioPlatos } from '../dominio/platos/repositorio-platos';

/** Reúne los datos que necesita la calculadora. */
export class ServicioNutricion {
  private readonly platos: RepositorioPlatos;
  private readonly alimentos: RepositorioAlimentos;

  constructor(platos: RepositorioPlatos, alimentos: RepositorioAlimentos) {
    this.platos = platos;
    this.alimentos = alimentos;
  }

  async prepararCalculadora(): Promise<CalculadoraNutricion> {
    const [platos, alimentos] = await Promise.all([
      this.platos.obtenerTodos(),
      this.alimentos.obtenerTodos(),
    ]);
    return new CalculadoraNutricion(platos, alimentos);
  }
}
