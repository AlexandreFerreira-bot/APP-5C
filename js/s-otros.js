/* =====================================================================
   OTROS PARTIDOS Y ENTRENAMIENTOS (en Competición)
   Cadetes, selección coruñesa y selección gallega: partidos y entrenos,
   resultado, qué jugadores fueron (minutos y goles) y clasificaciones.
   Todos lo ven; solo el entrenador lo edita.
   ===================================================================== */
const OT_EQ = { cadete: "Cadetes", seleccion_coruna: "Selección coruñesa", seleccion_gallega: "Selección gallega" };
let otFiltro = "todos", otEdit = null, otClasEdit = null;

const otEvento = id => (D.otro_evento || []).find(e => e.id === id);
const otParticipantes = id => (D.otra_convocatoria || []).filter(c => c.evento_id === id);
const otTitulo = e => e ? `${e.tipo === "entrenamiento" ? "Entreno" : "Partido"} · ${OT_EQ[e.equipo]}${e.rival ? (e.tipo === "partido" ? " vs " : " · ") + e.rival : ""}` : "";

function cOtros(){
  const ent = esEntrenador();
  const evs = (D.otro_evento || []).filter(e => otFiltro === "todos" || e.equipo === otFiltro).sort((a, b) => (b.fecha + (b.hora || "")).localeCompare(a.fecha + (a.hora || "")));
  const clas = (D.otra_clasificacion || []).filter(c => otFiltro === "todos" || c.equipo === otFiltro);
  const grupos = [...new Set(clas.map(c => c.equipo + "|" + c.competicion))];
  return `<section class="card">
    <div class="hrow"><h2>Otros partidos y entrenamientos</h2>${ent ? `<button class="btn small" onclick="otEdit={};render()">Añadir partido o entreno</button>` : ""}</div>
    <p class="muted">Lo que hacen nuestros jugadores con cadetes, con la selección coruñesa y con la gallega.</p>
    ${subtabs([["todos", "Todos"], ...Object.entries(OT_EQ)], otFiltro, "otIr")}
    ${otEdit ? otForm() : ""}
    <div class="otlista">${evs.map(otTarjeta).join("") || `<p class="muted">Todavía no hay ninguno${ent ? '. Pulsa "Añadir partido o entreno".' : "."}</p>`}</div>
  </section>
  <section class="card">
    <div class="hrow"><h2>Clasificaciones</h2>${ent ? `<button class="btn small" onclick="otClasEdit={equipo:'${otFiltro === "todos" ? "cadete" : otFiltro}',competicion:'',filas:[]};render()">Añadir clasificación</button>` : ""}</div>
    ${otClasEdit ? otClasForm() : ""}
    ${grupos.map(g => { const [eq, comp] = g.split("|"), filas = clas.filter(c => c.equipo === eq && c.competicion === comp).sort((a, b) => (a.posicion ?? 99) - (b.posicion ?? 99));
      return `<div class="otclas"><div class="hrow"><h3>${OT_EQ[eq]} · ${esc(comp)}</h3>${ent ? `<button class="btn small ghost" onclick="otEditarClas('${eq}', ${JSON.stringify(comp).replace(/"/g, "&quot;")})">Editar</button>` : ""}</div>
        <div class="scroll"><table class="clas"><thead><tr><th>#</th><th>Equipo</th><th class="n">PJ</th><th class="n">G</th><th class="n">E</th><th class="n">P</th><th class="n">GF</th><th class="n">GC</th><th class="n">Pts</th></tr></thead>
        <tbody>${filas.map(f => `<tr class="${f.es_nuestro ? "nos" : ""}"><td class="pos">${f.posicion ?? ""}</td><td><b>${esc(f.nombre_equipo)}</b></td>${["pj", "pg", "pe", "pp", "gf", "gc"].map(k => `<td class="n">${f[k] ?? "–"}</td>`).join("")}<td class="n pts">${f.pts ?? "–"}</td></tr>`).join("")}</tbody></table></div></div>`; }).join("")
      || (otClasEdit ? "" : `<p class="muted">Todavía no hay clasificaciones.</p>`)}
  </section>`;
}
function otIr(k){ otFiltro = k; render(); }

