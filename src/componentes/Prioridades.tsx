import { ArrowRight, ChevronDown } from "lucide-react";
import { useState } from "react";
import type { Datos, Ruta } from "../datos";
import { describir, quetzales } from "../formato";
import type { Alerta, Prioridad } from "../prioridades";
import { IconoProblema } from "./IconoProblema";

/** Tarjetas que se muestran antes de pedir ver todas. */
const VISIBLES = 3;

interface Props {
  prioridades: Prioridad[];
  datos: Datos;
  mes: number;
  /** Dato que acompaña al código de la ruta. */
  distintivo: (ruta: Ruta) => string;
  abrir: (rutaId: string) => void;
}

/** Rutas con alertas. La primera se destaca porque es por donde empezar. */
export function Prioridades({ prioridades, datos, mes, distintivo, abrir }: Props) {
  const [todas, setTodas] = useState(false);
  // En un mes que ya pasó no tiene sentido hablar de hoy.
  const esMesReciente = mes === datos.meses.length - 1;
  const visibles = todas ? prioridades : prioridades.slice(0, VISIBLES);

  return (
    <section aria-labelledby="titulo-prioridades">
      <h2 id="titulo-prioridades">{esMesReciente ? "Qué hacer hoy" : "Qué se debía atender"}</h2>
      {prioridades.length === 0 && <p className="tarjeta vacio">No hay rutas con alertas.</p>}
      <ol className="prioridades">
        {visibles.map((prioridad, i) => {
          const { ruta, alertas } = prioridad;
          const [principal, ...otras] = alertas;
          const titulo = (alerta: Alerta) => describir(alerta, prioridad, datos, mes).titulo;
          return (
            <li key={ruta.ruta_id} style={{ animationDelay: `${i * 70}ms` }}>
              <button
                className={i === 0 ? "tarjeta prioridad principal" : "tarjeta prioridad"}
                onClick={() => abrir(ruta.ruta_id)}
              >
                <IconoProblema problema={principal.problema} />
                <span className="cuerpo">
                  <small>{ruta.ruta_id} · {distintivo(ruta)}</small>
                  <span className="titulo">{titulo(principal)}</span>
                  <span className="accion">{principal.accion}</span>
                </span>
                <span className="monto">
                  <b>{quetzales(principal.porRecuperar)}</b>
                  <small>por recuperar</small>
                </span>
                {otras.length > 0 && (
                  <span className="otras">
                    <small>También</small>
                    {otras.map((alerta) => (
                      <span key={alerta.problema}>{titulo(alerta)}</span>
                    ))}
                  </span>
                )}
                {i === 0 && (
                  <span className="llamada">
                    Ver {principal.clientes.length} clientes <ArrowRight aria-hidden="true" />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {prioridades.length > VISIBLES && (
        <button className="boton" aria-expanded={todas} onClick={() => setTodas(!todas)}>
          {todas ? "Ver menos" : `Ver las ${prioridades.length} rutas con alertas`}
          <ChevronDown aria-hidden="true" />
        </button>
      )}
      {prioridades.length > 0 && (
        <p className="nota">
          Monto estimado de venta que se puede recuperar con la alerta principal. Sirve para
          ordenar las prioridades.
        </p>
      )}
    </section>
  );
}
