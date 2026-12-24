/** Comprueba las cifras de control del documento y el orden de las prioridades. */

import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { convertirDatos } from "./datos";
import { describir } from "./formato";
import { calcularIndicadores } from "./indicadores";
import { calcularPrioridades } from "./prioridades";

const datos = convertirDatos(JSON.parse(readFileSync("public/datos.json", "utf-8")));
const [SEPTIEMBRE, OCTUBRE, NOVIEMBRE] = [0, 1, 2];

test("octubre coincide con las cifras de control", () => {
  const octubre = calcularIndicadores(datos.clientes, OCTUBRE);
  expect(Math.round(octubre.venta_neta)).toBe(1_960_243);
  expect((octubre.efectividad_visita * 100).toFixed(1)).toBe("90.1");
});

test("noviembre pone primero los tres problemas principales", () => {
  const primeras = calcularPrioridades(datos, NOVIEMBRE).slice(0, 3);
  const resumen = primeras.map(({ ruta, alertas: [principal] }) => [
    ruta.ruta_id,
    principal.problema,
    Math.round(principal.porRecuperar),
  ]);
  expect(resumen).toEqual([
    ["R122", "clientes_perdidos", 59290],
    ["R115", "visitas_cortas", 32246],
    ["R107", "sin_visitar", 23981],
  ]);
});

test("una ruta muestra todas sus alertas y no solo la principal", () => {
  const r107 = calcularPrioridades(datos, NOVIEMBRE).find((p) => p.ruta.ruta_id === "R107")!;
  expect(r107.alertas.map((a) => a.problema)).toEqual([
    "sin_visitar",
    "clientes_perdidos",
    "compra_baja",
  ]);
  expect(r107.alertas[1].clientes).toHaveLength(9);
});

test("septiembre no reporta clientes perdidos porque no hay mes anterior", () => {
  const problemas = calcularPrioridades(datos, SEPTIEMBRE).flatMap((p) =>
    p.alertas.map((a) => a.problema),
  );
  expect(problemas).not.toContain("clientes_perdidos");
});

test("un grupo sin clientes da ceros y no errores", () => {
  expect(Object.values(calcularIndicadores([], NOVIEMBRE))).toEqual([0, 0, 0, 0, 0]);
});

test("la ruta con visitas cortas se compara con las demás", () => {
  const r115 = calcularPrioridades(datos, NOVIEMBRE).find((p) => p.ruta.ruta_id === "R115")!;
  const { titulo, porque } = describir(r115.alertas[0], r115, datos, NOVIEMBRE);
  expect(titulo).toBe("Visitas demasiado cortas (1 min)");
  expect(porque).toContain("En las demás rutas duran entre 7 y 8 minutos.");
});
