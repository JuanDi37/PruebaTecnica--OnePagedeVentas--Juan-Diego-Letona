"""Limpieza de los datos de ventas.

Reglas:
    1. Pedidos repetidos: se deja uno por "pedido_id".
    2. Solo pedidos con estado "Entregado".
    3. Solo clientes con estatus "Activo", también en visitas y pedidos.
    4. Nombres de región unificados (sin espacios de más ni mayusculas mezcladas).

Al final se compara octubre con las cifras de control del documento. Si no
coinciden, el script termina con error y no guarda nada.

Uso, desde la raíz del proyecto:
    pip install -r requirements.txt
    python scripts/limpieza.py
"""

from pathlib import Path

import pandas as pd

CARPETA_DATOS = Path(__file__).resolve().parent.parent / "datos"
CARPETA_LIMPIOS = CARPETA_DATOS / "limpios"
# El reporte va fuera de "datos" para que sí se incluya en el repositorio.
ARCHIVO_REPORTE = CARPETA_DATOS.parent / "reportes" / "limpieza.txt"

# Cifras de control del documento, octubre
MES_CONTROL = "2026-10"
VENTA_CONTROL = 1_960_243  # quetzales, sin decimales
EFECTIVIDAD_VISITA_CONTROL = 90.1  # porcentaje, con un decimal


def cargar_datos() -> dict[str, pd.DataFrame]:
    """Lee los CSV originales y los devuelve en un diccionario por nombre."""
    # Los identificadores se leen como texto porque son etiquetas y no cantidades.
    ids = {"ruta_id": str, "cliente_id": str, "pedido_id": str}
    nombres = ["rutas", "clientes", "visitas", "pedidos"]
    return {n: pd.read_csv(CARPETA_DATOS / f"{n}.csv", dtype=ids) for n in nombres}


def limpiar_rutas(rutas: pd.DataFrame) -> pd.DataFrame:
    """Regla 4: unifica la región. Ejemplo: "METRO" y "metro " pasan a "Metro"."""
    return rutas.assign(region=rutas["region"].str.strip().str.capitalize())


def limpiar_clientes(clientes: pd.DataFrame) -> pd.DataFrame:
    """Regla 3: conserva solo los clientes activos."""
    return clientes[clientes["estatus"] == "Activo"]


def limpiar_visitas(visitas: pd.DataFrame, activos: pd.Series) -> pd.DataFrame:
    """Regla 3: conserva solo las visitas a clientes activos.

    Las visitas no realizadas (visitado = 0) se conservan porque cuentan como
    programadas. Sus horas vienen vacías en el original y así se dejan.
    """
    return visitas[visitas["cliente_id"].isin(activos)]


def limpiar_pedidos(pedidos: pd.DataFrame, activos: pd.Series) -> pd.DataFrame:
    """Reglas 1, 2 y 3: sin repetidos, solo entregados y de clientes activos."""
    # En estos datos las filas repetidas son identicas entre sí, por lo que
    # conservar la primera no cambia ningún resultado.
    unicos = pedidos.drop_duplicates(subset="pedido_id", keep="first")
    entregados = unicos[unicos["estado"] == "Entregado"]
    return entregados[entregados["cliente_id"].isin(activos)]


def limpiar_datos(datos: dict[str, pd.DataFrame]) -> dict[str, pd.DataFrame]:
    """Aplica todas las reglas y devuelve las cuatro tablas limpias."""
    # Los clientes van primero, su lista de activos filtra visitas y pedidos.
    clientes = limpiar_clientes(datos["clientes"])
    activos = clientes["cliente_id"]
    return {
        "rutas": limpiar_rutas(datos["rutas"]),
        "clientes": clientes,
        "visitas": limpiar_visitas(datos["visitas"], activos),
        "pedidos": limpiar_pedidos(datos["pedidos"], activos),
    }


def resumir_filas(originales: dict[str, pd.DataFrame], limpios: dict[str, pd.DataFrame]) -> str:
    """Devuelve el texto con las filas de cada tabla antes y después de limpiar."""
    lineas = ["Filas antes -> después de limpiar:"]
    for nombre, tabla in limpios.items():
        lineas.append(f"  {nombre}: {len(originales[nombre]):,} -> {len(tabla):,}")
    lineas.append("  regiones: " + ", ".join(sorted(limpios["rutas"]["region"].unique())))
    return "\n".join(lineas)


def verificar(limpios: dict[str, pd.DataFrame]) -> str:
    """Compara octubre con las cifras de control y falla si no coinciden.

    Devuelve el texto de la comparación para incluirlo en el reporte.
    """
    # Las fechas son texto AAAA-MM-DD, así que el mes es el inicio del texto.
    visitas = limpios["visitas"]
    visitas = visitas[visitas["fecha"].str.startswith(MES_CONTROL)]
    pedidos = limpios["pedidos"]
    pedidos = pedidos[pedidos["fecha"].str.startswith(MES_CONTROL)]

    # "visitado" vale 1 o 0, su promedio es realizadas ÷ programadas.
    efectividad = round(visitas["visitado"].mean() * 100, 1)
    venta = round(pedidos["venta_neta_q"].sum())

    control = (
        f"Control de {MES_CONTROL}:\n"
        f"  Efectividad de visita: {efectividad}% (esperado {EFECTIVIDAD_VISITA_CONTROL}%)\n"
        f"  Venta neta: Q{venta:,} (esperado Q{VENTA_CONTROL:,})"
    )
    if efectividad != EFECTIVIDAD_VISITA_CONTROL or venta != VENTA_CONTROL:
        raise SystemExit(f"{control}\nERROR: las cifras no coinciden; no se guardó nada.")
    return control


def guardar(limpios: dict[str, pd.DataFrame], reporte: str) -> None:
    """Guarda las tablas limpias en `datos/limpios/` y el reporte en `reportes/`."""
    CARPETA_LIMPIOS.mkdir(exist_ok=True)
    for nombre, tabla in limpios.items():
        tabla.to_csv(CARPETA_LIMPIOS / f"{nombre}.csv", index=False, encoding="utf-8")
    ARCHIVO_REPORTE.parent.mkdir(exist_ok=True)
    ARCHIVO_REPORTE.write_text(reporte + "\n", encoding="utf-8")


def main() -> None:
    originales = cargar_datos()
    limpios = limpiar_datos(originales)

    resumen = resumir_filas(originales, limpios)
    print(resumen)
    control = verificar(limpios)
    print(f"\n{control}")

    guardar(limpios, reporte=f"{resumen}\n\n{control}")
    print(f"\nListo. Datos limpios en {CARPETA_LIMPIOS}")
    print(f"Reporte en {ARCHIVO_REPORTE}")


if __name__ == "__main__":
    main()
