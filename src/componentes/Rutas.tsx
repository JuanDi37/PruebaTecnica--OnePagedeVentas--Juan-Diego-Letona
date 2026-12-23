import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import type { Cliente, Metas, Ruta } from "../datos";
import { cambioVenta, contarMetas, INDICADORES, quetzales } from "../formato";
import { calcularIndicadores } from "../indicadores";
import { Cambio } from "./Cambio";

/** Rutas que se muestran antes de pedir ver todas. */
const VISIBLES = 6;

interface Props {
  rutas: Ruta[];
  clientes: Cliente[];
  mes: number;
  metas: Metas;
  /** Dato que acompaña al código de la ruta. */
  distintivo: (ruta: Ruta) => string;
  abrir: (rutaId: string) => void;
}

/** Lista de rutas de mayor a menor venta. Al tocar una se abre su detalle. */
export function Rutas({ rutas, clientes, mes, metas, distintivo, abrir }: Props) {
  const [todas, setTodas] = useState(false);
  const filas = rutas
    .map((ruta) => {
      const propios = clientes.filter((c) => c.ruta_id === ruta.ruta_id);
      return {
        ruta,
        actual: calcularIndicadores(propios, mes),
        anterior: mes > 0 ? calcularIndicadores(propios, mes - 1) : null,
      };
    })
    .sort((a, b) => b.actual.venta_neta - a.actual.venta_neta);

  return (
    <section aria-labelledby="titulo-rutas">
      <h2 id="titulo-rutas">Rutas por venta</h2>
      <div className="tarjeta rutas">
        {filas.slice(0, todas ? undefined : VISIBLES).map(({ ruta, actual, anterior }) => {
          const cumplidas = contarMetas(actual, metas);
          return (
            <button className="fila" key={ruta.ruta_id} onClick={() => abrir(ruta.ruta_id)}>
              <span>
                <b>{ruta.ruta_id}</b>
                <small>{distintivo(ruta)}</small>
              </span>
              <span>
                <span className="puntos" aria-hidden="true">
                  {INDICADORES.map(({ clave }, i) => (
                    <i className={i < cumplidas ? "lleno" : ""} key={clave} />
                  ))}
                </span>
                <small>{cumplidas} de {INDICADORES.length} metas</small>
              </span>
              <span className="numero">
                <b>{quetzales(actual.venta_neta)}</b>
                {anterior && (
                  <Cambio
                    diferencia={actual.venta_neta - anterior.venta_neta}
                    texto={cambioVenta(actual.venta_neta, anterior.venta_neta)}
                  />
                )}
              </span>
              <ChevronRight className="ir" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      {filas.length > VISIBLES && (
        <button className="boton" aria-expanded={todas} onClick={() => setTodas(!todas)}>
          {todas ? "Ver menos" : `Ver las ${filas.length} rutas`}
          <ChevronDown aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
