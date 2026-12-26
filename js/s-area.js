/* =====================================================================
   ÁREA ENTRENADOR — modelo de juego, análisis de vídeo, tareas, partidos.
   Solo lo ve el entrenador (también en la base de datos).
   ===================================================================== */
let arTab = "cuerpo", arEdit = null, ctEdit = null;
const AR_TIPOS = [["modelo", "Modelo de juego", "Principios, sistema, fases del juego y comportamientos que quieres ver."], ["video", "Análisis de vídeo", "Enlaces a vídeos con tus notas: propios, rivales o de referencia."],
  ["tarea", "Tareas", "Tu banco de tareas con dibujo, fase y categoría, y tus ideas de ejercicios."], ["partido", "Partidos", "Notas de cada partido: qué funcionó, qué no, qué trabajar."], ["otro", "Otros", "Cualquier otra cosa que quieras guardar."]];
function vArea(){
  if (!esEntrenador()) { $("#app").innerHTML = `<div class="card"><p class="muted">Este apartado es solo del entrenador.</p></div>`; return; }
  $("#app").className = "fondo-pizarra";
  if (arTab === "cuerpo") { $("#app").innerHTML = `${cabApartado("Área del entrenador", "Tu espacio privado: nadie más lo ve.")}${subtabs(AR_PESTANAS(), arTab, "arIr")}${arCuerpo()}`; return; }
  const [, titulo, desc] = AR_TIPOS.find(x => x[0] === arTab);
  const notas = D.nota_entrenador.filter(n => n.tipo === arTab).sort((a, b) => b.fecha.localeCompare(a.fecha));
  $("#app").className = "fondo-pizarra";
  $("#app").innerHTML = `${cabApartado("Área del entrenador", "Tu espacio privado: nadie más lo ve.")}
    ${subtabs(AR_PESTANAS(), arTab, "arIr")}
    ${arTab === "tarea" ? arTareas() : ""}
    <section class="card pz"><div class="hrow"><h2>${titulo}</h2><button class="btn small" onclick="arEdit={};render()">Añadir</button></div><p class="muted">${desc}</p>
      ${arEdit ? arForm() : ""}
      <div class="notas">${notas.map(n => { const yt = youtubeId(n.enlace); return `<article class="nota"><h3>${esc(n.titulo)}</h3><small>${fCorta(n.fecha.slice(0, 10))}</small>
        ${yt ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${yt}" title="${esc(n.titulo)}" allowfullscreen loading="lazy"></iframe></div>` : enlaceSeguro(n.enlace) ? `<p><a href="${esc(n.enlace)}" target="_blank" rel="noopener">Abrir enlace</a></p>` : ""}
        ${n.contenido ? `<p class="ntxt">${esc(n.contenido)}</p>` : ""}
        <div class="row"><button class="btn small ghost" onclick="arEdit=D.nota_entrenador.find(x=>x.id===${n.id});render()">Editar</button><button class="btn small ghost" onclick="borrarNota(${n.id})">Borrar</button></div></article>`; }).join("") || (arEdit ? "" : `<p class="muted">Todavía no has guardado nada aquí.</p>`)}</div></section>`;
}
function arIr(k){ arTab = k; arEdit = null; ctEdit = null; render(); }
const AR_PESTANAS = () => [["cuerpo", "Cuerpo técnico"], ...AR_TIPOS.map(([k, t]) => [k, t])];

/* ---------- Cuerpo técnico ---------- */
const CT_CARGOS = ["Primer entrenador", "Segundo entrenador", "Preparador físico", "Entrenador de porteros", "Delegado", "Fisioterapeuta", "Analista", "Otro"];
const CT_CAMPOS = [["titulacion", "Titulaciones y cursos"], ["formacion", "Estudios"], ["experiencia", "Experiencia"], ["notas", "Notas"]];
function arCuerpo(){
  const lista = (D.cuerpo_tecnico || []).slice().sort((a, b) => (CT_CARGOS.indexOf(a.cargo) + 99 * (CT_CARGOS.indexOf(a.cargo) < 0)) - (CT_CARGOS.indexOf(b.cargo) + 99 * (CT_CARGOS.indexOf(b.cargo) < 0)) || a.id - b.id);
  return `<section class="card pz"><div class="hrow"><h2>Cuerpo técnico</h2><button class="btn small" onclick="ctEdit={};render()">Añadir miembro</button></div>
    <p class="muted">Las personas que llevan el Infantil A: cargo, titulaciones, experiencia y contacto.</p>
    ${ctEdit ? ctForm() : ""}
    <div class="ctgrid">${lista.map(c => { const f = c.foto && D.fotos[c.foto];
      return `<article class="ctcard">
        <div class="ctcab">${f ? `<img src="${f}" alt="">` : `<div class="ctini">${esc((c.nombre[0] || "") + ((c.apellidos || "")[0] || ""))}</div>`}
          <div><small>${esc(c.cargo)}</small><h3>${esc(c.nombre)} ${esc(c.apellidos || "")}</h3>
          ${c.telefono || c.email ? `<p class="muted">${[c.telefono, c.email].filter(Boolean).map(esc).join(" · ")}</p>` : ""}</div></div>
        ${CT_CAMPOS.filter(([k]) => c[k]).map(([k, t]) => `<p class="ctdato"><b>${t}</b>${esc(c[k])}</p>`).join("")}
        ${ctAcceso(c)}
        <div class="row"><button class="btn small ghost" onclick="ctEdit=D.cuerpo_tecnico.find(x=>x.id===${c.id});render()">Editar</button>
          <label class="btn small ghost">Cambiar foto<input type="file" accept="image/*" hidden onchange="subirFotoCT(${c.id}, this.files[0])"></label>
          <button class="btn small ghost" onclick="borrarCT(${c.id})">Borrar</button></div></article>`; }).join("") ||
      (ctEdit ? "" : `<p class="muted">Todavía no hay nadie. Pulsa "Añadir miembro" y empieza por ti.</p>`)}</div></section>`;
}
function ctForm(){
  const c = ctEdit, cargo = c.cargo || "Primer entrenador";
  return `<div class="nform"><div class="grid3" style="margin-bottom:10px">
    <label>Nombre<input id="ctNom" maxlength="60" value="${esc(c.nombre || "")}"></label>
    <label>Apellidos<input id="ctApe" maxlength="80" value="${esc(c.apellidos || "")}"></label>
    <label>Cargo<select id="ctCar">${[...new Set([...CT_CARGOS, cargo])].map(x => `<option ${x === cargo ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>
    <label>Fecha de nacimiento<input id="ctNac" type="date" value="${c.fecha_nacimiento || ""}"></label>
    <label>Teléfono<input id="ctTel" type="tel" maxlength="20" value="${esc(c.telefono || "")}"></label>
    <label>Correo<input id="ctMail" type="email" maxlength="120" value="${esc(c.email || "")}"></label></div>
    ${CT_CAMPOS.map(([k, t]) => `<label class="full">${t}<textarea id="ct_${k}" rows="3" maxlength="2000">${esc(c[k] || "")}</textarea></label>`).join("")}
    <div class="row"><button class="btn" onclick="guardarCT()">Guardar</button><button class="btn ghost" onclick="ctEdit=null;render()">Cancelar</button></div></div>`;
}
async function guardarCT(){
  const v = id => $(id).value.trim() || null;
  const fila = { nombre: v("#ctNom"), apellidos: v("#ctApe"), cargo: $("#ctCar").value, fecha_nacimiento: v("#ctNac"), telefono: v("#ctTel"), email: v("#ctMail") };
  CT_CAMPOS.forEach(([k]) => fila[k] = v("#ct_" + k));
  if (!fila.nombre) return toast("Pon el nombre");
  const r = ctEdit.id ? await sb.from("cuerpo_tecnico").update(fila).eq("id", ctEdit.id) : await sb.from("cuerpo_tecnico").insert(fila);
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  ctEdit = null; toast("Guardado"); await cargar(); render();
}
// Acceso a la app del miembro del cuerpo técnico: entra como entrenador (mismos permisos)
function ctAcceso(c){
  const p = (D.perfiles || []).find(x => x.cuerpo_tecnico_id === c.id), yo = D.yo?.cuerpo_tecnico_id === c.id;
  const sug = (c.nombre || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "") + "." + ((c.apellidos || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, "").split(" ")[0] || "5c");
  if (p && p.usuario === "entrenador") return `<div class="ctacc"><div><b>Acceso a la app</b> <span class="pill g">Tiene acceso</span></div><small class="muted">Entra con su correo (cuenta principal del entrenador).</small></div>`;
  return `<div class="ctacc"><div><b>Acceso a la app</b> ${p ? `<span class="pill g">Tiene acceso</span>` : `<span class="pill x">Sin acceso</span>`}${yo ? ` <span class="pill y">Eres tú</span>` : ""}</div>
    <div class="ctaccf"><input id="ctU${c.id}" maxlength="30" autocomplete="off" placeholder="Usuario" value="${esc(p?.usuario || sug)}" aria-label="Usuario">
      <input id="ctP${c.id}" maxlength="64" autocomplete="new-password" placeholder="${p ? "Nueva contraseña (vacío = la misma)" : "Contraseña (vacío = una al azar)"}" aria-label="Contraseña"></div>
    <div class="row"><button class="btn small" onclick="darAccesoCT(${c.id})">${p ? "Guardar acceso" : "Crear acceso"}</button>${p && !yo ? `<button class="btn small ghost" onclick="quitarAccesoCT(${c.id})">Quitar acceso</button>` : ""}</div>
    <small class="muted">Entra con este usuario y tiene los mismos permisos que el entrenador.</small></div>`;
}
async function darAccesoCT(id){
  const usuario = $("#ctU" + id).value.trim().toLowerCase(), escrita = $("#ctP" + id).value.trim();
  const p = (D.perfiles || []).find(x => x.cuerpo_tecnico_id === id);
  if (escrita && escrita.length < 8) return toast("La contraseña tiene que tener al menos 8 caracteres");
  const password = escrita || (p ? null : clavePro());
  const { data, error } = await sb.functions.invoke("gestionar-acceso", { body: { cuerpo_tecnico_id: id, usuario, password } });
  const msg = data?.error || (error && (await error.context?.json?.().catch(() => null))?.error) || error?.message;
  if (msg || !data?.ok) return toast("No se pudo: " + (msg || "error"));
  const c = D.cuerpo_tecnico.find(x => x.id === id);
  $("#credDlg .cnom").textContent = `${c.nombre} ${c.apellidos || ""}`; $("#credDlg .cusr").textContent = data.usuario; $("#credDlg .cpas").textContent = password || "(la de antes, sin cambios)";
  credDlg.showModal(); await cargar(); render();
}
async function quitarAccesoCT(id){
  if (!confirm("¿Quitar el acceso a esta persona? No podrá entrar hasta que le crees uno nuevo.")) return;
  const { data, error } = await sb.functions.invoke("gestionar-acceso", { body: { accion: "quitar", cuerpo_tecnico_id: id } });
  if (error || !data?.ok) return toast("No se pudo quitar el acceso");
  toast("Acceso quitado"); await cargar(); render();
}
async function borrarCT(id){
  if (!confirm("¿Borrar a esta persona del cuerpo técnico? Si tiene acceso a la app, también se le quita.")) return;
  const c = D.cuerpo_tecnico.find(x => x.id === id);
  if ((D.perfiles || []).some(x => x.cuerpo_tecnico_id === id)) { const q = await sb.functions.invoke("gestionar-acceso", { body: { accion: "quitar", cuerpo_tecnico_id: id } }); if (q.error || !q.data?.ok) return toast("No se pudo quitar su acceso"); }
  const r = await sb.from("cuerpo_tecnico").delete().eq("id", id);
  if (r.error) return toast("No se pudo borrar: " + r.error.message);
  if (c?.foto) await sb.storage.from("fotos").remove([c.foto]);
  toast("Borrado"); await cargar(); render();
}
async function subirFotoCT(id, file){
  if (!file) return;
  try { const blob = await reducir(file, 600), path = `cuerpo/${id}-${Date.now()}.jpg`;
    const r = await sb.storage.from("fotos").upload(path, blob, { contentType: "image/jpeg" }); if (r.error) throw r.error;
    const ant = D.cuerpo_tecnico.find(x => x.id === id)?.foto;
    const u = await sb.from("cuerpo_tecnico").update({ foto: path }).eq("id", id); if (u.error) throw u.error;
    if (ant) await sb.storage.from("fotos").remove([ant]);
    toast("Foto guardada"); await cargar(); render();
  } catch (e) { toast("No se pudo subir: " + e.message); }
}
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