function otTarjeta(e){
  const ps = otParticipantes(e.id), res = e.tipo === "partido" && e.goles_favor != null && e.goles_contra != null;
  const cls = res ? (e.goles_favor > e.goles_contra ? "v" : e.goles_favor < e.goles_contra ? "d" : "") : "";
  return `<article class="otcard">
    <div class="otcab"><div><span class="otbadge ${e.equipo}">${OT_EQ[e.equipo]}</span><span class="otbadge tipo">${e.tipo === "entrenamiento" ? "Entreno" : "Partido"}</span>
      <h3>${e.tipo === "partido" ? (e.rival ? "vs " + esc(e.rival) : "Partido") : esc(e.rival || "Entrenamiento")}</h3>
      <small>${fLarga(e.fecha)}${e.hora ? " · " + hCorta(e.hora) : ""}${e.lugar ? " · " + esc(e.lugar) : ""}${e.competicion ? " · " + esc(e.competicion) : ""}</small></div>
      ${res ? `<span class="mres ${cls} otres">${e.goles_favor}-${e.goles_contra}</span>` : ""}</div>
    ${ps.length ? `<div class="otjug">${ps.map(p => { const j = D.jugador.find(x => x.id === p.jugador_id); if (!j) return "";
      return `<span class="otj ${p.estado === "convocado" ? "conv" : ""}">${avatar(j, "fav")}<b>${esc(j.nombre)}</b><small>${p.estado === "convocado" ? "Va a ir" : [p.minutos != null ? p.minutos + "'" : "", p.goles ? "⚽ " + p.goles : ""].filter(Boolean).join(" · ") || "Jugó"}</small></span>`; }).join("")}</div>` : ""}
    ${e.notas ? `<p class="ntxt">${esc(e.notas)}</p>` : ""}
    ${esEntrenador() ? `<div class="row"><button class="btn small ghost" onclick="otEdit=otEvento(${e.id});render()">Editar</button><button class="btn small ghost" onclick="borrarOtroEvento(${e.id})">Borrar</button></div>` : ""}
  </article>`;
}

