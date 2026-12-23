# Cómo agregar un módulo

Cada portal o tarea es un módulo en `modules/<portal>/`. Todos comparten `shared/metron-ui.js` (panel, log, esperar
postbacks de ASP.NET, almacenamiento) y `shared/metron-ui.css`.

## Pasos

1. Crear `modules/<portal>/<pagina>.js` con una función autoejecutable que:
   - salga si ya corrió (`window.__metron<Algo>`),
   - cree su panel con `MetronUI.panel(id, título)`,
   - **lea primero y muestre lo que va a hacer**; la acción que no se puede deshacer va detrás de un botón y una confirmación,
   - **verifique en el destino** al terminar (no basta con que no haya errores).
2. Registrar el script en `manifest.json` → `content_scripts`, con `matches` lo más estrecho posible y
   `"world": "MAIN"` si necesita objetos de la página (por ejemplo `Sys.WebForms`).
3. Documentar el módulo en el README (tabla de módulos, uso, lo que hay que saber del portal, estado de pruebas).
4. Subir `version` en `manifest.json` y anotar el cambio en `CHANGELOG.md`.

## Reglas

- Nunca guardar ni escribir contraseñas, ni resolver captchas: la persona entra al portal como siempre.
- Nada sale del navegador: sin servidores, sin analítica.
- Si el portal recarga la página completa en un paso, guardar la acción pendiente en `sessionStorage` y retomarla al
  cargar (ver `buscarYLuego` y `retomar` en el módulo de Colmena).
