/* =====================================================================
   EDICIÓN — para corregir cualquier fallo: plantilla, accesos y fotos,
   datos personales, partidos y entrenos, liga y escudos, datos de jugadores
   ===================================================================== */
let edTab = "fotos", corrTab = "stats";
const ED_TABS = [["fotos", "Fotos y escudos"], ["jugadores", "Plantilla y accesos"], ["personales", "Datos personales"], ["otras", "Otros partidos"], ["sesiones", "Partidos y entrenos"], ["liga", "Liga y escudos"], ["corregir", "Corregir datos"]];
function vEdicion(){
  if (!esEntrenador()) { $("#app").innerHTML = `<div class="card"><p class="muted">Este apartado es solo del entrenador.</p></div>`; return; }
  const cab = cabApartado("Edición", "Para arreglar cualquier fallo y gestionar la app.") + subtabs(ED_TABS, edTab, "edIr");
  if (edTab === "jugadores") vJugadores();
  else if (edTab === "sesiones") vSesiones();
  else if (edTab === "liga") { vLiga(); $("#app").insertAdjacentHTML("beforeend", edEscudos()); }
  else if (edTab === "personales") $("#app").innerHTML = edPersonales();
  else if (edTab === "fotos") $("#app").innerHTML = edFotos();
  else if (edTab === "otras") $("#app").innerHTML = edOtras();
  else if (edTab === "corregir") {
    if (corrTab === "diario") vDiario(); else vSeccion(corrTab);
    $("#app").insertAdjacentHTML("afterbegin", `<div class="banner">Los wellness y el RPE los rellenan los jugadores desde su zona. Usa esto solo para corregir un error.</div>
      ${subtabs([["stats", "Convocatoria, goles y tarjetas"], ["fisicos", "Minutos y sprints"], ["rpe", "RPE"], ["wpre", "Wellness pre"], ["diario", "Wellness diario"]], corrTab, "corrIr")}`);
  }
  $("#app").insertAdjacentHTML("afterbegin", cab);
}
function edIr(k){ edTab = k; render(); }
function corrIr(k){ corrTab = k; render(); }
function edPersonales(){
  return `<section class="card"><h2>Datos personales de los jugadores</h2><p class="muted">Los rellena cada jugador en su Perfil. Solo los ves tú.</p>
    <div class="scroll"><table class="mtab"><tr><th>Jugador</th><th>Nacimiento</th><th>Teléfono</th><th>Correo</th><th>Dirección</th><th>Club de fútbol</th><th>Tutor</th><th>Tel. tutor</th><th>Acceso</th></tr>
    ${D.jugador.map(j => { const d = D.datos_personales.find(x => x.jugador_id === j.id) || {}, p = D.perfiles.find(x => x.jugador_id === j.id);
      return `<tr><td><span class="eqc">${avatar(j, "avj sm")}<b>${j.dorsal ?? ""} ${esc(nombre(j))}</b></span></td><td>${d.fecha_nacimiento ? fCorta(d.fecha_nacimiento) + " " + d.fecha_nacimiento.slice(0, 4) : "–"}</td>
        <td>${d.telefono ? `<a href="tel:${esc(d.telefono)}">${esc(d.telefono)}</a>` : "–"}</td><td>${d.correo ? `<a href="mailto:${esc(d.correo)}">${esc(d.correo)}</a>` : "–"}</td><td>${esc(d.direccion || "–")}</td>
        <td>${esc(d.club_futbol || "–")}</td><td>${esc(d.tutor_nombre || "–")}</td><td>${d.tutor_telefono ? `<a href="tel:${esc(d.tutor_telefono)}">${esc(d.tutor_telefono)}</a>` : "–"}</td>
        <td>${p ? `<span class="pill g">${esc(p.usuario)}</span>` : `<span class="pill x">Sin acceso</span>`}</td></tr>`; }).join("")}</table></div></section>`;
}
function edEscudos(){
  return `<div class="card"><h2>Escudos de los equipos</h2><p class="muted">Sube el escudo de cada rival y saldrá en Competición, Calendario y Plan de partido. Si no hay, sale uno con sus iniciales.</p>
    <div class="escudos">${D.equipo.filter(e => !e.es_nuestro).map(e => `<label class="escsub" title="Cambiar escudo">${escudo(e, 56)}<span>${esc(e.nombre)}</span><input type="file" accept="image/*" hidden onchange="subirEscudo(${e.id}, this.files[0])"></label>`).join("")}</div></div>`;
}
async function subirEscudo(id, file){
  if (!file) return;
  try { const blob = await reducir(file, 256, "image/png"), path = `escudos/${id}-${Date.now()}.png`;
    const r = await sb.storage.from("fotos").upload(path, blob, { contentType: "image/png" }); if (r.error) throw r.error;
    const ant = D.equipo.find(e => e.id === id)?.escudo;
    const u = await sb.from("equipo").update({ escudo: path }).eq("id", id); if (u.error) throw u.error;
    if (ant) await sb.storage.from("fotos").remove([ant]);
    toast("Escudo guardado"); await cargar(); render();
  } catch (e) { toast("No se pudo subir: " + e.message); }
}

