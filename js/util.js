/* =====================================================================
   UTILIDADES COMPARTIDAS por todos los apartados
   ===================================================================== */
const pad2 = n => String(n).padStart(2, "0");
const diaL = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const hoyL = () => diaL(new Date());
const masDias = (f, n) => { const d = new Date(f + "T12:00"); d.setDate(d.getDate() + n); return diaL(d); };
const fLarga = f => new Date(f + "T12:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
const fCorta = f => f ? new Date(f + "T12:00").toLocaleDateString("es-ES", { day: "numeric", month: "short" }).replace(".", "") : "–";
const hCorta = h => h ? h.slice(0, 5) : "";
const siglas = t => (t || "?").replace(/\b(FS|F\.S\.|CD|SD|CF|UD|AD|SDR|ED|CDF|FSF)\b/gi, "").trim().split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0, 3).toUpperCase() || "R";
const icono = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
const NUESTRO_ID = () => D.equipo.find(e => e.es_nuestro)?.id;

// Escudo de un equipo: el real si se subió en Edición, si no uno con sus iniciales y un color fijo
function escudo(eq, tam = 40){
  if (!eq) return "";
  if (eq.es_nuestro) return `<img src="img/escudo-5c.png" width="${tam}" height="${tam}" alt="5 Coruña FS" class="esc">`;
  if (eq.escudo && D.fotos?.[eq.escudo]) return `<img src="${D.fotos[eq.escudo]}" width="${tam}" height="${tam}" alt="${esc(eq.nombre)}" class="esc">`;
  let h = 0; for (const c of eq.nombre) h = (h * 31 + c.charCodeAt(0)) % 360;
  const c1 = `hsl(${h} 62% 38%)`, c2 = `hsl(${(h + 40) % 360} 70% 88%)`;
  return `<svg class="esc" width="${tam}" height="${tam}" viewBox="0 0 40 44" role="img" aria-label="${esc(eq.nombre)}">
    <path d="M20 2 L37 8 V22 C37 33 29 39 20 42 C11 39 3 33 3 22 V8 Z" fill="${c1}" stroke="#fff" stroke-width="2"/>
    <path d="M20 2 L37 8 V16 H3 V8 Z" fill="${c2}" opacity=".35"/>
    <text x="20" y="29" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="13" fill="#fff">${esc(siglas(eq.nombre))}</text></svg>`;
}
const equipoDe = id => D.equipo.find(e => e.id === id);

