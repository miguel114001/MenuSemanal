/** Las comidas del día, en el orden en que se muestran. */
export const TIPOS_COMIDA = ['DESAYUNO', 'MEDIA_MANANA', 'COMIDA', 'MERIENDA', 'CENA'] as const;
export type TipoComida = (typeof TIPOS_COMIDA)[number];