// Todas las fotos en un sitio: foto del equipo, foto de cada jugador, escudos y fotos de la presentación
function edFotos(){
  return `<section class="card"><h2>Foto del equipo</h2><p class="muted">Sale entera en el inicio de cada jugador y en la Presentación.</p>
      <div class="row" style="align-items:center">${D.fotoEquipo ? `<img src="${D.fotoEquipo}" alt="Foto del equipo" style="max-width:min(100%,420px);border-radius:10px">` : `<span class="muted">Todavía no hay foto del equipo.</span>`}
      <label class="btn" style="cursor:pointer">${D.fotoEquipo ? "Cambiar foto del equipo" : "Subir foto del equipo"}<input type="file" accept="image/*" hidden onchange="subirFoto(null, this.files[0])"></label></div></section>
    <section class="card"><h2>Fotos de los jugadores</h2><p class="muted">Pulsa en un jugador para subir o cambiar su foto de perfil.</p>
      <div class="escudos">${D.jugador.map(j => `<label class="escsub">${avatar(j, "fav")}<span>${j.dorsal ?? ""} ${esc(j.nombre)}</span><small class="muted">${j.foto ? "Cambiar" : "Subir foto"}</small><input type="file" accept="image/*" hidden onchange="subirFoto(${j.id}, this.files[0])"></label>`).join("")}</div></section>
    ${edEscudos()}
    <section class="card"><h2>Fotos de la presentación</h2><p class="muted">Salen en Presentación → El club, después de las fotos fijas.</p>
      <div class="escudos">${(D.galeriaPaths || []).map(p => `<div class="escsub"><img src="${D.fotos[p]}" alt="" style="width:100px;height:70px;object-fit:cover;border-radius:6px"><button class="btn small ghost" onclick="borrarFotoGaleria('${esc(p)}')">Quitar</button></div>`).join("") || `<span class="muted">Ninguna todavía.</span>`}</div>
      <p><label class="btn ghost" style="cursor:pointer">Añadir foto<input type="file" accept="image/*" hidden onchange="subirFotoGaleria(this.files[0])"></label></p></section>`;
}
async function borrarFotoGaleria(p){
  if (!confirm("¿Quitar esta foto de la presentación?")) return;
  const r = await sb.storage.from("fotos").remove([p]); if (r.error) return toast(r.error.message);
  toast("Foto quitada"); await cargar(); render();
}

