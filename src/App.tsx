import { useEffect, useMemo, useRef, useState } from "react";
import { DetalleRuta } from "./componentes/DetalleRuta";
import { Filtros, type Filtro } from "./componentes/Filtros";
import { Prioridades } from "./componentes/Prioridades";
import { Resumen } from "./componentes/Resumen";
import { Rutas } from "./componentes/Rutas";
import { cargarDatos, type Datos, type Ruta } from "./datos";
import { calcularIndicadores } from "./indicadores";
import { calcularPrioridades } from "./prioridades";

/**
 * Guarda la ruta abierta en la dirección de la página, por ejemplo #R122. Así el
 * botón de regresar del teléfono cierra el detalle y se puede compartir el enlace.
 */
function useRutaAbierta() {
  const leer = () => window.location.hash.slice(1);
  const [rutaId, setRutaId] = useState(leer);
  const abiertaAqui = useRef(false);

  useEffect(() => {
    const actualizar = () => setRutaId(leer());
    window.addEventListener("hashchange", actualizar);
    return () => window.removeEventListener("hashchange", actualizar);
  }, []);

  const abrir = (id: string) => {
    abiertaAqui.current = true;
    window.location.hash = id;
  };
  const cerrar = () => {
    if (abiertaAqui.current) {
      abiertaAqui.current = false;
      window.history.back();
    } else {
      // Se entró directo con un enlace, así que no hay página anterior propia.
      window.history.replaceState(null, "", window.location.pathname);
      setRutaId("");
    }
  };
  return { rutaId, abrir, cerrar };
}

function Tablero({ datos }: { datos: Datos }) {
  // Se abre en el mes más reciente, que es el que importa para actuar hoy.
  const [filtro, setFiltro] = useState<Filtro>({
    mes: datos.meses.length - 1,
    region: "",
    supervisor: "",
  });
  const { rutaId, abrir, cerrar } = useRutaAbierta();
  const { mes, region, supervisor } = filtro;

  // Los cálculos se repiten solo cuando cambia un filtro.
  const vista = useMemo(() => {
    const rutas = datos.rutas.filter(
      (r) => (!region || r.region === region) && (!supervisor || r.supervisor === supervisor),
    );
    const ids = new Set(rutas.map((r) => r.ruta_id));
    const clientes = datos.clientes.filter((c) => ids.has(c.ruta_id));
    return {
      rutas,
      clientes,
      actual: calcularIndicadores(clientes, mes),
      anterior: mes > 0 ? calcularIndicadores(clientes, mes - 1) : null,
      prioridades: calcularPrioridades({ ...datos, rutas, clientes }, mes),
    };
  }, [datos, mes, region, supervisor]);

  // Al cambiar un filtro las listas se crean de nuevo y repiten su entrada.
  const claveFiltro = [mes, region, supervisor].join("-");

  // Muestra el dato que distingue a cada ruta y no el que ya está en el filtro.
  const distintivo = (ruta: Ruta) => {
    if (supervisor) return ruta.tipo_ruta;
    return region ? ruta.supervisor : ruta.region;
  };
  const rutaAbierta = datos.rutas.find((r) => r.ruta_id === rutaId);

  return (
    <>
      <header className="banda superior">
        <div className="ancho">
          <h1>Ventas</h1>
          <Filtros datos={datos} filtro={filtro} cambiar={setFiltro} />
        </div>
      </header>
      <main>
        <Resumen
          actual={vista.actual}
          anterior={vista.anterior}
          alcance={supervisor || region}
          mes={datos.meses[mes]}
          mesAnterior={mes > 0 ? datos.meses[mes - 1] : null}
          metas={datos.metas}
        />
        <div className="ancho columnas">
          <Prioridades
            key={`prioridades-${claveFiltro}`}
            prioridades={vista.prioridades}
            datos={datos}
            mes={mes}
            distintivo={distintivo}
            abrir={abrir}
          />
          <Rutas
            key={`rutas-${claveFiltro}`}
            rutas={vista.rutas}
            clientes={vista.clientes}
            mes={mes}
            metas={datos.metas}
            distintivo={distintivo}
            abrir={abrir}
          />
        </div>
      </main>
      {rutaAbierta && (
        <DetalleRuta key={rutaId} ruta={rutaAbierta} datos={datos} mes={mes} cerrar={cerrar} />
      )}
    </>
  );
}

export function App() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    cargarDatos()
      .then(setDatos)
      .catch(() => setError(true));
  }, []);

  if (error) return <p className="mensaje">No se pudieron cargar los datos. Recargue la página.</p>;
  if (!datos) return <p className="mensaje">Cargando…</p>;
  return <Tablero datos={datos} />;
}
