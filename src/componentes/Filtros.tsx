import type { Datos } from "../datos";
import { mayuscula, nombreMes } from "../formato";
import { Menu } from "./Menu";
import { Segmentado } from "./Segmentado";

export interface Filtro {
  /** Posición en la lista de meses. */
  mes: number;
  /** Vacío significa todas las regiones o todos los supervisores. */
  region: string;
  supervisor: string;
}

interface Props {
  datos: Datos;
  filtro: Filtro;
  cambiar: (filtro: Filtro) => void;
}

const unicos = (valores: string[]) => [...new Set(valores)].sort();

export function Filtros({ datos, filtro, cambiar }: Props) {
  const { mes, region, supervisor } = filtro;
  // Solo se ofrecen los supervisores de la región elegida.
  const rutas = datos.rutas.filter((r) => !region || r.region === region);

  return (
    <div className="filtros" role="group" aria-label="Filtros">
      <Segmentado
        nombre="Mes"
        valor={String(mes)}
        opciones={datos.meses.map((m, i) => ({
          valor: String(i),
          texto: mayuscula(nombreMes(m).slice(0, 3)),
          completo: mayuscula(nombreMes(m)),
        }))}
        elegir={(valor) => cambiar({ ...filtro, mes: Number(valor) })}
      />
      <Menu
        nombre="Región"
        valor={region}
        opciones={[
          { valor: "", texto: "Todas las regiones" },
          ...unicos(datos.rutas.map((r) => r.region)).map((r) => ({
            valor: r,
            texto: r,
            detalle: `${datos.rutas.filter((ruta) => ruta.region === r).length} rutas`,
          })),
        ]}
        // Al cambiar de región se quita el supervisor, que podría ser de otra.
        elegir={(valor) => cambiar({ ...filtro, region: valor, supervisor: "" })}
      />
      <Menu
        nombre="Supervisor"
        valor={supervisor}
        opciones={[
          { valor: "", texto: "Todos los supervisores" },
          ...unicos(rutas.map((r) => r.supervisor)).map((s) => ({
            valor: s,
            texto: s,
            corto: s.replace("Supervisor", "Sup."),
            detalle: rutas.find((r) => r.supervisor === s)?.region,
          })),
        ]}
        elegir={(valor) => cambiar({ ...filtro, supervisor: valor })}
      />
    </div>
  );
}
