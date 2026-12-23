import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export interface Opcion {
  valor: string;
  texto: string;
  /** Texto corto para el botón. Si falta se usa el texto completo. */
  corto?: string;
  /** Dato secundario que ayuda a elegir. */
  detalle?: string;
}

interface Props {
  nombre: string;
  /** La primera opción es la que no filtra. */
  opciones: Opcion[];
  valor: string;
  elegir: (valor: string) => void;
}

/** Botón que abre una lista de opciones con la elegida marcada. */
export function Menu({ nombre, opciones, valor, elegir }: Props) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const actual = opciones.find((opcion) => opcion.valor === valor) ?? opciones[0];
  const filtra = actual !== opciones[0];

  // Mientras está abierto, un toque afuera o la tecla Escape lo cierran.
  useEffect(() => {
    if (!abierto) return;
    const tocarAfuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      boton.current?.focus();
    };
    document.addEventListener("pointerdown", tocarAfuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", tocarAfuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <div className="menu" ref={caja}>
      <button
        ref={boton}
        className={filtra ? "abridor filtra" : "abridor"}
        aria-expanded={abierto}
        aria-label={`${nombre}, ${actual.texto}`}
        onClick={() => setAbierto(!abierto)}
      >
        <span>{filtra ? (actual.corto ?? actual.texto) : nombre}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      {abierto && (
        <div className="opciones" role="group" aria-label={nombre}>
          {opciones.map((opcion) => (
            <button
              key={opcion.valor}
              aria-pressed={opcion === actual}
              onClick={() => {
                elegir(opcion.valor);
                setAbierto(false);
                boton.current?.focus();
              }}
            >
              <span>{opcion.texto}</span>
              {opcion.detalle && <small>{opcion.detalle}</small>}
              <Check aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