/* ---------- Otros partidos: con cadetes o selecciones, fuera del Infantil A ---------- */
const TIPO_OTRA = { cadete: "Cadetes", seleccion_coruna: "Selección coruñesa", seleccion_gallega: "Selección gallega" };
let otraEdit = null;
function edOtras(){
  const o = D.otra_convocatoria.find(x => x.id === otraEdit) || {};
  const lista = D.otra_convocatoria.slice().sort((a, b) => b.fecha.localeCompare(a.fecha));
  return `<section class="card"><h2>${o.id ? "Editar" : "Añadir"} partido o convocatoria</h2>
    <p class="muted">Partidos con cadetes, con la selección coruñesa o con la gallega. Si aún no ha ido, marca "Va a ir". El jugador rellena su wellness pre y su RPE desde su zona.</p>
    <div class="grid3">
      <label>Jugador<select id="ocJ">${D.jugador.map(j => `<option value="${j.id}" ${o.jugador_id === j.id ? "selected" : ""}>${esc(nombre(j))}</option>`).join("")}</select></label>
      <label>Con quién<select id="ocT">${Object.entries(TIPO_OTRA).map(([k, t]) => `<option value="${k}" ${o.tipo === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <label>Estado<select id="ocE"><option value="jugado">Ya jugó</option><option value="convocado" ${o.estado === "convocado" ? "selected" : ""}>Va a ir</option></select></label>
      <label>Fecha<input id="ocF" type="date" value="${o.fecha || hoyL()}"></label>
      <label>Rival, torneo o concentración<input id="ocEv" maxlength="120" value="${esc(o.evento || "")}"></label>
      <label>Minutos<input id="ocM" type="number" min="0" max="200" inputmode="numeric" value="${o.minutos ?? ""}"></label>
      <label>Goles<input id="ocG" type="number" min="0" max="30" inputmode="numeric" value="${o.goles ?? ""}"></label>
      <label style="grid-column:span 2">Notas<input id="ocN" maxlength="300" value="${esc(o.notas || "")}"></label>
    </div>
    <p><button class="btn" onclick="guardarOtra()">${o.id ? "Guardar cambios" : "Añadir"}</button> ${o.id ? `<button class="btn ghost" onclick="otraEdit=null;render()">Cancelar</button>` : ""}</p></section>
    <section class="card"><h2>Registradas (${lista.length})</h2><div class="scroll"><table>
      <thead><tr><th>Fecha</th><th>Jugador</th><th>Con quién</th><th>Rival / evento</th><th>Estado</th><th class="n">Min</th><th class="n">Goles</th><th>Pre</th><th>RPE</th><th></th></tr></thead>
      <tbody>${lista.map(x => `<tr><td>${fCorta(x.fecha)}</td><td>${esc(D.jugador.find(j => j.id === x.jugador_id) ? nombre(D.jugador.find(j => j.id === x.jugador_id)) : "–")}</td><td>${TIPO_OTRA[x.tipo]}</td><td>${esc(x.evento || "–")}</td>
        <td>${x.estado === "convocado" ? `<span class="pill y">Va a ir</span>` : `<span class="pill g">Jugó</span>`}</td><td class="n">${x.minutos ?? "–"}</td><td class="n">${x.goles ?? "–"}</td>
        ${(w => `<td><span class="pill ${w?.cansancio != null ? "g" : "x"}">${w?.cansancio != null ? "✓" : "–"}</span></td><td><span class="pill ${w?.esfuerzo_percibido != null ? "g" : "x"}">${w?.esfuerzo_percibido ?? "–"}</span></td>`)((D.wellness_otro || []).find(y => y.otra_convocatoria_id === x.id))}
        <td><button class="btn small ghost" onclick="otraEdit=${x.id};render()">Editar</button> <button class="btn small ghost" onclick="borrarOtra(${x.id})">Borrar</button></td></tr>`).join("") || `<tr><td colspan="10" class="muted">Todavía no hay ninguna.</td></tr>`}</tbody></table></div></section>`;
}
async function guardarOtra(){
  const num = id => $(id).value === "" ? null : +$(id).value;
  const fila = { jugador_id: +$("#ocJ").value, tipo: $("#ocT").value, estado: $("#ocE").value, fecha: $("#ocF").value, evento: $("#ocEv").value.trim() || null, minutos: num("#ocM"), goles: num("#ocG"), notas: $("#ocN").value.trim() || null };
  if (!fila.fecha) return toast("Pon la fecha");
  if (fila.minutos != null && (fila.minutos < 0 || fila.minutos > 200)) return toast("Minutos entre 0 y 200");
  const r = otraEdit ? await sb.from("otra_convocatoria").update(fila).eq("id", otraEdit) : await sb.from("otra_convocatoria").insert(fila);
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  otraEdit = null; toast("Guardado"); await cargar(); render();
}
async function borrarOtra(id){
  if (!confirm("¿Borrar este registro?")) return;
  const r = await sb.from("otra_convocatoria").delete().eq("id", id);
  if (r.error) return toast("No se pudo borrar: " + r.error.message);
  toast("Borrado"); await cargar(); render();
}
