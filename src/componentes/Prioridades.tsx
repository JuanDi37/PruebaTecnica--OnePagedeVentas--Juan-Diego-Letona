import { ArrowRight, ChevronDown } from "lucide-react";
import { useState } from "react";
import type { Datos } from "../datos";
import { describir, quetzales } from "../formato";
import type { Prioridad } from "../prioridades";
import { IconoProblema } from "./IconoProblema";

/** Tarjetas que se muestran antes de pedir ver todas. */
const VISIBLES = 3;

interface Props {
  prioridades: Prioridad[];
  datos: Datos;
  mes: number;
  abrir: (rutaId: string) => void;
}

/** Rutas con alertas. La primera se destaca porque es por donde empezar. */
export function Prioridades({ prioridades, datos, mes, abrir }: Props) {
  const [todas, setTodas] = useState(false);
  const visibles = todas ? prioridades : prioridades.slice(0, VISIBLES);

  return (
    <section aria-labelledby="titulo-prioridades">
      <h2 id="titulo-prioridades">Qué hacer hoy</h2>
      {prioridades.length === 0 && <p className="tarjeta vacio">No hay rutas con alertas.</p>}
      <ol className="prioridades">
        {visibles.map((prioridad, i) => {
          const { ruta, problema, porRecuperar, accion, clientes } = prioridad;
          const { titulo } = describir(prioridad, datos, mes);
          return (
            <li key={ruta.ruta_id} style={{ animationDelay: `${i * 70}ms` }}>
              <button
                className={i === 0 ? "tarjeta prioridad principal" : "tarjeta prioridad"}
                onClick={() => abrir(ruta.ruta_id)}
              >
                <IconoProblema problema={problema} />
                <span className="cuerpo">
                  <small>{ruta.ruta_id} · {ruta.region}</small>
                  <span className="titulo">{titulo}</span>
                  <span className="accion">{accion}</span>
                </span>
                <span className="monto">
                  <b>{quetzales(porRecuperar)}</b>
                  <small>por recuperar</small>
                </span>
                {i === 0 && (
                  <span className="llamada">
                    Ver {clientes.length} clientes <ArrowRight aria-hidden="true" />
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
          Monto estimado de venta que se puede recuperar. Sirve para ordenar las prioridades.
        </p>
      )}
    </section>
  );
}
