import { Check, X } from "lucide-react";
import type { Metas } from "../datos";
import { cambioVenta, INDICADORES, metaTexto, nombreMes, quetzales } from "../formato";
import type { Indicadores } from "../indicadores";
import { Cambio } from "./Cambio";
import { Medidor } from "./Medidor";
import { Numero } from "./Numero";

interface Props {
  actual: Indicadores;
  /** Es null en el primer mes, que no tiene con qué compararse. */
  anterior: Indicadores | null;
  /** Región o supervisor elegido. Vacío significa todo el equipo. */
  alcance: string;
  mes: string;
  mesAnterior: string | null;
  metas: Metas;
}

export function Resumen({ actual, anterior, alcance, mes, mesAnterior, metas }: Props) {
  return (
    <section aria-label="Cómo va el equipo">
      <div className="banda portada">
        <div className="ancho venta">
          <h2>Venta neta de {nombreMes(mes)} · {alcance || "Todo el equipo"}</h2>
          <Numero valor={actual.venta_neta} formato={quetzales} />
          {anterior && mesAnterior ? (
            <p>
              <Cambio
                diferencia={actual.venta_neta - anterior.venta_neta}
                texto={cambioVenta(actual.venta_neta, anterior.venta_neta)}
              />
              contra {nombreMes(mesAnterior)}
            </p>
          ) : (
            <p>Sin mes anterior para comparar</p>
          )}
        </div>
      </div>
      <div className="ancho indicadores">
        {INDICADORES.map((definicion) => {
          const { clave, nombre, ayuda, formato, cambio, escala } = definicion;
          const cumple = actual[clave] >= metas[clave];
          const diferencia = anterior && actual[clave] - anterior[clave];
          const Icono = cumple ? Check : X;
          return (
            <div className={cumple ? "indicador cumple" : "indicador falta"} key={clave} title={ayuda}>
              <h3>{nombre}</h3>
              <div className="lectura">
                <Medidor avance={actual[clave] / escala} meta={metas[clave] / escala} />
                <Numero valor={actual[clave]} formato={formato} />
              </div>
              <p>
                <span className="meta">
                  <Icono aria-label={cumple ? "Cumple" : "No cumple"} />
                  Meta {metaTexto(definicion, metas)}
                </span>
                {diferencia !== null && (
                  <Cambio diferencia={diferencia} texto={cambio(diferencia)} />
                )}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
