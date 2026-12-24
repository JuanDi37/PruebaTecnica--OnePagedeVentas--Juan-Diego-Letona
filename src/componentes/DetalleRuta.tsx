import { ChevronDown, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Cliente, Datos, Ruta } from "../datos";
import {
  describir,
  diasVisita,
  INDICADORES,
  mayuscula,
  metaTexto,
  nombreMes,
  quetzales,
} from "../formato";
import { calcularIndicadores } from "../indicadores";
import {
  buscarPerdidos,
  buscarSinPedido,
  buscarSinVisitar,
  evaluarRuta,
  type Problema,
} from "../prioridades";
import { IconoProblema } from "./IconoProblema";
import { Segmentado } from "./Segmentado";

/** Clientes que se muestran antes de pedir ver todos. */
const VISIBLES = 8;

type Grupo = "sin_visitar" | "perdidos" | "sin_pedido" | "todos";
type Vista = Grupo | "evolucion";

/** Grupo de clientes que corresponde a cada problema. */
const GRUPOS: Record<Problema, Grupo> = {
  visitas_cortas: "sin_pedido",
  sin_visitar: "sin_visitar",
  clientes_perdidos: "perdidos",
  compra_baja: "sin_pedido",
};

interface Props {
  ruta: Ruta;
  datos: Datos;
  mes: number;
  cerrar: () => void;
}

/** Dato que justifica por qué un cliente aparece en la lista, con su aclaración. */
function motivo(
  cliente: Cliente,
  grupo: Grupo,
  meses: string[],
  mes: number,
): [dato: string, aclaracion: string] {
  const { programadas, realizadas, venta } = cliente.valores[mes];
  switch (grupo) {
    case "perdidos":
      return [quetzales(cliente.valores[mes - 1].venta), `compró en ${nombreMes(meses[mes - 1])}`];
    case "sin_visitar":
      return [`${programadas - realizadas} de ${programadas}`, "visitas no realizadas"];
    case "sin_pedido":
      return [`${realizadas} ${realizadas === 1 ? "visita" : "visitas"}`, "sin pedido en el mes"];
    case "todos":
      return [quetzales(venta), `compró en ${nombreMes(meses[mes])}`];
  }
}

interface ListaProps {
  clientes: Cliente[];
  grupo: Grupo;
  meses: string[];
  mes: number;
}

function ListaClientes({ clientes, grupo, meses, mes }: ListaProps) {
  const [completa, setCompleta] = useState(false);
  if (clientes.length === 0) {
    const sinComparar = grupo === "perdidos" && mes === 0;
    return (
      <p className="nota">
        {sinComparar ? "Sin mes anterior para comparar." : "No hay clientes en este grupo."}
      </p>
    );
  }
  return (
    <>
      <ol className="clientes">
        {clientes.slice(0, completa ? undefined : VISIBLES).map((cliente) => {
          const [dato, aclaracion] = motivo(cliente, grupo, meses, mes);
          return (
            <li key={cliente.cliente_id}>
              <span>
                <b>{cliente.nombre}</b>
                <small>Visita {diasVisita(cliente.frecuencia)}</small>
              </span>
              <span className="numero">
                <b>{dato}</b>
                <small>{aclaracion}</small>
              </span>
            </li>
          );
        })}
      </ol>
      {clientes.length > VISIBLES && !completa && (
        <button className="boton" onClick={() => setCompleta(true)}>
          Ver los {clientes.length} clientes
          <ChevronDown aria-hidden="true" />
        </button>
      )}
    </>
  );
}

