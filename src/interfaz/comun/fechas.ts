import type { Fecha } from '../../dominio/comun/fecha';

/** En UTC, como `Fecha`, para que el texto no cambie de día según dónde se mire. */
const crear = (opciones: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('es-ES', { ...opciones, timeZone: 'UTC' });
const DIA_SEMANA = crear({ weekday: 'long' });
const INICIAL = crear({ weekday: 'narrow' });
const MES = crear({ month: 'long' });

const escribir = (formato: Intl.DateTimeFormat, fecha: Fecha) =>
  formato.format(new Date(`${fecha.aTexto()}T00:00:00Z`));

/** Por ejemplo, «martes 5». */
export function escribirDia(fecha: Fecha): string {
  return `${escribir(DIA_SEMANA, fecha)} ${String(fecha.dia)}`;
}

/** Por ejemplo, «martes 5 de enero». */
export function escribirDiaYMes(fecha: Fecha): string {
  return `${escribirDia(fecha)} de ${escribir(MES, fecha)}`;
}

export function escribirInicial(fecha: Fecha): string {
  return escribir(INICIAL, fecha);
}

/** Por ejemplo, «Enero de 2027». */
export function escribirMes(fecha: Fecha): string {
  return conMayuscula(`${escribir(MES, fecha)} de ${String(fecha.anio)}`);
}

/** Por ejemplo, «4 al 10 de enero de 2027». El mes y el año solo se repiten si cambian. */
export function escribirSemana(lunes: Fecha): string {
  const domingo = lunes.sumarDias(6);
  const cambiaAnio = lunes.anio !== domingo.anio;
  const mes = cambiaAnio || lunes.mes !== domingo.mes ? ` de ${escribir(MES, lunes)}` : '';
  const anio = cambiaAnio ? ` de ${String(lunes.anio)}` : '';
  const final = `${String(domingo.dia)} de ${escribir(MES, domingo)} de ${String(domingo.anio)}`;
  return `${String(lunes.dia)}${mes}${anio} al ${final}`;
}

export function conMayuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Con la hora, por ejemplo «15 de diciembre de 2026, 21:40». */
export function escribirMomento(iso: string): string {
  return new Date(iso).toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });
}

export function escribirFechaDe(iso: string): string {
  return new Date(iso).toLocaleDateString('es-ES', { dateStyle: 'long' });
}
