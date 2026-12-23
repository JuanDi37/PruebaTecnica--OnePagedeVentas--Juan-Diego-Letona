/** Tipos y carga de public/datos.json, que genera scripts/indicadores.py. */

export interface ValoresMes {
  programadas: number;
  realizadas: number;
  con_compra: number;
  venta: number;
  cajas: number;
  pedidos: number;
}

export interface Ruta {
  ruta_id: string;
  region: string;
  agencia: string;
  supervisor: string;
  tipo_ruta: string;
  /** Minutos de la visita típica, uno por mes. */
  minutos_visita: number[];
}

export interface Cliente {
  cliente_id: string;
  nombre: string;
  ruta_id: string;
  frecuencia: string;
  /** Conteos y sumas del cliente, uno por mes. */
  valores: ValoresMes[];
}

export interface Metas {
  efectividad_visita: number;
  efectividad_compra: number;
  cajas_por_pedido: number;
  base_compradora: number;
}

export interface Datos {
  meses: string[];
  metas: Metas;
  rutas: Ruta[];
  clientes: Cliente[];
}

/** Forma del archivo, donde los valores van como listas para que pese menos. */
export interface DatosArchivo extends Omit<Datos, "clientes"> {
  campos: (keyof ValoresMes)[];
  clientes: (Omit<Cliente, "valores"> & { valores: number[][] })[];
}

/** Convierte las listas del archivo en objetos con nombre, más fáciles de leer. */
export function convertirDatos({ campos, clientes, ...resto }: DatosArchivo): Datos {
  const nombrar = (lista: number[]) =>
    Object.fromEntries(campos.map((campo, i) => [campo, lista[i]])) as unknown as ValoresMes;
  return {
    ...resto,
    clientes: clientes.map((cliente) => ({ ...cliente, valores: cliente.valores.map(nombrar) })),
  };
}

export async function cargarDatos(): Promise<Datos> {
  const respuesta = await fetch(`${import.meta.env.BASE_URL}datos.json`);
  if (!respuesta.ok) throw new Error("No se pudieron cargar los datos");
  return convertirDatos(await respuesta.json());
}
