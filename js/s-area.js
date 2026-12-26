/* =====================================================================
   ÁREA ENTRENADOR — modelo de juego, análisis de vídeo, tareas, partidos.
   Solo lo ve el entrenador (también en la base de datos).
   ===================================================================== */
let arTab = "modelo", arEdit = null;
const AR_TIPOS = [["modelo", "Modelo de juego", "Principios, sistema, fases del juego y comportamientos que quieres ver."], ["video", "Análisis de vídeo", "Enlaces a vídeos con tus notas: propios, rivales o de referencia."],
  ["tarea", "Tareas", "Tu banco de tareas con dibujo, fase y categoría, y tus ideas de ejercicios."], ["partido", "Partidos", "Notas de cada partido: qué funcionó, qué no, qué trabajar."], ["otro", "Otros", "Cualquier otra cosa que quieras guardar."]];
function vArea(){
  if (!esEntrenador()) { $("#app").innerHTML = `<div class="card"><p class="muted">Este apartado es solo del entrenador.</p></div>`; return; }
  const [, titulo, desc] = AR_TIPOS.find(x => x[0] === arTab);
  const notas = D.nota_entrenador.filter(n => n.tipo === arTab).sort((a, b) => b.fecha.localeCompare(a.fecha));
  $("#app").className = "fondo-pizarra";
  $("#app").innerHTML = `${cabApartado("Área del entrenador", "Tu espacio privado: nadie más lo ve.")}
    ${subtabs(AR_TIPOS.map(([k, t]) => [k, t]), arTab, "arIr")}
    ${arTab === "tarea" ? arTareas() : ""}
    <section class="card pz"><div class="hrow"><h2>${titulo}</h2><button class="btn small" onclick="arEdit={};render()">Añadir</button></div><p class="muted">${desc}</p>
      ${arEdit ? arForm() : ""}
      <div class="notas">${notas.map(n => { const yt = youtubeId(n.enlace); return `<article class="nota"><h3>${esc(n.titulo)}</h3><small>${fCorta(n.fecha.slice(0, 10))}</small>
        ${yt ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${yt}" title="${esc(n.titulo)}" allowfullscreen loading="lazy"></iframe></div>` : enlaceSeguro(n.enlace) ? `<p><a href="${esc(n.enlace)}" target="_blank" rel="noopener">Abrir enlace</a></p>` : ""}
        ${n.contenido ? `<p class="ntxt">${esc(n.contenido)}</p>` : ""}
        <div class="row"><button class="btn small ghost" onclick="arEdit=D.nota_entrenador.find(x=>x.id===${n.id});render()">Editar</button><button class="btn small ghost" onclick="borrarNota(${n.id})">Borrar</button></div></article>`; }).join("") || (arEdit ? "" : `<p class="muted">Todavía no has guardado nada aquí.</p>`)}</div></section>`;
}
function arIr(k){ arTab = k; arEdit = null; render(); }
function arForm(){
  const n = arEdit;
  return `<div class="nform"><label class="full">Título<input id="arTit" value="${esc(n.titulo || "")}"></label>
    <label class="full">Enlace (vídeo o documento, opcional)<input id="arEnl" value="${esc(n.enlace || "")}" placeholder="https://…"></label>
    <label class="full">Contenido<textarea id="arTxt" rows="${arTab === "modelo" ? 10 : 6}">${esc(n.contenido || "")}</textarea></label>
    <div class="row"><button class="btn" onclick="guardarNota()">Guardar</button><button class="btn ghost" onclick="arEdit=null;render()">Cancelar</button></div></div>`;
}
async function guardarNota(){
  const f = { tipo: arTab, titulo: $("#arTit").value.trim(), enlace: $("#arEnl").value.trim() || null, contenido: $("#arTxt").value.trim() || null };
  if (!f.titulo) return toast("Pon un título");
  if (f.enlace && !enlaceSeguro(f.enlace)) return toast("El enlace tiene que empezar por https://");
  const r = arEdit.id ? await sb.from("nota_entrenador").update(f).eq("id", arEdit.id) : await sb.from("nota_entrenador").insert(f);
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  arEdit = null; toast("Guardado"); await cargar(); render();
}
async function borrarNota(id){
  if (!confirm("¿Borrar esta nota?")) return;
  const r = await sb.from("nota_entrenador").delete().eq("id", id);
  if (r.error) return toast(r.error.message); await cargar(); render();
}
function arTareas(){
  const porCat = CATEGORIAS.map(([k, t]) => [t, D.tarea.filter(x => x.categoria === k)]).filter(x => x[1].length);
  return `<section class="card pz"><div class="hrow"><h2>Banco de tareas <span class="muted">${D.tarea.length}</span></h2><button class="btn small ghost" onclick="irA('planificar')">Usarlas en Planificar</button></div>
    ${porCat.map(([t, l]) => `<h3 class="cat">${t}</h3><div class="banco">${l.map(x => `<div class="tlib">${miniTarea(x)}<div class="tinfo"><b>${esc(x.nombre)}</b><small>${faseDe(x) === "calentamiento" ? "Calentamiento" : faseDe(x) === "final" ? "Parte final" : "Parte principal"} · ${x.duracion || "?"} min · ${esc(x.intensidad || "")}</small>${x.descripcion ? `<small class="tdesc">${esc(x.descripcion)}</small>` : ""}</div>
      <div class="tadd"><button title="Borrar tarea" onclick="borrarTarea(${x.id})">✕</button></div></div>`).join("")}</div>`).join("")}
    <p class="muted">Para crear una tarea nueva, ve a Planificar → Tareas → «Crear una tarea nueva».</p></section>`;
}
async function borrarTarea(id){
  if (D.tiene.some(x => x.tarea_id === id)) return toast("Esa tarea está en algún entrenamiento guardado: quítala de ahí antes");
  if (!confirm("¿Borrar esta tarea del banco?")) return;
  const r = await sb.from("tarea").delete().eq("id", id); if (r.error) return toast(r.error.message); await cargar(); render();
}
