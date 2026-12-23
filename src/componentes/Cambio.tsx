import { TrendingDown, TrendingUp } from "lucide-react";

interface Props {
  diferencia: number;
  texto: string;
}

/** Etiqueta con la dirección y el tamaño del cambio contra el mes anterior. */
export function Cambio({ diferencia, texto }: Props) {
  const baja = diferencia < 0;
  const Icono = baja ? TrendingDown : TrendingUp;
  return (
    <span className={baja ? "cambio baja" : "cambio sube"}>
      <Icono aria-hidden="true" />
      {texto}
    </span>
  );
}
