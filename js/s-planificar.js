/* =====================================================================
   PLANIFICAR — sesión (fecha, hora, lugar, objetivo), plantilla con su
   estado, tareas por fases y categorías, y batería de entrenamientos
   ===================================================================== */
const FASES = [["calentamiento", "1 · Calentamiento"], ["principal", "2 · Parte principal"], ["final", "3 · Parte final"]];
const faseDe = t => t.parte === "calentamiento" ? "calentamiento" : /calma|final/.test(t.parte || "") ? "final" : "principal";
const CATEGORIAS = [["activacion", "Activación"], ["salida_balon", "Salida de balón"], ["ataque_5v4", "Ataque 5x4"], ["defensa_4v5", "Defensa 4x5"],
  ["ataque_4v3", "Ataque 4x3"], ["defensa_3v4", "Defensa 3x4"], ["finalizacion", "Finalización"], ["transiciones", "Transiciones"],
  ["posesion", "Posesión"], ["presion", "Presión"], ["abp", "Balón parado"], ["juego_real", "Juego real"], ["tecnica", "Técnica"], ["vuelta_calma", "Vuelta a la calma"]];
const nomCat = c => CATEGORIAS.find(x => x[0] === c)?.[1] || "Otra";
const OBJETIVOS2 = [["Salida de balón", ["salida_balon", "posesion"]], ["Ataque posicional", ["posesion", "finalizacion", "ataque_4v3"]],
  ["Superioridad 5x4", ["ataque_5v4", "defensa_4v5"]], ["Superioridad 4x3", ["ataque_4v3", "defensa_3v4"]], ["Finalización", ["finalizacion", "tecnica"]],
  ["Transiciones", ["transiciones", "presion"]], ["Defensa y presión", ["presion", "defensa_3v4", "defensa_4v5"]], ["Balón parado", ["abp"]],
  ["Recuperación", ["tecnica", "vuelta_calma"]]];
const catsObjetivo = o => [...(OBJETIVOS2.find(x => x[0] === o)?.[1] || []), "activacion", "juego_real", "vuelta_calma"];

let P2 = null, filtroCat = "todas";
function nuevoPlan2(){
  P2 = { id: null, fecha: masDias(hoyL(), 1), hora: "19:00", lugar: "Novo Mesoiro", objetivo: OBJETIVOS2[0][0], notas: "",
    tareas: { calentamiento: [], principal: [], final: [] }, conv: new Set(estadoJugadores().filter(e => nivel(e) !== "r").map(e => e.j.id)) };
}
function abrirEntreno(id){
  const e = D.entrenamiento.find(x => x.id === id); if (!e) return;
  const t = { calentamiento: [], principal: [], final: [] };
  D.tiene.filter(x => x.entrenamiento_id === id).sort((a, b) => (a.orden || 0) - (b.orden || 0)).forEach(x => { const ta = D.tarea.find(y => y.id === x.tarea_id); if (ta) t[faseDe(ta)].push(ta.id); });
  P2 = { id, fecha: e.fecha, hora: hCorta(e.hora) || "19:00", lugar: e.lugar || "", objetivo: e.objetivo || OBJETIVOS2[0][0], notas: "",
    tareas: t, conv: new Set(D.entrena.filter(x => x.entrenamiento_id === id).map(x => x.jugador_id)) };
  irA("planificar"); scrollTo({ top: 0, behavior: "smooth" });
}

