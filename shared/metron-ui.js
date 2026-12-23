// Utilidades comunes a todos los módulos. Corre en el "mundo" de la página (world: MAIN)
// para poder esperar los postbacks de ASP.NET (Sys.WebForms.PageRequestManager).
(function () {
  if (window.MetronUI) return;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function prmBusy() {
    try {
      return Sys.WebForms.PageRequestManager.getInstance().get_isInAsyncPostBack();
    } catch (e) {
      return false;
    }
  }

  // Espera a que termine el postback asíncrono que se acaba de disparar.
  async function settle(timeoutMs = 30000) {
    await sleep(400);
    const t0 = Date.now();
    while (prmBusy() && Date.now() - t0 < timeoutMs) await sleep(200);
    await sleep(300);
  }

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const fmtCOP = (n) => "$ " + Math.round(n).toLocaleString("es-CO");

  // dd/mm/yyyy -> yyyy/mm/dd (formato que pide el portal de Colmena)
  const dmyToYmd = (d) => (d ? d.split("/").reverse().join("/") : "");

  // Panel flotante con título, cuerpo y log.
  function panel(id, title) {
    let el = document.getElementById(id);
    if (el) return el;
    el = document.createElement("div");
    el.id = id;
    el.className = "metron-panel";
    el.innerHTML = `
      <div class="metron-head">
        <span>${esc(title)}</span>
        <button class="metron-min" title="Minimizar">–</button>
      </div>
      <div class="metron-body"></div>
      <div class="metron-log"></div>`;
    el.querySelector(".metron-min").onclick = () => el.classList.toggle("metron-collapsed");
    document.body.appendChild(el);
    return el;
  }

  function log(panelEl, msg, kind = "") {
    const box = panelEl.querySelector(".metron-log");
    const line = document.createElement("div");
    line.className = "metron-log-line " + kind;
    line.textContent = new Date().toLocaleTimeString("es-CO") + "  " + msg;
    box.prepend(line);
  }

  // Almacenamiento con prefijo por módulo (localStorage del dominio del portal).
  const store = {
    get(key, def) {
      try {
        const v = localStorage.getItem("metron." + key);
        return v == null ? def : JSON.parse(v);
      } catch (e) {
        return def;
      }
    },
    set(key, val) {
      localStorage.setItem("metron." + key, JSON.stringify(val));
    },
  };

  window.MetronUI = { sleep, settle, esc, fmtCOP, dmyToYmd, panel, log, store };
})();
