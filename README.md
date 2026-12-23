# One Page de Ventas

Aplicación web de una sola página que le dice a un líder de ventas cómo va su equipo y qué debe hacer hoy. Está pensada para usarse desde el teléfono.

**Aplicación:** https://juandi37.github.io/PruebaTecnica--OnePagedeVentas--Juan-Diego-Letona/

**Documentos**

- [Arquitectura](docs/arquitectura.md): recorrido de los datos, decisiones, velocidad y paso a producción.
- [Hallazgos de noviembre](docs/hallazgos.md): tres hallazgos, uso de IA y mejoras propuestas.

## Qué muestra

1. **Resumen:** los cinco indicadores contra su meta y contra el mes anterior.
2. **Qué hacer hoy:** las rutas que conviene atender primero, el problema y la acción.
3. **Detalle por ruta:** clientes por atender, todos los clientes y evolución mensual.
4. **Filtros:** mes, región y supervisor.

## Cómo abrirla en su computadora

Necesita [Node.js](https://nodejs.org) 22.12 o más reciente.

```bash
npm install
npm run dev
```

Abra la dirección que aparece en la terminal. Para verla en un teléfono conectado a la misma red wifi, use `npm run dev -- --host` y abra la dirección "Network".

## Cómo volver a generar los datos

No hace falta para abrir la aplicación, porque `public/datos.json` ya está incluido. Los CSV originales no están en el repositorio. Para repetir el proceso, colóquelos en una carpeta `datos/` y ejecute, con Python 3.13:

```bash
pip install -r requirements.txt
python scripts/limpieza.py
python scripts/indicadores.py
```

Los dos scripts comparan octubre con las cifras de control (90.1% de efectividad de visita y Q1,960,243 de venta neta). Si no coinciden, se detienen sin guardar. Los resultados quedan en `reportes/`.

## Pruebas

```bash
npm test
```

Comprueban las cifras de control, el orden de las prioridades y los casos sin datos.

## Estructura

| Carpeta o archivo | Contenido |
|---|---|
| `scripts/` | Limpieza de los CSV y cálculo de los datos que lee la aplicación |
| `public/datos.json` | Datos listos para la aplicación, por cliente y mes |
| `src/indicadores.ts` | Fórmulas de los cinco indicadores |
| `src/prioridades.ts` | Reglas y límites que ordenan las prioridades |
| `src/componentes/` | Una pieza de la pantalla por archivo |
| `reportes/` | Resultado de la limpieza y de los indicadores |
