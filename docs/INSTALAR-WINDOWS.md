# Instalar la extensión en Windows (Edge)

Toma 2 minutos y se hace una sola vez por computador.

## Opción A — mientras no esté publicada en la tienda de Edge

1. Descargar el ZIP de la última versión desde GitHub (página del repositorio → **Releases** → `metron-extension-x.y.z.zip`).
2. Descomprimirlo en una carpeta fija, por ejemplo `C:\Metron\metron-extension`. **No borrar ni mover esa carpeta**: Edge la lee desde ahí.
3. Abrir Edge y escribir en la barra de direcciones: `edge://extensions`
4. Activar **Modo de desarrollador** (interruptor abajo a la izquierda).
5. Clic en **Cargar descomprimida** y elegir la carpeta del paso 2 (la que contiene `manifest.json`).
6. Debe aparecer **Metron · Herramientas de portales**. Listo.

Para actualizar: reemplazar el contenido de la carpeta con el ZIP nuevo y, en `edge://extensions`, clic en **Recargar** en la tarjeta de la extensión.

> Si Edge muestra un aviso de «extensiones en modo de desarrollador», es normal en esta opción.
> Si el computador es administrado y no deja activar el modo de desarrollador, usar la opción B.

## Opción B — tienda de Edge (cuando esté publicada)

Se publica como extensión **oculta** en Microsoft Edge Add-ons (gratis): solo la instala quien tenga el enlace, y se
actualiza sola. Abrir el enlace que comparta Metron → **Obtener**.

## Chrome

Igual que la opción A, pero en `chrome://extensions`.

## Verificar que quedó

Entrar al portal de Colmena → Autorizadas. Debe aparecer a la derecha el panel **Metron · Facturación Colmena**.
Si no aparece, recargar la página una vez.
