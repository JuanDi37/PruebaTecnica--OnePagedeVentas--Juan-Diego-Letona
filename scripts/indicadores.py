"""Prepara los datos que lee la aplicación.

Lee las tablas de "datos/limpios" y genera "public/datos.json" con los conteos y
sumas de cada cliente por mes. También guarda los cinco indicadores mensuales en
"reportes/indicadores.txt" para poder revisarlos.

El JSON lleva conteos y sumas, no porcentajes. Así la aplicación puede filtrar
por región o supervisor, sumar y dividir al final. Promediar los porcentajes de
cada ruta daría cifras incorrectas, porque no todas pesan lo mismo.

Uso, desde la raíz del proyecto y después de limpieza.py
    python scripts/indicadores.py
"""

import json

import pandas as pd

from limpieza import (
    CARPETA_DATOS,
    CARPETA_LIMPIOS,
    EFECTIVIDAD_VISITA_CONTROL,
    MES_CONTROL,
    VENTA_CONTROL,
)

RAIZ = CARPETA_DATOS.parent
ARCHIVO_JSON = RAIZ / "public" / "datos.json"
ARCHIVO_REPORTE = RAIZ / "reportes" / "indicadores.txt"

# Metas del documento. La venta neta no tiene meta.
METAS = {
    "efectividad_visita": 0.85,
    "efectividad_compra": 0.55,
    "cajas_por_pedido": 10,
    "base_compradora": 0.80,
}

# Datos de cada cliente en un mes. El JSON los guarda en este mismo orden.
CAMPOS = ["programadas", "realizadas", "con_compra", "venta", "cajas", "pedidos"]


def cargar_limpios() -> dict[str, pd.DataFrame]:
    """Lee las tablas limpias y agrega el mes (AAAA-MM) a visitas y pedidos."""
    ids = {"ruta_id": str, "cliente_id": str, "pedido_id": str}
    nombres = ["rutas", "clientes", "visitas", "pedidos"]
    tablas = {n: pd.read_csv(CARPETA_LIMPIOS / f"{n}.csv", dtype=ids) for n in nombres}
    for nombre in ["visitas", "pedidos"]:
        tablas[nombre]["mes"] = tablas[nombre]["fecha"].str[:7]
    return tablas


def marcar_compra(visitas: pd.DataFrame, pedidos: pd.DataFrame) -> pd.DataFrame:
    """Marca con 1 las visitas realizadas en las que el cliente pidió ese mismo día."""
    # Se quitan duplicados para que una visita nunca se cuente dos veces, aunque
    # el cliente haga varios pedidos en el día.
    dias_con_pedido = pedidos[["fecha", "cliente_id"]].drop_duplicates()
    unidas = visitas.merge(
        dias_con_pedido, on=["fecha", "cliente_id"], how="left", indicator=True
    )
    # "both" significa que el día y el cliente aparecen en visitas y en pedidos.
    hubo_pedido = unidas["_merge"] == "both"
    unidas["con_compra"] = ((unidas["visitado"] == 1) & hubo_pedido).astype(int)
    return unidas.drop(columns="_merge")


def agregar_cliente_mes(tablas: dict[str, pd.DataFrame]) -> pd.DataFrame:
    """Devuelve una fila por cliente y mes con las columnas de CAMPOS."""
    clave = ["cliente_id", "mes"]
    visitas = marcar_compra(tablas["visitas"], tablas["pedidos"])
    por_visitas = visitas.groupby(clave).agg(
        programadas=("visitado", "size"),
        realizadas=("visitado", "sum"),
        con_compra=("con_compra", "sum"),
    )
    por_pedidos = tablas["pedidos"].groupby(clave).agg(
        venta=("venta_neta_q", "sum"),
        cajas=("cajas", "sum"),
        pedidos=("pedido_id", "size"),
    )
    # Se crean todas las combinaciones de cliente y mes. Un cliente sin pedidos
    # queda en cero en lugar de desaparecer, y sigue contando en la base activa.
    meses = sorted(visitas["mes"].unique())
    completo = pd.MultiIndex.from_product([tablas["clientes"]["cliente_id"], meses], names=clave)
    tabla = por_visitas.join(por_pedidos, how="outer").reindex(completo).fillna(0)

    enteros = [campo for campo in CAMPOS if campo != "venta"]
    tabla[enteros] = tabla[enteros].astype(int)
    tabla["venta"] = tabla["venta"].round(2)
    return tabla[CAMPOS].reset_index()