function vPlanificar2(){
  if (!P2) nuevoPlan2();
  const est = estadoJugadores(), ed = esEntrenador();
  const cuenta = { g: 0, y: 0, r: 0, x: 0 }; est.forEach(e => cuenta[nivel(e)]++);
  const recom = catsObjetivo(P2.objetivo);
  const todas = Object.values(P2.tareas).flat();
  const dur = todas.reduce((a, id) => a + (D.tarea.find(t => t.id === id)?.duracion || 0), 0);
  const lib = D.tarea.filter(t => filtroCat === "todas" ? true : filtroCat === "recom" ? recom.includes(t.categoria) : t.categoria === filtroCat)
    .sort((a, b) => (recom.includes(b.categoria) - recom.includes(a.categoria)) || a.nombre.localeCompare(b.nombre));
  const rojosConv = est.filter(e => nivel(e) === "r" && P2.conv.has(e.j.id));
  const bateria = [...D.entrenamiento].sort((a, b) => (b.fecha + (b.hora || "")).localeCompare(a.fecha + (a.hora || "")));
  $("#app").className = "fondo-pizarra";
  $("#app").innerHTML = `
  ${cabApartado("Planificar entrenamiento", ed ? (P2.id ? `Editando el entreno del ${fCorta(P2.fecha)}` : "Nuevo entrenamiento") : "Aquí solo puedes mirar: el entrenamiento lo prepara el entrenador.",
    `<div class="semres"><span class="s-g">✅ ${cuenta.g} OK</span><span class="s-y">🤔 ${cuenta.y} duda</span><span class="s-r">⚠️ ${cuenta.r} alerta</span>${cuenta.x ? `<span class="s-x">${cuenta.x} sin datos</span>` : ""}</div>`)}
  <fieldset class="nofs" ${ed ? "" : "disabled"}>
  <section class="card pz">
    <h2>1. La sesión</h2>
    <div class="ses-grid">
      <label>Fecha<input type="date" value="${P2.fecha}" onchange="P2.fecha=this.value"></label>
      <label>Hora<input type="time" value="${P2.hora}" onchange="P2.hora=this.value"></label>
      <label>Lugar<input value="${esc(P2.lugar)}" onchange="P2.lugar=this.value" placeholder="Pabellón"></label>
    </div>
    <p class="lbl">Objetivo de la sesión</p>
    <div class="chips">${OBJETIVOS2.map(([o]) => `<button type="button" class="chip ${o === P2.objetivo ? "on" : ""}" onclick="P2.objetivo='${o}';filtroCat='recom';render()">${o}</button>`).join("")}</div>
  </section>

  <section class="card pz">
    <div class="hrow"><h2>2. Jugadores</h2>${ed ? `<div class="row"><button type="button" class="btn small" onclick="P2.conv=new Set(estadoJugadores().filter(e=>nivel(e)!=='r').map(e=>e.j.id));render()">Elegir los recomendados</button>
      <button type="button" class="btn small ghost" onclick="P2.conv=new Set(D.jugador.map(j=>j.id));render()">Todos</button><button type="button" class="btn small ghost" onclick="P2.conv=new Set();render()">Ninguno</button></div>` : ""}</div>
    <p class="muted">Te recomiendo según su estado: <b>✅ OK</b> bien para entrenar normal · <b>🤔 duda</b> vigilar la carga · <b>⚠️ alerta</b> mejor compensatorio o descanso. ${ed ? "Pulsa una ficha para meterlo o sacarlo del entreno." : ""}</p>
    <div class="fichas">${est.map(e => fichaEstado(e, { sel: P2.conv.has(e.j.id), onclick: ed ? `togConv(${e.j.id})` : "",
      pie: `<div class="fpie">${P2.conv.has(e.j.id) ? "En el entreno" : "Fuera"}</div>` })).join("")}</div>
    ${rojosConv.length ? `<div class="banner">⚠️ Has metido a ${rojosConv.map(e => esc(e.j.nombre)).join(", ")} con alerta: añade el compensatorio o baja su carga.</div>` : ""}
  </section>

  <section class="card pz">
    <div class="hrow"><h2>3. Tareas</h2><span class="muted">${todas.length} tareas · ${dur} min</span></div>
    <div class="fases">${FASES.map(([f, nom]) => { const ids = P2.tareas[f]; const m = ids.reduce((a, id) => a + (D.tarea.find(t => t.id === id)?.duracion || 0), 0);
      return `<div class="fase"><h3>${nom}<small>${m} min</small></h3>
        ${ids.map((id, i) => { const t = D.tarea.find(x => x.id === id); if (!t) return ""; return `<div class="tsel">${miniTarea(t)}<div><b>${esc(t.nombre)}</b><small>${nomCat(t.categoria)} · ${t.duracion || "?"} min · ${esc(t.intensidad || "")}</small></div>
          ${ed ? `<div class="tbtns"><button type="button" title="Subir" onclick="moverT('${f}',${i},-1)" ${i ? "" : "disabled"}>↑</button><button type="button" title="Bajar" onclick="moverT('${f}',${i},1)" ${i < ids.length - 1 ? "" : "disabled"}>↓</button><button type="button" title="Quitar" onclick="P2.tareas['${f}'].splice(${i},1);render()">✕</button></div>` : ""}</div>`; }).join("") || `<p class="muted vacio">Sin tareas todavía</p>`}</div>`; }).join("")}</div>
    ${ed ? `<p class="lbl">Banco de tareas</p>
    <div class="chips">${[["recom", "★ Recomendadas"], ["todas", "Todas"], ...CATEGORIAS].map(([k, t]) => `<button type="button" class="chip ${filtroCat === k ? "on" : ""}" onclick="filtroCat='${k}';render()">${t}</button>`).join("")}</div>
    <div class="banco">${lib.map(t => `<div class="tlib ${recom.includes(t.categoria) ? "rec" : ""}">${miniTarea(t)}<div class="tinfo"><b>${recom.includes(t.categoria) ? "★ " : ""}${esc(t.nombre)}</b>
        <small>${nomCat(t.categoria)} · ${t.duracion || "?"} min · ${esc(t.intensidad || "")}</small>${t.descripcion ? `<small class="tdesc">${esc(t.descripcion)}</small>` : ""}</div>
        <div class="tadd">${FASES.map(([f], i) => `<button type="button" class="${faseDe(t) === f ? "pref" : ""}" title="Añadir a ${FASES[i][1]}" onclick="addT('${f}',${t.id})">${i + 1}</button>`).join("")}</div></div>`).join("") || `<p class="muted">No hay tareas de esta categoría.</p>`}</div>
    <details class="nueva"><summary>Crear una tarea nueva</summary>
      <div class="ses-grid"><label>Nombre<input id="ntNom"></label><label>Fase<select id="ntParte"><option value="calentamiento">Calentamiento</option><option value="principal" selected>Parte principal</option><option value="vuelta a la calma">Parte final</option></select></label>
      <label>Categoría<select id="ntCat">${CATEGORIAS.map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}</select></label><label>Minutos<input id="ntDur" type="number" min="1" max="90" value="12"></label>
      <label>Intensidad<select id="ntInt"><option>baja</option><option selected>media</option><option>alta</option></select></label></div>
      <label class="full">Descripción<textarea id="ntDesc" rows="2"></textarea></label><button type="button" class="btn small" onclick="crearTarea()">Crear tarea</button></details>` : ""}
  </section>

  ${ed ? `<section class="card pz guardar">
    <div><b>${fCorta(P2.fecha)} · ${P2.hora} · ${esc(P2.lugar || "sin lugar")}</b><span>${esc(P2.objetivo)} · ${P2.conv.size} jugadores · ${todas.length} tareas · ${dur} min</span></div>
    <div class="row">${P2.id ? `<button type="button" class="btn ghost" onclick="nuevoPlan2();render()">Nuevo</button>` : ""}<button type="button" class="btn grande" onclick="guardarEntreno()">${P2.id ? "Guardar cambios" : "Guardar entrenamiento"}</button></div>
  </section>` : ""}
  </fieldset>

  <section class="card pz">
    <h2>Batería de entrenamientos <span class="muted">${bateria.length}</span></h2>
    <div class="bateria">${bateria.map(e => { const ts = D.tiene.filter(x => x.entrenamiento_id === e.id), m = ts.reduce((a, x) => a + (D.tarea.find(t => t.id === x.tarea_id)?.duracion || 0), 0), nj = D.entrena.filter(x => x.entrenamiento_id === e.id).length;
      return `<article class="bent ${e.id === P2.id ? "act" : ""} ${e.fecha > hoyL() ? "fut" : ""}"><div class="bfecha"><b>${new Date(e.fecha + "T12:00").getDate()}</b><small>${new Date(e.fecha + "T12:00").toLocaleDateString("es-ES", { month: "short" })}</small></div>
        <div class="binfo"><b>${esc(e.objetivo || "Entrenamiento")}</b><small>${hCorta(e.hora)} · ${esc(e.lugar || "")}</small><small>${ts.length} tareas · ${m} min · ${nj} jugadores</small></div>
        <div class="row"><button class="btn small ghost" onclick="verEntreno(${e.id})">Ver</button>${ed ? `<button class="btn small" onclick="abrirEntreno(${e.id})">Editar</button><button class="btn small ghost" onclick="duplicarEntreno(${e.id})">Duplicar</button>` : ""}</div></article>`; }).join("") || `<p class="muted">Todavía no hay entrenamientos guardados.</p>`}</div>
  </section>`;
}
function togConv(id){ P2.conv.has(id) ? P2.conv.delete(id) : P2.conv.add(id); render(); }
function addT(f, id){ if (Object.values(P2.tareas).flat().includes(id)) return toast("Esa tarea ya está en la sesión"); P2.tareas[f].push(id); render(); }
function moverT(f, i, d){ const a = P2.tareas[f]; [a[i], a[i + d]] = [a[i + d], a[i]]; render(); }
async function crearTarea(){
  const n = $("#ntNom").value.trim(); if (!n) return toast("Pon un nombre");
  const r = await sb.from("tarea").insert({ nombre: n, parte: $("#ntParte").value, categoria: $("#ntCat").value, duracion: +$("#ntDur").value || null, intensidad: $("#ntInt").value, descripcion: $("#ntDesc").value.trim() || null });
  if (r.error) return toast("No se pudo crear: " + r.error.message);
  toast("Tarea creada"); await cargar(); filtroCat = $("#ntCat")?.value || filtroCat; render();
}
async function guardarEntreno(){
  if (!P2.fecha) return toast("Pon la fecha");
  const fila = { fecha: P2.fecha, hora: P2.hora || null, lugar: P2.lugar || null, objetivo: P2.objetivo };
  let id = P2.id, r;
  if (id) r = await sb.from("entrenamiento").update(fila).eq("id", id);
  else { r = await sb.from("entrenamiento").insert(fila).select("id").single(); id = r.data?.id; }
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  // Tareas en orden: calentamiento, principal y final
  await sb.from("tiene").delete().eq("entrenamiento_id", id);
  const ts = Object.values(P2.tareas).flat().map((t, i) => ({ entrenamiento_id: id, tarea_id: t, orden: i + 1 }));
  if (ts.length) { r = await sb.from("tiene").insert(ts); if (r.error) return toast("Error en las tareas: " + r.error.message); }
  // Jugadores: se quitan los que ya no están y se añaden los nuevos (no se borra nada de lo que rellenaron)
  const antes = new Set(D.entrena.filter(x => x.entrenamiento_id === id).map(x => x.jugador_id));
  const fuera = [...antes].filter(j => !P2.conv.has(j)), nuevos = [...P2.conv].filter(j => !antes.has(j));
  if (fuera.length) await sb.from("entrena").delete().eq("entrenamiento_id", id).in("jugador_id", fuera);
  if (nuevos.length) { r = await sb.from("entrena").insert(nuevos.map(j => ({ entrenamiento_id: id, jugador_id: j }))); if (r.error) return toast("Error en los jugadores: " + r.error.message); }
  P2.id = id; toast("Entrenamiento guardado en la batería"); await cargar(); render();
}
function duplicarEntreno(id){ abrirEntreno(id); P2.id = null; P2.fecha = masDias(hoyL(), 1); render(); toast("Copia lista: cambia la fecha y guarda"); }
function verEntreno(id){
  const e = D.entrenamiento.find(x => x.id === id); if (!e) return;
  const ts = D.tiene.filter(x => x.entrenamiento_id === id).sort((a, b) => (a.orden || 0) - (b.orden || 0)).map(x => D.tarea.find(t => t.id === x.tarea_id)).filter(Boolean);
  const js = D.entrena.filter(x => x.entrenamiento_id === id);
  const rpes = js.filter(x => x.esfuerzo_percibido != null);
  modal(`<h2>${esc(e.objetivo || "Entrenamiento")}</h2><p class="muted">${fLarga(e.fecha)} · ${hCorta(e.hora)} · ${esc(e.lugar || "")}</p>
    ${FASES.map(([f, nom]) => { const l = ts.filter(t => faseDe(t) === f); return l.length ? `<h3>${nom}</h3>${l.map(t => `<div class="tsel">${miniTarea(t)}<div><b>${esc(t.nombre)}</b><small>${nomCat(t.categoria)} · ${t.duracion || "?"} min</small></div></div>`).join("")}` : ""; }).join("") || `<p class="muted">Sin tareas.</p>`}
    <h3>Jugadores (${js.length})</h3><p>${js.map(x => { const j = D.jugador.find(y => y.id === x.jugador_id); return j ? `<span class="tagj">${j.dorsal ?? ""} ${esc(j.nombre)}${x.esfuerzo_percibido != null ? ` · RPE ${x.esfuerzo_percibido}` : ""}</span>` : ""; }).join(" ") || "–"}</p>
    ${rpes.length ? `<p><b>RPE medio:</b> ${(rpes.reduce((a, x) => a + x.esfuerzo_percibido, 0) / rpes.length).toFixed(1)}</p>` : ""}
    ${esEntrenador() ? `<p><button class="btn" onclick="modalDlg.close();abrirEntreno(${id})">Editar en Planificar</button></p>` : ""}`);
}

