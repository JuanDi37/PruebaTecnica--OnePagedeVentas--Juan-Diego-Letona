/**
 * Reglas que deciden qué ruta atender primero, por qué y qué hacer.
 *
 * Cada ruta muestra un solo problema, el que mejor explica la causa. Las rutas se
 * ordenan por los quetzales por recuperar, una estimación que sirve para ordenar y no
 * una promesa de venta.
 */

import type { Cliente, Datos, Metas, Ruta } from "./datos";
import { calcularIndicadores, dividir, sumarMes, type Indicadores } from "./indicadores";

/** Límites definidos por criterio propio. Las metas vienen del documento. */
export const LIMITES = {
  /** Una visita típica por debajo de estos minutos se considera muy corta. */
  minutosVisita: 3,
  /** Parte de los clientes de la ruta que dejó de comprar. */
  clientesPerdidos: 0.15,
};

export type Problema = "visitas_cortas" | "sin_visitar" | "clientes_perdidos" | "compra_baja";

export const ACCIONES: Record<Problema, string> = {
  visitas_cortas: "Acompañe la ruta y verifique las visitas.",
  sin_visitar: "Reprograme a los clientes no visitados.",
  clientes_perdidos: "Contacte primero a los que más compraban.",
  compra_baja: "Revise la oferta con quienes no pidieron.",
};

export interface Prioridad {
  ruta: Ruta;
  problema: Problema;
  porRecuperar: number;
  accion: string;
  indicadores: Indicadores;
  /** Clientes por los que empezar, del más al menos importante. */
  clientes: Cliente[];
}

/** Clientes que compraron el mes anterior y no compraron en este. */
export function buscarPerdidos(clientes: Cliente[], mes: number): Cliente[] {
  // El primer mes no tiene con qué compararse.
  if (mes === 0) return [];
  return clientes
    .filter(({ valores }) => valores[mes - 1].pedidos > 0 && valores[mes].pedidos === 0)
    .sort((a, b) => b.valores[mes - 1].venta - a.valores[mes - 1].venta);
}

/** Clientes con visitas no realizadas, primero los que tienen más pendientes. */
function buscarSinVisitar(clientes: Cliente[], mes: number): Cliente[] {
  const pendientes = ({ valores }: Cliente) => valores[mes].programadas - valores[mes].realizadas;
  return clientes
    .filter((cliente) => pendientes(cliente) > 0)
    .sort((a, b) => pendientes(b) - pendientes(a));
}

/** Clientes visitados sin pedidos en el mes, primero los más visitados. */
function buscarSinPedido(clientes: Cliente[], mes: number): Cliente[] {
  return clientes
    .filter(({ valores }) => valores[mes].realizadas > 0 && valores[mes].pedidos === 0)
    .sort((a, b) => b.valores[mes].realizadas - a.valores[mes].realizadas);
}

/** Devuelve la prioridad de una ruta, o null si no tiene ningún problema. */
export function evaluarRuta(
  ruta: Ruta,
  clientes: Cliente[],
  mes: number,
  metas: Metas,
): Prioridad | null {
  const total = sumarMes(clientes, mes);
  const indicadores = calcularIndicadores(clientes, mes);
  const { efectividad_visita, efectividad_compra } = indicadores;
  const pedidoPromedio = dividir(total.venta, total.pedidos);
  const ventaPorVisita = dividir(total.con_compra, total.realizadas) * pedidoPromedio;

  const comprasFaltantes = metas.efectividad_compra * total.programadas - total.con_compra;
  const visitasFaltantes = metas.efectividad_visita * total.programadas - total.realizadas;
  const perdidos = buscarPerdidos(clientes, mes);

  const compraBaja = efectividad_compra < metas.efectividad_compra;
  const crear = (problema: Problema, porRecuperar: number, lista: Cliente[]): Prioridad => ({
    ruta,
    problema,
    porRecuperar,
    accion: ACCIONES[problema],
    indicadores,
    clientes: lista,
  });

  // 1. Con visitas tan cortas, las demás cifras de la ruta no son confiables.
  if (compraBaja && ruta.minutos_visita[mes] < LIMITES.minutosVisita) {
    return crear("visitas_cortas", comprasFaltantes * pedidoPromedio, buscarSinPedido(clientes, mes));
  }

  // 2 y 3. Si la ruta no visita y además perdió clientes, gana el mayor monto.
  const causas: Prioridad[] = [];
  if (efectividad_visita < metas.efectividad_visita) {
    causas.push(
      crear("sin_visitar", visitasFaltantes * ventaPorVisita, buscarSinVisitar(clientes, mes)),
    );
  }
  if (dividir(perdidos.length, clientes.length) >= LIMITES.clientesPerdidos) {
    const venta = perdidos.reduce((suma, { valores }) => suma + valores[mes - 1].venta, 0);
    causas.push(crear("clientes_perdidos", venta, perdidos));
  }
  if (causas.length > 0) return causas.sort((a, b) => b.porRecuperar - a.porRecuperar)[0];

  // 4. La compra baja va al final porque suele ser consecuencia de lo anterior.
  if (compraBaja) {
    return crear("compra_baja", comprasFaltantes * pedidoPromedio, buscarSinPedido(clientes, mes));
  }
  return null;
}

/** Evalúa todas las rutas y las ordena por quetzales por recuperar. */
export function calcularPrioridades(datos: Datos, mes: number): Prioridad[] {
  const clientesDe = ({ ruta_id }: Ruta) => datos.clientes.filter((c) => c.ruta_id === ruta_id);
  return datos.rutas
    .map((ruta) => evaluarRuta(ruta, clientesDe(ruta), mes, datos.metas))
    .filter((prioridad) => prioridad !== null)
    .sort((a, b) => b.porRecuperar - a.porRecuperar);
}
