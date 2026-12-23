interface Props {
  /** Avance y meta, ambos entre 0 y 1. */
  avance: number;
  meta: number;
}

const ARCO = "M12 62 A50 50 0 0 1 112 62";

/** Medio círculo que se llena hasta el avance, con una marca en la meta. */
export function Medidor({ avance, meta }: Props) {
  // La marca gira desde el extremo izquierdo, que equivale a cero.
  const giro = `rotate(${meta * 180} 62 62)`;
  return (
    <svg className="medidor" viewBox="0 0 124 70" aria-hidden="true">
      <path className="pista" d={ARCO} pathLength={100} />
      <path
        className="lleno"
        d={ARCO}
        pathLength={100}
        style={{ strokeDasharray: `${Math.min(avance, 1) * 100} 200` }}
      />
      <line className="marca" x1="3" y1="62" x2="21" y2="62" transform={giro} />
    </svg>
  );
}
