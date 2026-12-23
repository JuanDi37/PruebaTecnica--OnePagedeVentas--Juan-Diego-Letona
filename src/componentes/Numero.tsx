import { useEffect, useRef, useState } from "react";

const DURACION = 600;

interface Props {
  valor: number;
  formato: (valor: number) => string;
}

/** Cifra que avanza desde el valor anterior hasta el nuevo al cambiar un filtro. */
export function Numero({ valor, formato }: Props) {
  const [visible, setVisible] = useState(0);
  const ultimo = useRef(0);

  useEffect(() => {
    const mostrar = (numero: number) => {
      ultimo.current = numero;
      setVisible(numero);
    };
    // Se respeta a quien pidió menos movimiento en su dispositivo.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      mostrar(valor);
      return;
    }
    const desde = ultimo.current;
    const inicio = performance.now();
    let cuadro = 0;
    const avanzar = (ahora: number) => {
      const avance = Math.min(Math.max((ahora - inicio) / DURACION, 0), 1);
      // Rápido al inicio y suave al final. Al terminar queda el valor exacto.
      mostrar(avance === 1 ? valor : desde + (valor - desde) * (1 - (1 - avance) ** 3));
      if (avance < 1) cuadro = requestAnimationFrame(avanzar);
    };
    cuadro = requestAnimationFrame(avanzar);
    return () => cancelAnimationFrame(cuadro);
  }, [valor]);

  return <strong>{formato(visible)}</strong>;
}
