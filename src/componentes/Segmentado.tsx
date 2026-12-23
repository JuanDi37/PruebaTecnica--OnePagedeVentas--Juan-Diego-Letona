import type { CSSProperties } from "react";

interface Props<T extends string> {
  nombre: string;
  opciones: { valor: T; texto: string; completo?: string; cantidad?: number }[];
  valor: T;
  elegir: (valor: T) => void;
}

/** Botones unidos con un fondo que se desliza hasta la opción elegida. */
export function Segmentado<T extends string>({ nombre, opciones, valor, elegir }: Props<T>) {
  const posicion = opciones.findIndex((opcion) => opcion.valor === valor);
  const medidas = { "--total": opciones.length, "--posicion": posicion } as CSSProperties;

  return (
    <div className="segmentado" role="group" aria-label={nombre} style={medidas}>
      {opciones.map((opcion) => (
        <button
          key={opcion.valor}
          aria-pressed={opcion.valor === valor}
          aria-label={opcion.completo}
          onClick={() => elegir(opcion.valor)}
        >
          {opcion.texto}
          {opcion.cantidad !== undefined && <span className="cantidad">{opcion.cantidad}</span>}
        </button>
      ))}
    </div>
  );
}
