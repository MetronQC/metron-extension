# Metron · Herramientas de portales

Extensión de Edge/Chrome que automatiza tareas repetitivas en portales de clientes de Metron Quality Consulting.
Corre en el navegador de quien la usa, con su propia sesión: **no guarda contraseñas, no resuelve captchas y no envía
datos a ningún servidor**. Todo lo que recuerda (historial de lotes) queda en el navegador de esa persona.

## Módulos

| Módulo | Portal | Qué hace |
|---|---|---|
| Colmena · Facturación | `extranet.seguroscolmena.com` → Órdenes de servicio autorizadas | Carga las autorizaciones sin imprimir, lee las fechas de ejecución de cada histórico, muestra la tabla para aprobar, marca e imprime, descarga PDF y Excel, y verifica el lote |

Cómo agregar un módulo nuevo: [docs/MODULOS.md](docs/MODULOS.md).

## Instalar (Windows)

- **Con Claude:** pasarle a la persona [INSTALAR-CON-CLAUDE.md](INSTALAR-CON-CLAUDE.md) y el ZIP del último Release.
  Ella lo arrastra a su Claude de escritorio y dice «instala la extensión de Metron siguiendo este archivo». Claude
  descomprime, verifica y abre Edge. Los 2 clics del modo de desarrollador los hace la persona.
- **A mano:** [docs/INSTALAR-WINDOWS.md](docs/INSTALAR-WINDOWS.md).

Para publicar una versión: subir `version` en `manifest.json`, anotar en `CHANGELOG.md`, commit y
`scripts/empaquetar.sh --release`.

## Uso — Colmena

1. Entrar al portal de proveedores de Colmena (usuario, clave y captcha, como siempre).
2. Ir a **Autorizadas**. A la derecha aparece el panel **Metron · Facturación Colmena**.
3. **Cargar pendientes**: busca las *Sin imprimir* y lee el histórico de cada una. No cambia nada en el portal.
4. Revisar la tabla. Las filas en amarillo necesitan algo a mano (por ejemplo, una *Adición a orden de servicio*,
   cuyo histórico no trae fechas): se llenan las fechas ahí mismo o se desmarcan.
5. **Aprobar e imprimir**: pide confirmación, marca cada autorización con sus fechas y da «Imprimir actividades
   seleccionadas». **Imprimir no se puede deshacer.**
6. En el reporte que abre: **Descargar PDF y Excel** (o el ícono Export del reporte si el botón no puede).
7. Volver al portal → pestaña **Verificación** → **Verificar lote**: busca por número de impresión y compara el
   histórico con lo aprobado. **Historial de lotes** guarda cada lote con su total y su verificación.

### Lo que hay que saber del portal

- Las marcas de «Imprimir» y las fechas guardadas **viven solo en la página abierta**. Si se recarga o se da «Buscar»
  antes de imprimir, se pierden. Nada queda en Colmena hasta «Imprimir actividades seleccionadas».
- El reporte impreso **no muestra las fechas de ejecución** (su «Fecha» es la de autorización). Por eso la
  verificación se hace en el histórico, buscando por número de lote.
- Para cada autorización se usa la fila del histórico con **el mismo número** y estado «Autorizada». Otras filas de
  la misma orden (autorizaciones anteriores, ya facturadas) no se mezclan.

## Estado

| Paso | Probado contra el portal real |
|---|---|
| Cargar pendientes (búsqueda + lectura de históricos) | Sí, 22-dic-2026 (lógica en el lote 910045; panel con 0 pendientes) |
| Marcar, poner fechas y Guardar | Sí, 22-dic-2026 (misma lógica, a mano con script, 26 autorizaciones) |
| Verificar lote | Sí, 22-dic-2026: lote 910045, 27 de 27 correctas |
| «Imprimir actividades seleccionadas» desde el panel | **No todavía**: primera corrida real con alguien al lado |
| Descargar PDF y Excel desde el reporte (`reporte.js`) | **No todavía**: falta ver la página del reporte |
| Extensión instalada (manifest, carga en Edge) | **No todavía** |

## Desarrollo

Sin dependencias ni build. Cargar la carpeta como extensión sin empaquetar (`edge://extensions` → Modo de
desarrollador → Cargar descomprimida). Revisar sintaxis: `node --check modules/colmena/*.js shared/*.js`.
