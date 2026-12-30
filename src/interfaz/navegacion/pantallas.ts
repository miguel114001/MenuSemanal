import { CalendarDays, Carrot, CookingPot, Ellipsis, type LucideIcon } from 'lucide-react';
import { TEXTOS } from '../comun/textos';

interface Pantalla {
  readonly id: 'semana' | 'platos' | 'alimentos' | 'mas';
  readonly texto: string;
  readonly Icono: LucideIcon;
}

export const PANTALLAS = [
  { id: 'semana', texto: TEXTOS.semana.titulo, Icono: CalendarDays },
  { id: 'platos', texto: TEXTOS.platos.titulo, Icono: CookingPot },
  { id: 'alimentos', texto: TEXTOS.alimentos.titulo, Icono: Carrot },
  { id: 'mas', texto: TEXTOS.mas.titulo, Icono: Ellipsis },
] as const satisfies readonly Pantalla[];

export type IdPantalla = Pantalla['id'];
