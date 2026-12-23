import { MapPinOff, ShoppingCart, Timer, UserMinus, type LucideIcon } from "lucide-react";
import type { Problema } from "../prioridades";

const ICONOS: Record<Problema, LucideIcon> = {
  visitas_cortas: Timer,
  sin_visitar: MapPinOff,
  clientes_perdidos: UserMinus,
  compra_baja: ShoppingCart,
};

export function IconoProblema({ problema }: { problema: Problema }) {
  const Icono = ICONOS[problema];
  return (
    <span className="icono">
      <Icono aria-hidden="true" />
    </span>
  );
}