// Estado de cada jugador para planificar: semáforo OK / duda / alerta
const SEMAF = { g: ["OK", "✅", "Disponible"], y: ["Duda", "🤔", "Con dudas"], r: ["Alerta", "⚠️", "No recomendado"], x: ["Sin datos", "·", "Sin datos"] };
const nivel = e => e.disp == null ? "x" : e.disp >= 70 ? "g" : e.disp >= 50 ? "y" : "r";
function carga7(jid){
  const cs = cargas(jid), fin = hoyL(), ini = masDias(fin, -6);
  return cs.filter(c => c.fecha >= ini && c.fecha <= fin).reduce((a, c) => a + c.ua, 0);
}
// Ratio carga aguda (7 días) / crónica (media semanal de 28 días)
function acwr(jid, fin = hoyL()){
  const cs = cargas(jid), a = cs.filter(c => c.fecha > masDias(fin, -7) && c.fecha <= fin).reduce((s, c) => s + c.ua, 0);
  const cr = cs.filter(c => c.fecha > masDias(fin, -28) && c.fecha <= fin).reduce((s, c) => s + c.ua, 0) / 4;
  return cr ? a / cr : null;
}
// Ficha visual de un jugador con todo lo que hay que saber para planificar
function fichaEstado(e, opts = {}){
  const n = nivel(e), [txt, emo] = SEMAF[n], j = e.j;
  const sel = opts.sel, click = opts.onclick ? `onclick="${opts.onclick}"` : "";
  const dolor = (() => { const w = ultimo(D.wellness_diario.filter(r => r.jugador_id === j.id), "fecha"); return w && w.dolor_muscular <= 2; })();
  return `<div class="ficha f-${n} ${sel ? "sel" : ""} ${opts.onclick ? "clic" : ""}" ${click} ${opts.onclick ? `role="button" tabindex="0" aria-pressed="${!!sel}"` : ""}>
    <div class="fcab">${avatar(j, "fav")}<div class="fnom"><b>${esc(j.nombre)}</b><small>${esc(j.apellidos)}</small><small>${j.dorsal ?? "–"} · ${esc(j.posicion || "–")}</small></div>
      <span class="fsem" title="${SEMAF[n][2]}">${emo}<em>${txt}</em></span></div>
    <div class="fdat">
      <span><small>Disponib.</small><b>${e.disp ?? "–"}${e.disp != null ? "%" : ""}</b></span>
      <span><small>Wellness día</small><b>${e.wdM ?? "–"}${e.wdM != null ? "%" : ""}</b></span>
      <span><small>Wellness pre</small><b>${e.wpM ?? "–"}${e.wpM != null ? "%" : ""}</b></span>
      <span><small>Último RPE</small><b>${e.rpe ?? "–"}</b></span>
      <span><small>Min. últ. partido</small><b>${e.min ?? "–"}</b></span>
      <span><small>Carga 7 días</small><b>${carga7(j.id)}</b></span>
    </div>
    ${dolor ? `<p class="faviso">Dolor muscular alto en su último wellness</p>` : ""}
    ${opts.pie || ""}</div>`;
}
// Mini-gráfico de barras HTML
function barras(datos, { max, unidad = "", color } = {}){
  const m = max ?? Math.max(1, ...datos.map(d => d.v || 0));
  return `<div class="hbar">${datos.map(d => `<div class="hb"><span class="hbl">${d.l}</span><div class="hbt"><i style="width:${Math.max(0, (d.v || 0) / m * 100)}%;${d.c || color ? `background:${d.c || color}` : ""}"></i></div><b>${d.v ?? "–"}${d.v != null ? unidad : ""}</b></div>`).join("")}</div>`;
}
// Sub-pestañas dentro de un apartado
function subtabs(lista, actual, fn){
  return `<div class="subtabs" role="tablist">${lista.map(([k, t]) => `<button role="tab" aria-selected="${k === actual}" class="${k === actual ? "on" : ""}" onclick="${fn}('${k}')">${t}</button>`).join("")}</div>`;
}
// Cabecera grande de cada apartado
const cabApartado = (titulo, sub, extra = "") => `<div class="apcab"><div><h2>${titulo}</h2>${sub ? `<p>${sub}</p>` : ""}</div>${extra}</div>`;
// Gráficos Chart.js: se destruyen al cambiar de vista
const CHARTS = [];
function grafico(id, cfg){
  const c = document.getElementById(id); if (!c || typeof Chart === "undefined") return;
  CHARTS.push(new Chart(c, cfg));
}
function limpiarGraficos(){ while (CHARTS.length) CHARTS.pop().destroy(); }
const COL = { rojo: "#D0112B", negro: "#18191D", azul: "#1E5FA8", verde: "#1E8A4C", ambar: "#D99A00", gris: "#9A9CA3" };
// Ventana modal sencilla
function modal(html){
  let d = document.getElementById("modalDlg");
  if (!d) { d = document.createElement("dialog"); d.id = "modalDlg"; d.className = "modal"; document.body.appendChild(d); d.addEventListener("click", e => { if (e.target === d) d.close(); }); }
  d.innerHTML = `<button class="mcerrar" onclick="modalDlg.close()" aria-label="Cerrar">✕</button>${html}`; d.showModal();
}
const youtubeId = u => (u || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1];
const enlaceSeguro = u => /^https?:\/\//i.test(u || "") ? u : "";

/* ---------- Contraseñas ocultas ---------- */
// Botón de ojo para ver u ocultar lo escrito en un campo de contraseña
const ojo = () => `<button type="button" class="ojo" aria-label="Mostrar u ocultar la contraseña" onclick="verClave(this)">${icono("M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z")}</button>`;
function verClave(b){ const i = b.previousElementSibling; i.type = i.type === "password" ? "text" : "password"; b.classList.toggle("on", i.type === "text"); }
// En la ventana de "Acceso guardado" la contraseña sale tapada hasta pulsar "Mostrar"
function ponerClaveDlg(pw){
  const el = document.querySelector("#credDlg .cpas"), b = document.querySelector("#credDlg .cver");
  el.dataset.clave = pw || ""; el.textContent = pw ? "••••••••" : "(la de antes, sin cambios)";
  b.hidden = !pw; b.textContent = "Mostrar";
}
function verClaveDlg(){
  const el = document.querySelector("#credDlg .cpas"), b = document.querySelector("#credDlg .cver"), ver = b.textContent === "Mostrar";
  el.textContent = ver ? el.dataset.clave : "••••••••"; b.textContent = ver ? "Ocultar" : "Mostrar";
}
