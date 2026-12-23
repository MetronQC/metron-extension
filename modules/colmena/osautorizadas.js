// Módulo Colmena — página "Órdenes de servicio autorizadas para cobro" (OSAutorizadas.aspx).
//
// Flujo:
//   1. «Cargar pendientes»: busca las Sin imprimir y lee el Histórico de cada una (solo lectura).
//   2. Tabla de aprobación: fechas de ejecución, valor y total; las que no tienen fechas se llenan a mano.
//   3. «Aprobar e imprimir»: marca Imprimir, pone las fechas, Guardar, y al final «Imprimir actividades
//      seleccionadas». Las marcas viven SOLO en la página: no se puede recargar entre marcar e imprimir.
//   4. El reporte (reporte.js) descarga PDF y Excel y anota el número de lote.
//   5. «Verificar lote»: busca por número de impresión y compara el Histórico con lo aprobado.
(function () {
  const U = window.MetronUI;
  if (!U || window.__metronColmena) return;
  window.__metronColmena = true;

  const IDS = {
    buscar: "ctl00_ContentPlaceHolder1_cmdBuscarNuevas",
    estadoImpresion: "ctl00_ContentPlaceHolder1_cboEstadoImpresion", // 3=(todas) 1=Sin imprimir 2=Impresas
    lote: "ctl00_ContentPlaceHolder1_txtCodigoLoteImpresion",
    popIni: "ctl00_ContentPlaceHolder1_CapturaFechasDesarrollo1_txtFechaImpresionInicioProveedor",
    popFin: "ctl00_ContentPlaceHolder1_CapturaFechasDesarrollo1_txtFechaImpresionFinProveedor",
    popGuardar: "ctl00_ContentPlaceHolder1_CapturaFechasDesarrollo1_cmdGuardarFechasProveedor",
  };
  const NEXT_KEY = "metron.colmena.next"; // sessionStorage: acción a retomar tras un postback completo
  const PLAN_KEY = "metron.colmena.plan"; // sessionStorage: resultado del último escaneo

  const P = U.panel("metron-colmena", "Metron · Facturación Colmena");
  const body = P.querySelector(".metron-body");
  const log = (m, k) => U.log(P, m, k);
  let busy = false;

  // ---------- lectura de la página ----------

  function cards() {
    return [...document.querySelectorAll("input[id$=_chkImprimir]")].map((chk) => {
      let el = chk;
      while (el && !/Orden de servicio No\./.test(el.innerText || "")) el = el.parentElement;
      const t = el ? el.innerText : "";
      const m = (re) => ((t.match(re) || [])[1] || "").trim();
      return {
        chk,
        el,
        ctl: chk.id.split("_")[3],
        adicion: /Adición a Orden de servicio/i.test(t),
        os: m(/Orden de servicio No\.\s*(\d+)/),
        auth: m(/Autorización No\.\s*([A-Z]?\s?\d+)/).replace(/\s/g, ""),
        cliente: m(/Cliente:\s*([^\n]+)/),
        actividad: m(/Actividad:\s*([^\n]+)/),
        valor: Number(m(/Valor total:\s*\$\s*([\d.]+)/).replace(/\./g, "")) || 0,
        impresion: m(/Impresión No\.\s*(\d+)/),
      };
    });
  }

  // Abre el Histórico de una tarjeta y devuelve sus filas como arreglos de celdas.
  async function historico(card) {
    const a = [...card.el.querySelectorAll("a")].find((x) => /Hist/i.test(x.textContent));
    if (!a) return [];
    a.click();
    await U.settle();
    const t = [...document.querySelectorAll("table")].filter((x) => /Fecha inicio/i.test(x.innerText)).pop();
    if (!t) return [];
    return [...t.querySelectorAll("tr")]
      .map((r) => [...r.cells].map((c) => c.innerText.trim()))
      .filter((c) => c.length >= 10 && c[0] !== "Tipo");
  }
  // Columnas del histórico: 0 Tipo, 1 Autorización, 2 Fecha aut., 3 Cantidad, 4 Tarifa, 5 Valor,
  //                         6 Estado, 7 Código impresión, 8 Fecha inicio ejec., 9 Fecha final ejec.
  const sameAuth = (row, auth) => row[1].replace(/\s/g, "") === auth.replace(/^A/, "") || row[1].replace(/\s/g, "") === auth;

  // ---------- 1. escaneo ----------

  async function escanear() {
    busy = true;
    render();
    const cs = cards();
    const plan = [];
    if (!cs.length) {
      sessionStorage.setItem(PLAN_KEY, "[]");
      log("No hay autorizaciones sin imprimir. Nada que facturar por ahora.", "ok");
      busy = false;
      return render();
    }
    log(`Leyendo el histórico de ${cs.length} autorizaciones (solo lectura)…`);
    for (const [i, c] of cs.entries()) {
      const item = { ctl: c.ctl, os: c.os, auth: c.auth, cliente: c.cliente, actividad: c.actividad, valor: c.valor, adicion: c.adicion, ini: "", fin: "", nota: "", incluir: false };
      if (!c.auth) {
        item.nota = "No se pudo leer el número de autorización";
      } else if (c.impresion && c.impresion !== "0") {
        item.nota = `Ya impresa (lote ${c.impresion})`;
      } else {
        const rows = (await historico(c)).filter((r) => sameAuth(r, c.auth) && r[6] === "Autorizada");
        if (rows.length === 1 && rows[0][8] && rows[0][9]) {
          item.ini = U.dmyToYmd(rows[0][8]);
          item.fin = U.dmyToYmd(rows[0][9]);
          item.incluir = true;
        } else if (c.adicion) {
          item.nota = "Adición: el histórico no trae sus fechas. Ponlas a mano.";
        } else {
          item.nota = `El histórico no tiene una fila única «Autorizada» (${rows.length}). Revisar a mano.`;
        }
      }
      plan.push(item);
      if ((i + 1) % 5 === 0) log(`${i + 1}/${cs.length} leídas`);
    }
    sessionStorage.setItem(PLAN_KEY, JSON.stringify(plan));
    log(`Listo: ${plan.filter((p) => p.incluir).length} con fechas, ${plan.filter((p) => !p.incluir).length} para revisar.`, "ok");
    busy = false;
    render();
  }

  // ---------- 3. aprobar e imprimir ----------

  async function aprobarEImprimir() {
    const plan = getPlan();
    const sel = plan.filter((p) => p.incluir);
    const malas = sel.filter((p) => !/^\d{4}\/\d{2}\/\d{2}$/.test(p.ini) || !/^\d{4}\/\d{2}\/\d{2}$/.test(p.fin) || p.ini > p.fin);
    if (malas.length) {
      log(`Fechas incompletas o invertidas en: ${malas.map((p) => p.auth).join(", ")}`, "error");
      return;
    }
    const total = sel.reduce((s, p) => s + p.valor, 0);
    if (!confirm(`Se van a marcar ${sel.length} autorizaciones por ${U.fmtCOP(total)} y luego se dará «Imprimir actividades seleccionadas».\n\nImprimir no se puede deshacer. ¿Continuar?`)) return;

    busy = true;
    render();
    const alertas = [];
    const origAlert = window.alert;
    window.alert = (m) => { alertas.push(String(m)); log("Aviso del portal: " + m, "error"); };
    try {
      const byCtl = Object.fromEntries(cards().map((c) => [c.ctl, c]));
      for (const p of sel) {
        const c = byCtl[p.ctl];
        if (!c || c.auth !== p.auth) throw new Error(`La tarjeta de ${p.auth} cambió de lugar. Vuelve a «Cargar pendientes».`);
        if (!c.chk.checked) {
          c.chk.click();
          await U.settle();
        }
        const ini = document.getElementById(IDS.popIni);
        let box = ini;
        while (box && !/Código Autorización/.test(box.innerText || "")) box = box.parentElement;
        if (!box || !box.innerText.replace(/\s/g, "").includes(p.auth.replace(/^A/, ""))) throw new Error(`La ventana de fechas no corresponde a ${p.auth}.`);
        ini.value = p.ini;
        document.getElementById(IDS.popFin).value = p.fin;
        document.getElementById(IDS.popGuardar).click();
        await U.settle();
        if (!document.getElementById(c.chk.id).checked) throw new Error(`${p.auth} no quedó marcada después de Guardar.`);
        p.estado = "marcada";
        log(`${p.auth}: ${p.ini} – ${p.fin} guardado`, "ok");
        sessionStorage.setItem(PLAN_KEY, JSON.stringify(plan));
        render();
      }

      const btn = [...document.querySelectorAll("input[type=submit],input[type=button],button")].find((b) => /Imprimir Actividades seleccionadas/i.test(b.value || b.textContent));
      if (!btn) throw new Error("No encontré el botón «Imprimir actividades seleccionadas».");

      // Se registra justo antes de imprimir; reporte.js le pone el número de lote.
      const lote = { fecha: new Date().toISOString(), n: sel.length, total, lote: null, verificado: null, items: sel.map(({ auth, os, cliente, ini, fin, valor }) => ({ auth, os, cliente, ini, fin, valor })) };
      const hist = U.store.get("colmena.lotes", []);
      hist.unshift(lote);
      U.store.set("colmena.lotes", hist.slice(0, 50));
      log("Todas marcadas. Imprimiendo…", "ok");
      btn.click();
    } catch (e) {
      log(e.message, "error");
      log("Nada se imprimió. Las marcas hechas siguen en la página; puedes corregir y volver a aprobar.", "error");
    } finally {
      window.alert = origAlert;
      busy = false;
      render();
    }
  }

  // ---------- 5. verificar lote ----------

  // «Buscar» puede ser un postback completo (la página se recarga y retoma en init) o uno asíncrono
  // (la página sigue viva). Se deja la acción en sessionStorage y la consume quien llegue primero.
  async function buscarYLuego(next, { lote = "", estado = "1" }) {
    sessionStorage.setItem(NEXT_KEY, next);
    document.getElementById(IDS.lote).value = lote;
    document.getElementById(IDS.estadoImpresion).value = estado;
    document.getElementById(IDS.buscar).click();
    await U.settle();
    await U.sleep(800);
    await retomar();
  }

  function pedirVerificacion(numLote) {
    U.store.set("colmena.ultimoLote", numLote);
    return buscarYLuego("verificar:" + numLote, { lote: numLote, estado: "3" });
  }

  async function verificar(numLote) {
    busy = true;
    render();
    const hist = U.store.get("colmena.lotes", []);
    const lote = hist.find((l) => String(l.lote) === String(numLote)) || hist.find((l) => !l.lote);
    if (!lote) {
      log(`No tengo registro de lo aprobado para el lote ${numLote}.`, "error");
      busy = false;
      return render();
    }
    lote.lote = String(numLote);
    const esperado = Object.fromEntries(lote.items.map((i) => [i.auth, i]));
    const res = [];
    const cs = cards();
    log(`Verificando lote ${numLote}: ${cs.length} autorizaciones en el portal…`);
    for (const c of cs) {
      const row = (await historico(c)).find((r) => sameAuth(r, c.auth));
      const got = row ? U.dmyToYmd(row[8]) + " – " + U.dmyToYmd(row[9]) : "sin fila";
      const exp = esperado[c.auth];
      const ok = exp ? got === exp.ini + " – " + exp.fin && row[7] === String(numLote) : null;
      res.push({ auth: c.auth, cliente: c.cliente, got, esperado: exp ? exp.ini + " – " + exp.fin : "(no estaba en lo aprobado)", lote: row ? row[7] : "", ok });
    }
    const faltan = lote.items.filter((i) => !cs.some((c) => c.auth === i.auth)).map((i) => i.auth);
    const malas = res.filter((r) => r.ok === false);
    lote.verificado = { fecha: new Date().toISOString(), ok: res.filter((r) => r.ok).length, malas: malas.map((m) => m.auth), extra: res.filter((r) => r.ok === null).map((r) => r.auth), faltan };
    U.store.set("colmena.lotes", hist);
    sessionStorage.setItem("metron.colmena.verif", JSON.stringify(res));
    const okTodo = !malas.length && !faltan.length;
    log(okTodo ? `Lote ${numLote} verificado: ${lote.verificado.ok} correctas.` : `Lote ${numLote}: ${malas.length} distintas, ${faltan.length} faltan.`, okTodo ? "ok" : "error");
    busy = false;
    render("verif");
  }

  // ---------- interfaz ----------

  const getPlan = () => JSON.parse(sessionStorage.getItem(PLAN_KEY) || "[]");
  let tab = "aprobar";

  function render(t) {
    if (t) tab = t;
    const tabs = `<div class="metron-tabs">
      <button class="metron-btn ${tab === "aprobar" ? "" : "secondary"}" data-tab="aprobar">Aprobar</button>
      <button class="metron-btn ${tab === "verif" ? "" : "secondary"}" data-tab="verif">Verificación</button>
      <button class="metron-btn ${tab === "hist" ? "" : "secondary"}" data-tab="hist">Historial de lotes</button></div>`;
    body.innerHTML = tabs + (tab === "aprobar" ? viewAprobar() : tab === "verif" ? viewVerif() : viewHist());
    body.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => render(b.dataset.tab)));
    body.querySelectorAll("button.metron-btn:not([data-tab])").forEach((b) => (b.disabled = busy));
    wire();
  }

  function viewAprobar() {
    const plan = getPlan();
    const enPagina = cards().length;
    let h = `<div class="metron-note">Entra al portal y deja la página abierta. «Cargar pendientes» busca las <b>Sin imprimir</b> y lee el histórico de cada una sin cambiar nada.
      <br><b>No recargues ni le des «Buscar» entre aprobar e imprimir</b>: las marcas se pierden.</div>
      <button class="metron-btn" id="m-cargar">Cargar pendientes</button>
      <button class="metron-btn secondary" id="m-leer" title="Usa la búsqueda que ya está en pantalla">Leer lo que está en pantalla (${enPagina})</button>`;
    if (!plan.length) return h;
    const sel = plan.filter((p) => p.incluir);
    const total = sel.reduce((s, p) => s + p.valor, 0);
    h += `<div class="metron-total">${sel.length} de ${plan.length} seleccionadas · Total ${U.fmtCOP(total)}</div>
      <div style="max-height:45vh;overflow:auto"><table><thead><tr><th></th><th>Autorización</th><th>Cliente</th><th>Inicio</th><th>Fin</th><th class="num">Valor</th><th>Nota</th></tr></thead><tbody>`;
    plan.forEach((p, i) => {
      const cls = p.estado === "marcada" ? "done" : p.nota ? "warn" : "";
      const dis = p.nota && /Ya impresa|No se pudo/.test(p.nota) ? "disabled" : "";
      const fecha = (k) =>
        p.nota && !dis
          ? `<input type="date" data-i="${i}" data-k="${k}" value="${(p[k] || "").replace(/\//g, "-")}">`
          : U.esc(p[k]);
      h += `<tr class="${cls}"><td><input type="checkbox" data-sel="${i}" ${p.incluir ? "checked" : ""} ${dis}></td>
        <td>${U.esc(p.auth)}<br><small>OS ${U.esc(p.os)}</small></td><td>${U.esc(p.cliente)}</td>
        <td>${fecha("ini")}</td><td>${fecha("fin")}</td><td class="num">${U.fmtCOP(p.valor)}</td><td><small>${U.esc(p.nota || p.estado || "")}</small></td></tr>`;
    });
    h += `</tbody></table></div><button class="metron-btn" id="m-aprobar" ${sel.length ? "" : "disabled"}>Aprobar e imprimir (${sel.length})</button>`;
    return h;
  }

  function viewVerif() {
    const res = JSON.parse(sessionStorage.getItem("metron.colmena.verif") || "[]");
    let h = `<div class="metron-note">Después de imprimir, escribe el número de lote (sale en el reporte: «Número del Lote de Impresión») y verifica que el portal guardó las fechas aprobadas.</div>
      <input id="m-lote" placeholder="Número de lote" value="${U.esc(U.store.get("colmena.ultimoLote", ""))}" style="padding:5px;width:140px">
      <button class="metron-btn" id="m-verificar">Verificar lote</button>`;
    if (!res.length) return h;
    h += `<table><thead><tr><th>Autorización</th><th>Cliente</th><th>En el portal</th><th>Aprobado</th><th></th></tr></thead><tbody>`;
    res.forEach((r) => {
      h += `<tr class="${r.ok ? "done" : r.ok === false ? "fail" : "warn"}"><td>${U.esc(r.auth)}</td><td>${U.esc(r.cliente)}</td><td>${U.esc(r.got)}</td><td>${U.esc(r.esperado)}</td><td>${r.ok ? "✓" : r.ok === false ? "✗" : "?"}</td></tr>`;
    });
    return h + "</tbody></table>";
  }

  function viewHist() {
    const hist = U.store.get("colmena.lotes", []);
    if (!hist.length) return `<div class="metron-note">Todavía no hay lotes impresos desde este navegador.</div>`;
    let h = `<div class="metron-note">Lotes aprobados desde este navegador (los últimos 50).</div><table><thead><tr><th>Fecha</th><th>Lote</th><th class="num">Autorizaciones</th><th class="num">Total</th><th>Verificación</th></tr></thead><tbody>`;
    hist.forEach((l) => {
      const v = l.verificado;
      const vt = !v ? "pendiente" : !v.malas.length && !v.faltan.length ? `✓ ${v.ok} correctas` : `✗ ${v.malas.length} distintas, ${v.faltan.length} faltan`;
      h += `<tr><td>${new Date(l.fecha).toLocaleString("es-CO")}</td><td>${U.esc(l.lote || "—")}</td><td class="num">${l.n}</td><td class="num">${U.fmtCOP(l.total)}</td><td>${vt}</td></tr>`;
    });
    return h + `</tbody></table><button class="metron-btn secondary" id="m-csv">Descargar historial (CSV)</button>`;
  }

  function wire() {
    const on = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; };
    on("m-cargar", () => buscarYLuego("escanear", { estado: "1" }));
    on("m-leer", () => escanear());
    on("m-aprobar", () => aprobarEImprimir());
    on("m-verificar", () => {
      const n = document.getElementById("m-lote").value.trim();
      if (!/^\d+$/.test(n)) return log("Escribe el número de lote (solo dígitos).", "error");
      pedirVerificacion(n);
    });
    on("m-csv", () => {
      const rows = [["fecha", "lote", "autorizacion", "os", "cliente", "inicio", "fin", "valor"]];
      U.store.get("colmena.lotes", []).forEach((l) => l.items.forEach((i) => rows.push([l.fecha, l.lote || "", i.auth, i.os, i.cliente, i.ini, i.fin, i.valor])));
      const csv = rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(";")).join("\r\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
      a.download = "metron-colmena-lotes.csv";
      a.click();
    });
    body.querySelectorAll("[data-sel]").forEach((cb) => (cb.onchange = () => {
      const plan = getPlan();
      plan[cb.dataset.sel].incluir = cb.checked;
      sessionStorage.setItem(PLAN_KEY, JSON.stringify(plan));
      render();
    }));
    body.querySelectorAll("input[type=date][data-i]").forEach((inp) => (inp.onchange = () => {
      const plan = getPlan();
      const p = plan[inp.dataset.i];
      p[inp.dataset.k] = inp.value.replace(/-/g, "/");
      if (p.ini && p.fin) p.incluir = true;
      sessionStorage.setItem(PLAN_KEY, JSON.stringify(plan));
      render();
    }));
  }

  // ---------- arranque: retomar lo que quedó pendiente tras un postback ----------

  async function retomar() {
    const next = sessionStorage.getItem(NEXT_KEY);
    if (!next) return;
    sessionStorage.removeItem(NEXT_KEY);
    if (next === "escanear") await escanear();
    else if (next.startsWith("verificar:")) await verificar(next.split(":")[1]);
  }

  async function init() {
    render();
    await U.settle();
    await retomar();
  }
  init();
})();