function otForm(){
  const e = otEdit, ps = e.id ? otParticipantes(e.id) : [];
  const num = (id, v, max = 99) => `<input id="${id}" type="number" min="0" max="${max}" inputmode="numeric" value="${v ?? ""}">`;
  return `<div class="nform otform"><h3>${e.id ? "Editar" : "Nuevo"} partido o entreno</h3>
    <div class="grid3">
      <label>Equipo<select id="otEq">${Object.entries(OT_EQ).map(([k, t]) => `<option value="${k}" ${(e.equipo || (otFiltro !== "todos" ? otFiltro : "")) === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <label>Tipo<select id="otTi"><option value="partido">Partido</option><option value="entrenamiento" ${e.tipo === "entrenamiento" ? "selected" : ""}>Entrenamiento</option></select></label>
      <label>Fecha<input id="otFe" type="date" value="${e.fecha || hoyL()}"></label>
      <label>Hora<input id="otHo" type="time" value="${e.hora ? hCorta(e.hora) : ""}"></label>
      <label>Lugar<input id="otLu" maxlength="120" value="${esc(e.lugar || "")}"></label>
      <label>Competición o torneo<input id="otCo" maxlength="120" value="${esc(e.competicion || "")}"></label>
      <label>Rival (o tema del entreno)<input id="otRi" maxlength="120" value="${esc(e.rival || "")}"></label>
      <label>Goles a favor${num("otGf", e.goles_favor)}</label>
      <label>Goles en contra${num("otGc", e.goles_contra)}</label>
    </div>
    <label class="full">Notas<textarea id="otNo" rows="2" maxlength="1000">${esc(e.notas || "")}</textarea></label>
    <h3>Jugadores</h3><p class="muted">Marca los que fueron. Si aún no ha sido, pon "Va a ir". Ellos rellenarán su wellness pre y su RPE.</p>
    <div class="scroll"><table class="ottab"><thead><tr><th></th><th>Jugador</th><th>Estado</th><th>Minutos</th><th>Goles</th></tr></thead><tbody>
      ${D.jugador.map(j => { const p = ps.find(x => x.jugador_id === j.id);
        return `<tr><td><input type="checkbox" id="otP${j.id}" ${p ? "checked" : ""} aria-label="${esc(nombre(j))}"></td><td><label for="otP${j.id}">${j.dorsal != null ? `<b>${j.dorsal}</b> ` : ""}${esc(nombre(j))}</label></td>
          <td><select id="otS${j.id}"><option value="jugado">Fue</option><option value="convocado" ${p?.estado === "convocado" ? "selected" : ""}>Va a ir</option></select></td>
          <td>${num("otM" + j.id, p?.minutos, 200)}</td><td>${num("otG" + j.id, p?.goles, 30)}</td></tr>`; }).join("")}
    </tbody></table></div>
    <div class="row"><button class="btn" onclick="guardarOtroEvento()">Guardar</button><button class="btn ghost" onclick="otEdit=null;render()">Cancelar</button></div></div>`;
}
async function guardarOtroEvento(){
  const v = id => $(id).value.trim() || null, n = id => $(id).value === "" ? null : +$(id).value;
  const ev = { equipo: $("#otEq").value, tipo: $("#otTi").value, fecha: $("#otFe").value, hora: v("#otHo"), lugar: v("#otLu"), competicion: v("#otCo"), rival: v("#otRi"), goles_favor: n("#otGf"), goles_contra: n("#otGc"), notas: v("#otNo") };
  if (!ev.fecha) return toast("Pon la fecha");
  let id = otEdit.id, r;
  if (id) r = await sb.from("otro_evento").update(ev).eq("id", id);
  else { r = await sb.from("otro_evento").insert(ev).select("id").single(); id = r.data?.id; }
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  // Jugadores: añade, actualiza o quita
  const ya = otParticipantes(id), ops = [];
  for (const j of D.jugador) {
    const marcado = $("#otP" + j.id).checked, p = ya.find(x => x.jugador_id === j.id);
    const fila = { estado: $("#otS" + j.id).value, minutos: n("#otM" + j.id), goles: n("#otG" + j.id) };
    if (fila.minutos != null && (fila.minutos < 0 || fila.minutos > 200)) return toast("Minutos entre 0 y 200");
    if (marcado && p) ops.push(sb.from("otra_convocatoria").update(fila).eq("id", p.id));
    else if (marcado) ops.push(sb.from("otra_convocatoria").insert({ evento_id: id, jugador_id: j.id, ...fila }));
    else if (p) {
      if ((D.wellness_otro || []).some(w => w.otra_convocatoria_id === p.id) && !confirm(`${j.nombre} ya rellenó su wellness de este partido. ¿Quitarlo igualmente? Se borrará ese wellness.`)) continue;
      ops.push(sb.from("otra_convocatoria").delete().eq("id", p.id));
    }
  }
  const err = (await Promise.all(ops)).find(x => x.error);
  if (err) return toast("No se pudo guardar un jugador: " + err.error.message);
  otEdit = null; toast("Guardado"); await cargar(); render();
}
async function borrarOtroEvento(id){
  if (!confirm("¿Borrar este partido o entreno? Se borran también los minutos, goles y wellness de los jugadores en él.")) return;
  const r = await sb.from("otro_evento").delete().eq("id", id);
  if (r.error) return toast("No se pudo borrar: " + r.error.message);
  toast("Borrado"); await cargar(); render();
}

/* ---------- Clasificaciones de otras competiciones ---------- */
const OT_COLS = [["posicion", "#"], ["nombre_equipo", "Equipo"], ["pj", "PJ"], ["pg", "G"], ["pe", "E"], ["pp", "P"], ["gf", "GF"], ["gc", "GC"], ["pts", "Pts"]];
function otEditarClas(eq, comp){
  otClasEdit = { equipo: eq, competicion: comp, original: comp, filas: (D.otra_clasificacion || []).filter(c => c.equipo === eq && c.competicion === comp).sort((a, b) => (a.posicion ?? 99) - (b.posicion ?? 99)).map(f => ({ ...f })) };
  render();
}
function otClasForm(){
  const c = otClasEdit;
  if (!c.filas.length) c.filas = Array.from({ length: 6 }, (_, i) => ({ posicion: i + 1 }));
  return `<div class="nform otform"><div class="grid3">
      <label>Equipo<select id="ocEq">${Object.entries(OT_EQ).map(([k, t]) => `<option value="${k}" ${c.equipo === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <label style="grid-column:span 2">Competición o torneo<input id="ocCo" maxlength="120" value="${esc(c.competicion || "")}" placeholder="Por ejemplo: Liga cadete, Campeonato de selecciones…"></label></div>
    <div class="scroll"><table class="ottab"><thead><tr>${OT_COLS.map(([, t]) => `<th>${t}</th>`).join("")}<th>Nuestro</th><th></th></tr></thead><tbody>
      ${c.filas.map((f, i) => `<tr>${OT_COLS.map(([k]) => `<td><input data-f="${i}" data-k="${k}" ${k === "nombre_equipo" ? 'maxlength="80" style="min-width:160px"' : 'type="number" min="0" max="999" inputmode="numeric" style="width:58px"'} value="${esc(f[k] ?? "")}"></td>`).join("")}
        <td><input type="checkbox" data-f="${i}" data-k="es_nuestro" ${f.es_nuestro ? "checked" : ""} aria-label="Es nuestro equipo"></td>
        <td><button class="btn small ghost" onclick="otLeerClas();otClasEdit.filas.splice(${i},1);render()" aria-label="Quitar fila">✕</button></td></tr>`).join("")}
    </tbody></table></div>
    <div class="row"><button class="btn small ghost" onclick="otLeerClas();otClasEdit.filas.push({posicion:otClasEdit.filas.length+1});render()">Añadir fila</button></div>
    <div class="row"><button class="btn" onclick="guardarOtraClas()">Guardar clasificación</button><button class="btn ghost" onclick="otClasEdit=null;render()">Cancelar</button>
      ${c.original ? `<button class="btn ghost" onclick="borrarOtraClas()">Borrar clasificación</button>` : ""}</div></div>`;
}
function otLeerClas(){
  const c = otClasEdit; c.equipo = $("#ocEq").value; c.competicion = $("#ocCo").value.trim();
  document.querySelectorAll(".otform [data-f]").forEach(el => { const f = c.filas[+el.dataset.f], k = el.dataset.k;
    f[k] = k === "es_nuestro" ? el.checked : k === "nombre_equipo" ? el.value.trim() : el.value === "" ? null : +el.value; });
}
async function guardarOtraClas(){
  otLeerClas(); const c = otClasEdit;
  if (!c.competicion) return toast("Pon el nombre de la competición");
  const filas = c.filas.filter(f => f.nombre_equipo).map(f => { const o = { equipo: c.equipo, competicion: c.competicion, es_nuestro: !!f.es_nuestro }; OT_COLS.forEach(([k]) => o[k] = f[k] ?? null); return o; });
  if (!filas.length) return toast("Escribe al menos un equipo");
  // Se sustituye la clasificación entera: primero se guardan las filas nuevas y después se quitan las antiguas
  const viejas = (D.otra_clasificacion || []).filter(x => x.equipo === c.equipo && x.competicion === (c.original ?? c.competicion)).map(x => x.id);
  const r = await sb.from("otra_clasificacion").insert(filas);
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  if (viejas.length) await sb.from("otra_clasificacion").delete().in("id", viejas);
  otClasEdit = null; toast("Clasificación guardada"); await cargar(); render();
}
async function borrarOtraClas(){
  if (!confirm("¿Borrar esta clasificación entera?")) return;
  const c = otClasEdit, ids = (D.otra_clasificacion || []).filter(x => x.equipo === c.equipo && x.competicion === c.original).map(x => x.id);
  const r = await sb.from("otra_clasificacion").delete().in("id", ids);
  if (r.error) return toast("No se pudo borrar: " + r.error.message);
  otClasEdit = null; toast("Borrada"); await cargar(); render();
}
