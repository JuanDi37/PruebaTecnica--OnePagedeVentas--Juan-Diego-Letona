# Arquitectura

```mermaid
flowchart LR
    A["4 archivos CSV"] --> B["limpieza.py<br/>aplica las 4 reglas"]
    B --> C["indicadores.py<br/>suma por cliente y mes"]
    C --> D["datos.json<br/>37 KB comprimido"]
    D --> E["React<br/>filtra, calcula y prioriza"]
    E --> F["Teléfono o<br/>computadora"]
```

## 1. Recorrido

Los datos se preparan **una sola vez**, antes de publicar:

1. `limpieza.py` quita pedidos repetidos, deja solo pedidos entregados y clientes activos, y unifica las regiones.
2. `indicadores.py` resume cada cliente por mes: visitas programadas, realizadas y con compra, venta, cajas y pedidos.
3. Ambos comparan octubre con las cifras de control. Si no coinciden, no se guarda nada.
4. La aplicación descarga `datos.json` al abrir. Los filtros, los indicadores y las prioridades se calculan en el navegador.

El archivo guarda **conteos y sumas, no porcentajes**. Al filtrar se suma primero y se divide al final. Promediar los porcentajes de cada ruta daría cifras incorrectas, porque no todas tienen el mismo tamaño.

## 2. Decisiones

| Elegí | Por qué | Descarté |
|---|---|---|
| **React con TypeScript** | Control total del diseño en el teléfono y filtros inmediatos | **Streamlit:** más rápido de construir, pero vuelve a ejecutar el código en el servidor con cada filtro y es más limitado en pantallas pequeñas |
| **pandas** para preparar los datos | La limpieza queda corta, legible y fácil de verificar | Limpiar en el navegador: más trabajo para el teléfono y habría que publicar los CSV |
| **Un archivo JSON** | Los datos son históricos y no cambian | Base de datos y API: necesarias en producción, innecesarias aquí |
| **Detalle por cliente y mes** | Es el nivel más pequeño que responde a quién atender y por qué | Detalle diario: unas seis veces más pesado, y los indicadores y metas son mensuales |
| **GitHub Pages** | Gratis y sin servidor que mantener | Servicios que suspenden la aplicación cuando nadie la usa |

**Prioridades.** Cada ruta muestra todas sus alertas, primero la que mejor explica la causa. Las rutas se ordenan por la venta estimada que se puede recuperar con esa primera alerta. Los montos no se suman porque pueden referirse a la misma venta. Las metas son las del documento. Definí dos límites propios: visita típica de menos de 3 minutos, y 15% o más de los clientes que dejaron de comprar.

## 3. Velocidad

- **Menos datos:** el resumen por cliente y mes pesa 194 KB, o 37 KB comprimido.
- **Descarga adelantada:** los datos se piden al mismo tiempo que el código.
- **Sin esperas de red al filtrar:** todo ocurre en el navegador, y solo se recalcula cuando cambia un filtro.
- **Medido en Chrome, en mi computadora:** el cambio de mes tarda unos 30 ms, y entre 75 y 210 ms al simular un procesador cuatro veces más lento.

## 4. Producción, para 50 usuarios con datos nuevos cada día

Hoy los datos no cambian, así que se procesan una sola vez. Si llegaran datos nuevos cada día, haría lo siguiente:

```mermaid
flowchart LR
    A["Sistema de ventas"] --> B["Proceso nocturno<br/>limpia y valida"]
    B --> C[("PostgreSQL")]
    C --> D["API<br/>aplica permisos"]
    D --> E["La misma aplicación"]
    F["Cuenta de la empresa"] --> D
    B -. "si falla" .-> G["Aviso al equipo"]
```

- **Actualización:** los mismos scripts correrían cada madrugada y guardarían en una base de datos. Si una validación falla, se conservan los datos del día anterior y se avisa al equipo. La pantalla mostraría la fecha de la última actualización.
- **Mes en curso:** compararía contra los mismos días del mes anterior. Comparar 10 días contra un mes completo mostraría una caída falsa y marcaría como perdidos a clientes que todavía no les toca comprar. Esa alerta también habría que ajustarla.
- **Accesos:** ingreso con la cuenta de la empresa. Cada supervisor vería sus rutas, cada jefe su región y cada gerente todo.
- **Seguridad:** los permisos se aplicarían en la API y no en la pantalla. Hoy el JSON es público, algo aceptable solo porque los datos son ficticios. También usaría conexión cifrada, claves fuera del código, registro de accesos y copias de respaldo.
- **Lo que casi no cambia:** la pantalla, las fórmulas y las demás reglas de prioridad. Para 50 usuarios basta un servidor pequeño.