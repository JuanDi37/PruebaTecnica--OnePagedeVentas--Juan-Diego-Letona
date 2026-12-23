/** Cálculo de los cinco indicadores para cualquier grupo de clientes. */

import type { Cliente, ValoresMes } from "./datos";

export interface Indicadores {
  venta_neta: number;
  efectividad_visita: number;
  efectividad_compra: number;
  cajas_por_pedido: number;
  base_compradora: number;
}

/** Divide y devuelve 0 cuando no hay datos, para no mostrar errores en pantalla. */
export const dividir = (parte: number, total: number) => (total === 0 ? 0 : parte / total);

/** Suma los valores de un mes de todos los clientes recibidos. */
export function sumarMes(clientes: Cliente[], mes: number): ValoresMes {
  const total = { programadas: 0, realizadas: 0, con_compra: 0, venta: 0, cajas: 0, pedidos: 0 };
  for (const { valores } of clientes) {
    for (const campo of Object.keys(total) as (keyof ValoresMes)[]) {
      total[campo] += valores[mes][campo];
    }
  }
  return total;
}

/**
 * Primero suma y al final divide. Promediar los porcentajes de cada ruta daría
 * cifras incorrectas. El mes es la posición en la lista de meses.
 */
export function calcularIndicadores(clientes: Cliente[], mes: number): Indicadores {
  const total = sumarMes(clientes, mes);
  const compradores = clientes.filter(({ valores }) => valores[mes].pedidos > 0).length;
  return {
    venta_neta: total.venta,
    efectividad_visita: dividir(total.realizadas, total.programadas),
    efectividad_compra: dividir(total.con_compra, total.programadas),
    cajas_por_pedido: dividir(total.cajas, total.pedidos),
    base_compradora: dividir(compradores, clientes.length),
  };
}
