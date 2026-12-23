// Módulo Colmena — reporte "Listado de autorizaciones" que abre «Imprimir actividades seleccionadas».
// Corre en todas las páginas y marcos de extranet.seguroscolmena.com, pero solo actúa si encuentra
// un ReportViewer con ese reporte. Lee el número de lote y ofrece descargar PDF y Excel.
//
// PENDIENTE DE VER EN UNA CORRIDA REAL (22-dic-2026): la URL de esta página, si abre en ventana nueva
// o en la misma, y si el ReportViewer expone exportReport(). Si no lo expone, el botón dice que se
// use el ícono «Export» a mano; el resto del flujo no depende de esto.
(function () {
  const U = window.MetronUI;
  if (!U || window.__metronColmenaReporte) return;
  window.__metronColmenaReporte = true;

  function visor() {
    try {
      return Sys.Application.getComponents().find((c) => typeof c.exportReport === "function") || null;
    } catch (e) {
      return null;
    }
  }

  function leerLote() {
    const m = (document.body.innerText || "").match(/Lote de Impresi[oó]n:\s*(\d+)/i);
    return m ? m[1] : null;
  }

  async function exportar(v, formatos) {
    for (const f of formatos) {
      try {
        v.exportReport(f);
        return f;
      } catch (e) {
        /* probar el siguiente nombre de formato */
      }
    }
    return null;
  }

  let lote = null;
  async function tick() {
    const v = visor();
    const l = leerLote();
    if (!v && !l) return; // no es el reporte
    if (l && l !== lote) {
      lote = l;
      U.store.set("colmena.ultimoLote", l);
      // Asocia el lote al último aprobado que no tenga número.
      const hist = U.store.get("colmena.lotes", []);
      const pend = hist.find((x) => !x.lote);
      if (pend) {
        pend.lote = l;
        U.store.set("colmena.lotes", hist);
      }
    }
    if (window.top !== window && !v) return; // el panel va solo en el marco que tiene el visor
    const P = U.panel("metron-colmena-reporte", "Metron · Reporte Colmena");
    const body = P.querySelector(".metron-body");
    if (body.dataset.ready) {
      body.querySelector("#mr-lote").textContent = lote || "(leyendo…)";
      return;
    }
    body.dataset.ready = "1";
    body.innerHTML = `<div>Lote de impresión: <b id="mr-lote">${U.esc(lote || "(leyendo…)")}</b></div>
      <div class="metron-note">Descarga los dos archivos a la carpeta de Descargas. Si el navegador pregunta por «varias descargas», dale Permitir.</div>
      <button class="metron-btn" id="mr-bajar">Descargar PDF y Excel</button>
      <div class="metron-note">Después vuelve a la pestaña del portal → panel Metron → «Verificación».</div>`;
    body.querySelector("#mr-bajar").onclick = async () => {
      const vv = visor();
      if (!vv) return U.log(P, "No pude controlar el visor. Usa el ícono «Export» del reporte (PDF y Excel).", "error");
      const a = await exportar(vv, ["PDF"]);
      U.log(P, a ? "PDF solicitado" : "No pude exportar PDF", a ? "ok" : "error");
      await U.sleep(4000);
      const b = await exportar(vv, ["EXCEL", "Excel", "EXCELOPENXML"]);
      U.log(P, b ? `Excel solicitado (${b})` : "No pude exportar Excel", b ? "ok" : "error");
    };
  }

  // El reporte se carga de forma asíncrona: se revisa unas veces.
  let n = 0;
  const iv = setInterval(() => {
    tick();
    if (++n > 40) clearInterval(iv);
  }, 1500);
})();
