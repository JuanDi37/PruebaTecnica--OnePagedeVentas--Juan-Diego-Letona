/** Formatos y textos que ve el usuario. */

import type { Datos, Metas, Ruta } from "./datos";
import type { Indicadores } from "./indicadores";
import type { Alerta, Prioridad } from "./prioridades";

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

/** Convierte "2026-11" en "noviembre". */
export const nombreMes = (mes: string) => MESES[Number(mes.slice(5)) - 1];
export const mayuscula = (texto: string) => texto[0].toUpperCase() + texto.slice(1);

const DIAS: Record<string, string> = {
  LUN: "lunes", MAR: "martes", MIE: "miércoles", JUE: "jueves", VIE: "viernes", SAB: "sábado",
};

/** Convierte "MIE-SAB" en "miércoles y sábado". */
export const diasVisita = (frecuencia: string) =>
  frecuencia.split("-").map((dia) => DIAS[dia] ?? dia).join(" y ");

export const quetzales = (valor: number) => `Q${Math.round(valor).toLocaleString("en-US")}`;
export const porcentaje = (valor: number, decimales = 1) => `${(valor * 100).toFixed(decimales)}%`;

const conSigno = (texto: string, valor: number) => (valor > 0 ? `+${texto}` : texto);
const puntos = (diferencia: number) => conSigno(`${(diferencia * 100).toFixed(1)} pts`, diferencia);

interface Definicion {
  clave: keyof Metas;
  nombre: string;
  ayuda: string;
  formato: (valor: number) => string;
  /** Diferencia contra el mes anterior, en puntos o en unidades. */
  cambio: (diferencia: number) => string;
  /** Valor que llena la barra de avance. */
  escala: number;
}

/** Los cuatro indicadores con meta, en el orden en que se muestran. */
export const INDICADORES: Definicion[] = [
  {
    clave: "efectividad_visita",
    nombre: "Efectividad de visita",
    ayuda: "Visitas realizadas de las programadas",
    formato: porcentaje,
    cambio: puntos,
    escala: 1,
  },
  {
    clave: "efectividad_compra",
    nombre: "Efectividad de compra",
    ayuda: "Visitas programadas que terminaron en pedido",
    formato: porcentaje,
    cambio: puntos,
    escala: 1,
  },
  {
    clave: "cajas_por_pedido",
    nombre: "Cajas por pedido",
    ayuda: "Promedio de cajas en cada pedido",
    formato: (valor) => valor.toFixed(1),
    cambio: (diferencia) => conSigno(diferencia.toFixed(1), diferencia),
    escala: 20,
  },
  {
    clave: "base_compradora",
    nombre: "Base compradora",
    ayuda: "Clientes activos con al menos un pedido",
    formato: porcentaje,
    cambio: puntos,
    escala: 1,
  },
];

/** Meta sin decimales innecesarios, por ejemplo 85% o 10. */
export const metaTexto = ({ clave, formato }: Definicion, metas: Metas) =>
  formato(metas[clave]).replace(".0", "");

export const contarMetas = (indicadores: Indicadores, metas: Metas) =>
  INDICADORES.filter(({ clave }) => indicadores[clave] >= metas[clave]).length;

/** Cambio de la venta contra el mes anterior, en porcentaje. */
export function cambioVenta(actual: number, anterior: number): string {
  if (anterior === 0) return "Sin venta anterior";
  const cambio = actual / anterior - 1;
  return conSigno(porcentaje(cambio), cambio);
}

/** Minutos de la visita típica en las demás rutas, por ejemplo "entre 7 y 8 minutos". */
function minutosDeLasDemas(ruta: Ruta, rutas: Ruta[], mes: number): string {
  const minutos = rutas.filter((r) => r !== ruta).map((r) => r.minutos_visita[mes]);
  const menor = Math.min(...minutos);
  const mayor = Math.max(...minutos);
  return menor === mayor ? `${menor} minutos` : `entre ${menor} y ${mayor} minutos`;
}

/** Explica en palabras simples una alerta de la ruta y su evidencia. */
export function describir(
  { problema, porRecuperar, clientes }: Alerta,
  { ruta, indicadores }: Prioridad,
  { meses, metas, rutas }: Datos,
  mes: number,
): { titulo: string; porque: string } {
  const visita = porcentaje(indicadores.efectividad_visita, 0);
  const compra = porcentaje(indicadores.efectividad_compra, 0);
  const metaVisita = porcentaje(metas.efectividad_visita, 0);
  const metaCompra = porcentaje(metas.efectividad_compra, 0);

  switch (problema) {
    case "visitas_cortas":
      return {
        titulo: `Visitas demasiado cortas (${ruta.minutos_visita[mes]} min)`,
        porque: `En las demás rutas duran ${minutosDeLasDemas(ruta, rutas, mes)}. Su efectividad de compra es ${compra} y la meta es ${metaCompra}.`,
      };
    case "sin_visitar":
      return {
        titulo: `Solo hizo el ${visita} de sus visitas`,
        porque: `La meta es ${metaVisita}. ${clientes.length} clientes tuvieron visitas no realizadas.`,
      };
    case "clientes_perdidos":
      return {
        titulo: `${clientes.length} clientes dejaron de comprar`,
        porque: `Compraron ${quetzales(porRecuperar)} en ${nombreMes(meses[mes - 1])} y nada en ${nombreMes(meses[mes])}.`,
      };
    case "compra_baja":
      return {
        titulo: "Pocas visitas terminan en pedido",
        porque: `Su efectividad de compra es ${compra} y la meta es ${metaCompra}.`,
      };
  }
}