/* =====================================================================
   PLAN DE PARTIDO — informe del rival, vídeo, convocatoria y plan
   ===================================================================== */
let ppSel = null;
function vPlanPartido(){
  const ps = [...D.partido].sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!ps.length) { $("#app").innerHTML = `<div class="card"><p class="muted">No hay partidos.</p></div>`; return; }
  if (!ps.some(p => p.id === ppSel)) ppSel = (ps.find(p => p.fecha >= hoyL()) || ps[ps.length - 1]).id;
  const p = ps.find(x => x.id === ppSel), riv = equipoDe(p.equipo_id), pl = D.plan_partido.find(x => x.partido_id === p.id) || {};
  const ed = esEntrenador(), est = estadoJugadores(), conv = new Set(D.juega.filter(g => g.partido_id === p.id).map(g => g.jugador_id));
  const cl = clasificacion(JORNADAS), pos = cl.findIndex(r => r.e.id === riv?.id) + 1, rr = cl.find(r => r.e.id === riv?.id);
  const ult = partidosLiga().filter(x => (x.local === riv?.id || x.visitante === riv?.id) && x.gl != null).sort((a, b) => b.jornada - a.jornada).slice(0, 5);
  const dias = Math.round((new Date(p.fecha + "T12:00") - new Date(hoyL() + "T12:00")) / 864e5);
  const yt = youtubeId(pl.video_url);
  const ta = (k, t, ph) => `<label class="full">${t}<textarea id="pp_${k}" rows="3" placeholder="${ph || ""}">${esc(pl[k] || "")}</textarea></label>`;
  $("#app").className = "fondo-pizarra";
  $("#app").innerHTML = `
  ${cabApartado("Plan de partido", ed ? "Prepara el partido: rival, vídeo, convocatoria y plan." : "El plan que ha preparado el entrenador.")}
  <div class="chips pselect">${ps.map(x => `<button class="chip ${x.id === p.id ? "on" : ""} ${x.goles_a_favor != null ? "jug" : ""}" onclick="ppSel=${x.id};render()">J${x.jornada ?? "?"} · ${esc(siglas(x.rival))}</button>`).join("")}</div>
  <section class="card pz vsbox">
    <div class="vsl">${escudo(equipoDe(NUESTRO_ID()) || { es_nuestro: true, nombre: "5 Coruña FS" }, 72)}<b>5 Coruña FS</b></div>
    <div class="vsc">${p.goles_a_favor != null ? `<span class="marcador">${p.goles_a_favor} - ${p.goles_en_contra}</span>` : `<span class="vsv">VS</span>`}
      <small>Jornada ${p.jornada ?? "?"} · ${fLarga(p.fecha)}${p.hora ? " · " + hCorta(p.hora) : ""}</small><small>${esc(p.condicion || "")} · ${esc(p.lugar || "")}</small>
      ${p.goles_a_favor == null && dias >= 0 ? `<span class="cuenta">${dias === 0 ? "¡Hoy!" : dias === 1 ? "Mañana" : `Faltan ${dias} días`}</span>` : ""}</div>
    <div class="vsl">${escudo(riv, 72)}<b>${esc(p.rival)}</b>${rr ? `<small>${pos}º · ${rr.pts} pts · ${rr.pg}G ${rr.pe}E ${rr.pp}P · ${rr.gf}:${rr.gc}</small>` : ""}</div>
  </section>
  <fieldset class="nofs" ${ed ? "" : "disabled"}>
  <div class="pp-grid">
    <section class="card pz"><h2>Informe del rival</h2>
      ${ult.length ? `<p class="lbl">Últimos resultados</p><div class="forma">${ult.map(x => { const loc = x.local === riv.id, a = loc ? x.gl : x.gv, b = loc ? x.gv : x.gl, op = equipoDe(loc ? x.visitante : x.local);
        return `<span class="fr ${a > b ? "v" : a < b ? "d" : "e"}" title="J${x.jornada} vs ${esc(op?.nombre || "")}">${a}-${b}<small>J${x.jornada}</small></span>`; }).join("")}</div>` : ""}
      ${ta("puntos_fuertes", "Puntos fuertes", "Qué hacen bien")}${ta("puntos_debiles", "Puntos débiles", "Dónde les podemos hacer daño")}${ta("jugadores_clave", "Jugadores clave", "Dorsal, posición, cómo pararlos")}${ta("informe_rival", "Sistema y otras notas", "Sistema en ataque y defensa, portero, banquillo…")}
    </section>
    <section class="card pz"><h2>Análisis de vídeo</h2>
      <label class="full">Enlace del vídeo<input id="pp_video_url" value="${esc(pl.video_url || "")}" placeholder="https://youtube.com/…"></label>
      ${yt ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${yt}" title="Vídeo del rival" allowfullscreen loading="lazy"></iframe></div>` : enlaceSeguro(pl.video_url) ? `<p><a href="${esc(pl.video_url)}" target="_blank" rel="noopener">Abrir el vídeo</a></p>` : ""}
      ${ta("analisis_video", "Notas del vídeo", "Minuto y lo que se ve: 03:20 presión alta tras saque de banda…")}
    </section>
  </div>
  <section class="card pz">
    <div class="hrow"><h2>Convocatoria <span class="muted">${conv.size} convocados</span></h2>${ed ? `<button type="button" class="btn small" onclick="guardarConvocatoria(${p.id})">Guardar convocatoria</button>` : ""}</div>
    <p class="muted">Mismo estado que en Planificar. ${ed ? "Pulsa una ficha para convocar o desconvocar." : ""}</p>
    <div class="fichas" id="convFichas">${est.map(e => fichaEstado(e, { sel: conv.has(e.j.id), onclick: ed ? `this.classList.toggle('sel');this.dataset.c=this.classList.contains('sel')?1:0;this.querySelector('.fpie').textContent=this.classList.contains('sel')?'Convocado':'No convocado'` : "",
      pie: `<div class="fpie">${conv.has(e.j.id) ? "Convocado" : "No convocado"}</div>` }).replace('class="ficha', `data-j="${e.j.id}" class="ficha`)).join("")}</div>
  </section>
  <section class="card pz"><h2>Plan del partido</h2>
    <div class="pp-grid">${ta("citacion", "Citación", "Hora y lugar de quedada")}${ta("plan_ataque", "En ataque", "Salida de balón, ataque posicional, 5x4…")}${ta("plan_defensa", "En defensa", "Tipo de presión, defensa en inferioridad…")}${ta("abp", "Balón parado", "Córners, faltas, saques de banda")}</div>
    ${ta("notas", "Mensaje para el equipo", "")}
    ${ed ? `<div class="row" style="justify-content:flex-end"><button type="button" class="btn grande" onclick="guardarPlanPartido(${p.id})">Guardar plan de partido</button></div>` : ""}
  </section>
  </fieldset>`;
}
async function guardarPlanPartido(pid){
  const f = { partido_id: pid, actualizado: new Date().toISOString() };
  ["citacion", "informe_rival", "puntos_fuertes", "puntos_debiles", "jugadores_clave", "video_url", "analisis_video", "plan_ataque", "plan_defensa", "abp", "notas"].forEach(k => { const el = $("#pp_" + k); if (el) f[k] = el.value.trim() || null; });
  if (f.video_url && !enlaceSeguro(f.video_url)) return toast("El enlace del vídeo tiene que empezar por https://");
  const r = await sb.from("plan_partido").upsert(f);
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  toast("Plan de partido guardado"); await cargar(); render();
}
async function guardarConvocatoria(pid){
  const marcados = new Set([...document.querySelectorAll("#convFichas .ficha.sel")].map(x => +x.dataset.j));
  const antes = D.juega.filter(g => g.partido_id === pid);
  const fuera = antes.filter(g => !marcados.has(g.jugador_id)), nuevos = [...marcados].filter(j => !antes.some(g => g.jugador_id === j));
  const conDatos = fuera.filter(g => g.goles || g.tarjetas_amarillas || g.tarjetas_rojas || g.minutos);
  if (conDatos.length && !confirm(`${conDatos.length} de los que quitas ya tienen goles, tarjetas o minutos en este partido. ¿Quitarlos igualmente?`)) return;
  if (fuera.length) { const r = await sb.from("juega").delete().eq("partido_id", pid).in("jugador_id", fuera.map(g => g.jugador_id)); if (r.error) return toast("Error: " + r.error.message); }
  if (nuevos.length) { const r = await sb.from("juega").insert(nuevos.map(j => ({ partido_id: pid, jugador_id: j, goles: 0, tarjetas_amarillas: 0, tarjetas_rojas: 0 }))); if (r.error) return toast("Error: " + r.error.message); }
  toast(`Convocatoria guardada: ${marcados.size} jugadores`); await cargar(); render();
}
