# Instalar la extensión de Metron — instrucciones para Claude

> **Para la persona:** arrastra este archivo a Claude (la app de escritorio, en Windows) y escribe
> «instala la extensión de Metron siguiendo este archivo». Claude hace casi todo; al final te pide
> 2 clics en Edge que te tocan a ti.

---

## Para Claude

Vas a instalar en el Edge de esta persona la extensión **Metron · Herramientas de portales**, de Metron Quality
Consulting. Es una extensión sin empaquetar: no tiene servidores, no guarda contraseñas y solo actúa en el portal
de proveedores de Colmena (`extranet.seguroscolmena.com`). Antes de empezar, cuéntale a la persona en una frase qué
vas a hacer.

Trabaja en **PowerShell**. Si el equipo no es Windows, avisa y usa los pasos equivalentes (Chrome: `chrome://extensions`).

### 1. Revisar el equipo

- Confirmar que Edge está instalado: `Get-Command msedge -ErrorAction SilentlyContinue`, o que exista
  `"${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"`. Si no está, usar Chrome con los mismos pasos.

### 2. Conseguir el ZIP

En este orden, quedarse con el primero que funcione:

1. Un archivo `metron-extension*.zip` que la persona haya adjuntado o que esté en su carpeta Descargas
   (`$HOME\Downloads`). Si hay varios, usar el más reciente y decir cuál.
2. Descargarlo de la última versión publicada:
   `https://github.com/MetronQC/metron-extension/releases/latest/download/metron-extension.zip`
   (`Invoke-WebRequest -Uri <url> -OutFile "$env:TEMP\metron-extension.zip"`).
   Si responde 404, el repositorio es privado y esta persona no tiene acceso: **detente** y pídele que le pida el
   ZIP a Metron. No intentes otras fuentes.

### 3. Descomprimir en una carpeta fija

- Destino: `$env:LOCALAPPDATA\Metron\metron-extension`. Edge lee la extensión desde ahí siempre, así que **no se
  puede mover ni borrar** después. Díselo a la persona.
- Si la carpeta ya existe (es una actualización), reemplazar su contenido.
- Descomprimir en una carpeta temporal nueva, ubicar la carpeta que contiene `manifest.json` (puede venir dentro de
  una subcarpeta) y copiar **su contenido** al destino.
- Verificar: `manifest.json` existe en el destino y su `"name"` es `Metron · Herramientas de portales`. Leer
  `"version"` para decirla al final. Si no coincide, detente: no es el archivo correcto.
- Copiar la ruta del destino al portapapeles: `Set-Clipboard -Value "$env:LOCALAPPDATA\Metron\metron-extension"`.

### 4. Cargarla en Edge — estos clics los hace la persona

Activar el modo de desarrollador es un ajuste de seguridad del navegador: **no lo actives tú**, ni con clics ni
con políticas o el registro. Abre la página y guía a la persona:

- Abrir: `Start-Process msedge "edge://extensions"`
- Decirle, tal cual:
  1. «Abajo a la izquierda, activa **Modo de desarrollador**.»
  2. «Arriba, haz clic en **Cargar descomprimida**. En la ventana que abre, pega la ruta (ya la tienes copiada:
     Ctrl+V en la barra de dirección de la ventana) y dale **Seleccionar carpeta**.»
  3. «Debe aparecer la tarjeta **Metron · Herramientas de portales**. Si ya estaba (actualización), dale
     **Recargar** en esa tarjeta.»
- Si el interruptor de modo de desarrollador está bloqueado («administrado por tu organización»), detente y dile
  que pida a Metron el enlace de la tienda de Edge.

### 5. Comprobar

Pídele que entre al portal de proveedores de Colmena (usuario, clave y captcha, como siempre) y abra
**Autorizadas**. A la derecha debe aparecer el panel **Metron · Facturación Colmena**. Si no aparece, que recargue la
página una vez; si sigue sin aparecer, que revise en `edge://extensions` que la extensión esté **activada**.

### 6. Cerrar

Resume en 3 líneas: versión instalada, carpeta (no moverla), y que para actualizar basta con repetir este archivo
con el ZIP nuevo. Borra el ZIP temporal y la carpeta temporal que creaste en `$env:TEMP`.

**No hagas nada más**: no inicies sesión en el portal, no escribas credenciales y no uses la extensión para
facturar. Eso lo hace la persona.