def calcular_minutos_visita(visitas: pd.DataFrame) -> dict[str, list[float]]:
    """Devuelve los minutos de la visita típica de cada ruta, uno por mes.

    No es uno de los cinco indicadores. Sirve de evidencia para detectar rutas con
    visitas demasiado cortas.
    """
    realizadas = visitas[visitas["visitado"] == 1]
    inicio = pd.to_datetime(realizadas["hora_inicio"], format="%H:%M")
    fin = pd.to_datetime(realizadas["hora_fin"], format="%H:%M")
    minutos = (fin - inicio).dt.total_seconds() / 60
    # Se usa la mediana para que unas pocas visitas muy largas no alteren el dato.
    tabla = minutos.groupby([realizadas["ruta_id"], realizadas["mes"]]).median().unstack()
    return {ruta: fila.tolist() for ruta, fila in tabla.iterrows()}


def calcular_indicadores(cliente_mes: pd.DataFrame) -> pd.DataFrame:
    """Calcula los cinco indicadores de cada mes con las fórmulas del documento."""
    por_mes = cliente_mes.groupby("mes")
    suma = por_mes[CAMPOS].sum()
    # Hay una fila por cliente activo, así que contar filas da los clientes activos.
    activos = por_mes.size()
    compradores = cliente_mes[cliente_mes["pedidos"] > 0].groupby("mes").size()
    return pd.DataFrame(
        {
            "venta_neta": suma["venta"],
            "efectividad_visita": suma["realizadas"] / suma["programadas"],
            "efectividad_compra": suma["con_compra"] / suma["programadas"],
            "cajas_por_pedido": suma["cajas"] / suma["pedidos"],
            "base_compradora": compradores / activos,
        }
    )


def verificar(indicadores: pd.DataFrame) -> None:
    """Compara octubre con las cifras de control y falla si no coinciden."""
    octubre = indicadores.loc[MES_CONTROL]
    venta = round(octubre["venta_neta"])
    efectividad = round(octubre["efectividad_visita"] * 100, 1)
    if venta != VENTA_CONTROL or efectividad != EFECTIVIDAD_VISITA_CONTROL:
        raise SystemExit(
            f"ERROR: octubre da Q{venta:,} y {efectividad}%, no las cifras de control. "
            "No se guardó nada."
        )


def armar_json(tablas: dict[str, pd.DataFrame], cliente_mes: pd.DataFrame) -> dict:
    """Arma la estructura que lee la aplicación.

    Cada cliente lleva una lista por mes, en el orden de "meses", con los valores
    en el orden de "campos". No repetir los nombres mantiene liviano el archivo.
    """
    valores = {
        cliente: grupo[CAMPOS].astype(object).values.tolist()
        for cliente, grupo in cliente_mes.groupby("cliente_id")
    }
    clientes = tablas["clientes"][["cliente_id", "nombre", "ruta_id", "frecuencia"]]
    minutos = calcular_minutos_visita(tablas["visitas"])
    return {
        "meses": sorted(cliente_mes["mes"].unique()),
        "metas": METAS,
        "campos": CAMPOS,
        "rutas": [
            {**ruta, "minutos_visita": minutos[ruta["ruta_id"]]}
            for ruta in tablas["rutas"].to_dict("records")
        ],
        "clientes": [
            {**cliente, "valores": valores[cliente["cliente_id"]]}
            for cliente in clientes.to_dict("records")
        ],
    }


def armar_reporte(indicadores: pd.DataFrame) -> str:
    """Devuelve los indicadores de cada mes como texto."""
    lineas = ["Indicadores por mes, todas las regiones:"]
    for mes, fila in indicadores.iterrows():
        lineas += [
            f"\n{mes}",
            f"  Venta neta: Q{fila['venta_neta']:,.0f} (sin meta)",
            f"  Efectividad de visita: {fila['efectividad_visita']:.1%} (meta 85%)",
            f"  Efectividad de compra: {fila['efectividad_compra']:.1%} (meta 55%)",
            f"  Cajas por pedido: {fila['cajas_por_pedido']:.1f} (meta 10)",
            f"  Base compradora: {fila['base_compradora']:.1%} (meta 80%)",
        ]
    return "\n".join(lineas)


def main() -> None:
    tablas = cargar_limpios()
    cliente_mes = agregar_cliente_mes(tablas)
    indicadores = calcular_indicadores(cliente_mes)
    verificar(indicadores)

    datos = armar_json(tablas, cliente_mes)
    texto = json.dumps(datos, ensure_ascii=False, separators=(",", ":"))
    reporte = armar_reporte(indicadores)
    for archivo, contenido in [(ARCHIVO_JSON, texto), (ARCHIVO_REPORTE, reporte)]:
        archivo.parent.mkdir(exist_ok=True)
        archivo.write_text(contenido + "\n", encoding="utf-8")

    print(reporte)
    print(f"\nListo. {ARCHIVO_JSON.name}: {ARCHIVO_JSON.stat().st_size / 1024:.0f} KB")


if __name__ == "__main__":
    main()