/** Venta e indicadores de la ruta en todos los meses. */
function Evolucion({ clientes, datos, mes }: { clientes: Cliente[]; datos: Datos; mes: number }) {
  const { meses, metas } = datos;
  const porMes = meses.map((_, i) => calcularIndicadores(clientes, i));
  const ventaMayor = Math.max(...porMes.map((m) => m.venta_neta));

  return (
    <>
      <h3>Venta neta</h3>
      {porMes.map(({ venta_neta }, i) => (
        <div className={i === mes ? "barra activa" : "barra"} key={meses[i]}>
          <span>{mayuscula(nombreMes(meses[i]))}</span>
          <span className="pista">
            <span style={{ width: `${ventaMayor ? (venta_neta / ventaMayor) * 100 : 0}%` }} />
          </span>
          <b>{quetzales(venta_neta)}</b>
        </div>
      ))}
      <h3>Indicadores</h3>
      <table>
        <thead>
          <tr>
            <th scope="col"><span className="oculto">Indicador</span></th>
            {meses.map((m, i) => (
              <th scope="col" className={i === mes ? "activa" : ""} key={m}>
                {mayuscula(nombreMes(m).slice(0, 3))}
              </th>
            ))}
            <th scope="col">Meta</th>
          </tr>
        </thead>
        <tbody>
          {INDICADORES.map((definicion) => (
            <tr key={definicion.clave}>
              <th scope="row">{definicion.nombre}</th>
              {porMes.map((valores, i) => {
                const falta = valores[definicion.clave] < metas[definicion.clave];
                return (
                  <td className={`${i === mes ? "activa" : ""} ${falta ? "bajo" : ""}`} key={meses[i]}>
                    <span>{definicion.formato(valores[definicion.clave])}</span>
                    {falta && <span className="oculto"> bajo la meta</span>}
                  </td>
                );
              })}
              <td>{metaTexto(definicion, metas)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="nota">Con fondo rojo, los que no llegaron a la meta.</p>
    </>
  );
}

export function DetalleRuta({ ruta, datos, mes, cerrar }: Props) {
  const { meses, metas } = datos;
  const clientes = datos.clientes.filter((c) => c.ruta_id === ruta.ruta_id);
  const prioridad = evaluarRuta(ruta, clientes, mes, metas);
  const grupos: Record<Grupo, Cliente[]> = {
    sin_visitar: buscarSinVisitar(clientes, mes),
    perdidos: buscarPerdidos(clientes, mes),
    sin_pedido: buscarSinPedido(clientes, mes),
    todos: [...clientes].sort((a, b) => b.valores[mes].venta - a.valores[mes].venta),
  };

  const dialogo = useRef<HTMLDialogElement>(null);
  const [vista, setVista] = useState<Vista>(
    prioridad ? GRUPOS[prioridad.alertas[0].problema] : "todos",
  );

  // showModal bloquea el fondo, atrapa el foco y permite cerrar con Escape.
  useEffect(() => {
    if (!dialogo.current?.open) dialogo.current?.showModal();
  }, []);

  const pestanas: { valor: Vista; texto: string; cantidad?: number }[] = [
    { valor: "sin_visitar", texto: "Sin visitar", cantidad: grupos.sin_visitar.length },
    { valor: "perdidos", texto: "Perdidos", cantidad: grupos.perdidos.length },
    { valor: "sin_pedido", texto: "Sin pedido", cantidad: grupos.sin_pedido.length },
    { valor: "todos", texto: "Todos", cantidad: grupos.todos.length },
    { valor: "evolucion", texto: "Evolución" },
  ];

  return (
    <dialog
      ref={dialogo}
      className="detalle"
      aria-labelledby="titulo-detalle"
      onCancel={(e) => {
        e.preventDefault();
        cerrar();
      }}
      // Un toque fuera del contenido llega directo al diálogo y lo cierra.
      onClick={(e) => e.target === e.currentTarget && cerrar()}
    >
      <div className="contenido">
        <header className="banda">
          <div>
            <h2 id="titulo-detalle">Ruta {ruta.ruta_id}</h2>
            <p>{ruta.region} · {ruta.supervisor}</p>
          </div>
          <button className="cerrar" onClick={cerrar} aria-label="Cerrar">
            <X aria-hidden="true" />
          </button>
        </header>

        {prioridad ? (
          prioridad.alertas.map((alerta) => {
            const { titulo, porque } = describir(alerta, prioridad, datos, mes);
            return (
              <div className="aviso" key={alerta.problema}>
                <IconoProblema problema={alerta.problema} />
                <div>
                  <p className="titulo">{titulo}</p>
                  <p>{porque}</p>
                  <p className="accion">{alerta.accion}</p>
                </div>
              </div>
            );
          })
        ) : (
          <p className="aviso bien">Sin alertas en {nombreMes(meses[mes])}</p>
        )}

        <Segmentado nombre="Vista del detalle" opciones={pestanas} valor={vista} elegir={setVista} />

        {vista === "evolucion" ? (
          <Evolucion clientes={clientes} datos={datos} mes={mes} />
        ) : (
          <ListaClientes
            key={vista}
            clientes={grupos[vista]}
            grupo={vista}
            meses={meses}
            mes={mes}
          />
        )}
      </div>
    </dialog>
  );
}
