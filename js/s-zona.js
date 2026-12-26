/* =====================================================================
   ZONA JUGADOR — cada jugador mete aquí SUS datos (wellness, RPE, perfil).
   El entrenador ve la zona de cualquiera, pero no puede rellenar por ellos;
   sí puede cambiarles la foto.
   ===================================================================== */
const ZJ = { jid: null, tab: "inicio", form: null, ses: null, fecha: null };
const ZTABS = [["inicio", "Inicio", "M4 11l8-7 8 7v9h-5v-6H9v6H4z"], ["wellness", "Wellness", "M12 21s-8-5-8-11a4 4 0 0 1 8-2 4 4 0 0 1 8 2c0 6-8 11-8 11z"],
  ["sesiones", "Pre y RPE", "M13 2L4 14h7l-1 8 9-12h-7z"], ["estadisticas", "Estadísticas", "M4 20V10M10 20V4M16 20v-7M22 20H2"],
  ["progreso", "Progreso", "M3 17l6-6 4 4 8-8"], ["perfil", "Perfil", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6"]];
const WCAMPOS = [["calidad_sueno", "Sueño", "Muy malo", "Muy bueno"], ["fatiga", "Fatiga", "Muy cansado", "Fresco"], ["dolor_muscular", "Dolor muscular", "Mucho", "Nada"], ["estres", "Estrés", "Mucho", "Nada"], ["estado_animo", "Ánimo", "Muy bajo", "Muy bueno"]];
const PCAMPOS = [["cansancio", "Cansancio", 1, 10, "Nada", "Agotado"], ["dolor_muscular", "Dolor muscular", 1, 5, "Mucho", "Nada"], ["fatiga", "Fatiga", 1, 5, "Muy cansado", "Fresco"]];
const yoMismo = jid => esJugador() && D.yo?.jugador_id === jid;   // solo el propio jugador rellena

// Sesiones del jugador (partidos convocado / entrenos en los que está), con sus datos
function sesionesJ(jid){
  const p = D.juega.filter(g => g.jugador_id === jid).map(g => { const x = D.partido.find(q => q.id === g.partido_id); return x && { tipo: "p", id: x.id, fecha: x.fecha, hora: x.hora, txt: `Partido vs ${x.rival}`, rpe: g.esfuerzo_percibido, min: g.minutos, pre: g.cansancio != null }; });
  const e = D.entrena.filter(g => g.jugador_id === jid).map(g => { const x = D.entrenamiento.find(q => q.id === g.entrenamiento_id); return x && { tipo: "e", id: x.id, fecha: x.fecha, hora: x.hora, txt: "Entreno" + (x.objetivo ? " · " + x.objetivo : ""), rpe: g.esfuerzo_percibido, min: g.minutos, pre: g.cansancio != null }; });
  const o = (D.otra_convocatoria || []).filter(x => x.jugador_id === jid).map(x => { const w = (D.wellness_otro || []).find(y => y.otra_convocatoria_id === x.id) || {}, ev = otEvento(x.evento_id);
    return ev && { tipo: "o", id: x.id, fecha: ev.fecha, hora: ev.hora, txt: otTitulo(ev), rpe: w.esfuerzo_percibido ?? null, min: x.minutos, pre: w.cansancio != null, w }; });
  return [...p, ...e, ...o].filter(Boolean).sort((a, b) => (b.fecha + (b.hora || "")).localeCompare(a.fecha + (a.hora || "")));
}
// Lo que le falta por rellenar: wellness de hoy, pre de la sesión de hoy y RPE de las sesiones de los últimos 14 días
function pendientesJ(jid){
  const hoy = hoyL(), out = [];
  if (!D.wellness_diario.some(w => w.jugador_id === jid && w.fecha === hoy)) out.push({ t: "Wellness de hoy", d: "Cuéntanos cómo te has levantado", f: "wd", k: hoy });
  sesionesJ(jid).forEach(s => {
    if (s.fecha === hoy && !s.pre) out.push({ t: "Wellness pre · " + s.txt, d: "Antes de empezar " + (hCorta(s.hora) ? "a las " + hCorta(s.hora) : "hoy"), f: "pre", k: s.tipo + s.id });
    if (s.fecha <= hoy && s.fecha > masDias(hoy, -14) && s.rpe == null) out.push({ t: "RPE · " + s.txt, d: fCorta(s.fecha) + ": ¿cuánto te costó?", f: "rpe", k: s.tipo + s.id });
  });
  return out;
}
function ventanaCarga(jid, n){
  const cs = cargas(jid), fin = hoyL();
  const dias = Array.from({ length: n }, (_, i) => masDias(fin, i - n + 1));
  return dias.map(f => ({ f, ua: cs.filter(c => c.fecha === f).reduce((a, c) => a + c.ua, 0) }));
}
function barrasDia(porDia){
  const max = Math.max(...porDia.map(d => d.ua), 1), n = porDia.length;
  return `<div class="zbars" style="grid-template-columns:repeat(${n},1fr)">${porDia.map((d, i) => `<div class="zb">${n <= 7 ? `<span class="zv">${d.ua}</span>` : ""}<i style="height:${Math.max(d.ua / max * 100, 2)}%" class="${d.ua ? "" : "cero"}"></i><span class="zf">${n <= 7 || i % 7 === 6 ? fCorta(d.f) : ""}</span></div>`).join("")}</div>`;
}
const proximo = () => [...D.partido].filter(p => p.fecha >= hoyL() && p.goles_a_favor == null).sort((a, b) => a.fecha.localeCompare(b.fecha))[0];

function vZona(){
  if (!D.jugador.length) { $("#app").innerHTML = `<div class="card"><p class="muted">Añade jugadores primero.</p></div>`; return; }
  if (esJugador()) ZJ.jid = D.yo.jugador_id;
  if (!D.jugador.some(j => j.id === ZJ.jid)) ZJ.jid = D.jugador[0].id;
  const j = D.jugador.find(x => x.id === ZJ.jid), propio = yoMismo(j.id);
  const cuerpo = ZJ.form ? zForm(j) : ({ inicio: zInicio, wellness: zWellness, sesiones: zSesiones, estadisticas: zEstadisticas, progreso: zProgreso, perfil: zPerfil })[ZJ.tab](j);
  const pend = pendientesJ(j.id);
  $("#app").innerHTML = `<div class="zona ${esEntrenador() ? "conlado" : ""}">
    <div class="zpag">
      ${esEntrenador() ? `<div class="banner info">Estás viendo la zona de <b>${esc(nombre(j))}</b>. Los datos los rellena el jugador; tú solo los ves (y puedes cambiar su foto en Perfil).</div>` : ""}
      ${propio && pend.length && !ZJ.form ? `<div class="pendientes"><b>Tienes ${pend.length} ${pend.length === 1 ? "cosa pendiente" : "cosas pendientes"}</b>${pend.slice(0, 4).map(x => `<button onclick="abrirPend('${x.f}','${x.k}')"><span>${esc(x.t)}</span><small>${esc(x.d)}</small></button>`).join("")}</div>` : ""}
      <div class="zsub">${ZTABS.map(([k, t, d]) => `<button class="${!ZJ.form && ZJ.tab === k ? "on" : ""}" onclick="ZJ.tab='${k}';ZJ.form=null;render()">${icono(d)}<span>${t}</span></button>`).join("")}</div>
      <div class="zcuerpo">${cuerpo}</div></div>
    ${esEntrenador() ? `<aside class="zver"><label>Ver la zona de<select onchange="ZJ.jid=+this.value;ZJ.form=null;render()">
      ${D.jugador.map(x => `<option value="${x.id}" ${x.id === ZJ.jid ? "selected" : ""}>${x.dorsal ?? ""} · ${esc(nombre(x))}</option>`).join("")}</select></label>
      <div class="card zres"><h2>¿Quién ha rellenado?</h2><div class="scroll"><table>
        <tr><th>Jugador</th><th class="n">Wellness hoy</th><th class="n">Pendientes</th></tr>
        ${D.jugador.map(x => { const n = pendientesJ(x.id).length; return `<tr class="${x.id === ZJ.jid ? "sel" : ""}" onclick="ZJ.jid=${x.id};ZJ.form=null;render()"><td><span class="dor">${x.dorsal ?? ""}</span>${esc(nombre(x))}</td>
          <td class="n">${D.wellness_diario.some(w => w.jugador_id === x.id && w.fecha === hoyL()) ? `<span class="pill g">Hecho</span>` : `<span class="pill x">–</span>`}</td>
          <td class="n">${n ? `<span class="pill y">${n}</span>` : `<span class="pill g">0</span>`}</td></tr>`; }).join("")}
      </table></div></div></aside>` : ""}
  </div>`;
}
function abrirPend(f, k){ ZJ.form = f; if (f === "wd") ZJ.fecha = k; else ZJ.ses = k; render(); }
// Una sola forma de abrir el wellness diario, se entre por donde se entre (aviso, Inicio o pestaña Wellness)
function abrirWellness(f){ ZJ.jid = D.yo?.jugador_id ?? ZJ.jid; ZJ.form = "wd"; ZJ.fecha = f || hoyL(); render(); scrollTo(0, 0); }

function zInicio(j){
  const hoy = hoyL(), c7 = ventanaCarga(j.id, 7), p = proximo(), ult = sesionesJ(j.id).find(s => s.rpe != null);
  const wHoy = D.wellness_diario.some(w => w.jugador_id === j.id && w.fecha === hoy), propio = yoMismo(j.id);
  return `${D.fotoEquipo ? `<img class="mequipo" src="${D.fotoEquipo}" alt="Foto del equipo Infantil A">` : ""}
    <div class="mhola"><div><small>INFANTIL A · TEMPORADA 26/27</small><h2>${propio ? "¡Hola, " + esc(j.nombre) + "!" : esc(nombre(j))}</h2><p>${fLarga(hoy)}</p></div>${avatar(j)}</div>
    <div class="mcarga"><div><small>CARGA DE LOS ÚLTIMOS 7 DÍAS</small><h3>Semana de trabajo</h3><p>Carga interna (RPE × minutos)</p></div><div class="mua"><b>${c7.reduce((a, d) => a + d.ua, 0)}</b><span>UA</span></div></div>
    <div class="mtiles">
      <button onclick="${propio ? "abrirWellness()" : "ZJ.tab='wellness';render()"}"><span class="mic">${icono(ZTABS[1][2])}</span><b>Wellness</b><small>${wHoy ? "Hecho hoy" : "Pendiente hoy"}</small></button>
      <button onclick="ZJ.tab='sesiones';render()"><span class="mic">${icono(ZTABS[2][2])}</span><b>Pre y RPE</b><small>${sesionesJ(j.id).filter(s => s.fecha <= hoy && s.rpe == null).length} sin RPE</small></button>
      <button onclick="ZJ.tab='estadisticas';render()"><span class="mic">${icono(ZTABS[3][2])}</span><b>Estadísticas</b><small>Partido a partido</small></button>
      <button onclick="irA('chat')"><span class="mic">${icono("M3 5h18v12H8l-5 4z")}</span><b>Chat</b><small>Con el entrenador</small></button>
    </div>
    <div class="mcard"><h3>Carga de los últimos 7 días</h3>${barrasDia(c7)}</div>
    ${p ? `<div class="mcard"><h3>Próximo partido</h3><div class="mvs">${escudo(equipoDe(NUESTRO_ID()) || { es_nuestro: true, nombre: "5C" }, 54)}<b>vs</b>${escudo(equipoDe(p.equipo_id), 54)}</div>
      <p class="mcentro"><b>5 Coruña FS · ${esc(p.rival)}</b><br>${fLarga(p.fecha)}${p.hora ? " · " + hCorta(p.hora) : ""} · ${esc(p.condicion || "")} · Jornada ${p.jornada ?? "?"}<br>
      ${D.juega.some(g => g.partido_id === p.id && g.jugador_id === j.id) ? `<span class="pill g">Convocado</span>` : D.juega.some(g => g.partido_id === p.id) ? `<span class="pill x">No convocado</span>` : `<span class="muted">Convocatoria sin publicar</span>`}</p></div>` : ""}
    <div class="mcard"><h3>Último registro</h3>${ult ? `<div class="mfila"><div><b>${esc(ult.txt)}</b><small>${fCorta(ult.fecha)}${ult.min != null ? " · " + ult.min + " min" : ""} · RPE ${ult.rpe}</small></div><b>${ult.min != null ? ult.rpe * ult.min + " UA" : ""}</b></div>` : `<p class="muted">Todavía no hay registros.</p>`}</div>`;
}

function zWellness(j){
  const propio = yoMismo(j.id), wd = D.wellness_diario.filter(w => w.jugador_id === j.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const dias = Array.from({ length: 7 }, (_, i) => masDias(hoyL(), -i));
  return `<h2 class="mtit">Wellness diario</h2><p class="msub">Cada mañana, del 1 al 5 (5 = mejor). ${propio ? "Puedes rellenar o corregir los últimos 7 días." : ""}</p>
    ${propio ? `<button class="mbtn" onclick="abrirWellness()">${D.wellness_diario.some(w => w.jugador_id === j.id && w.fecha === hoyL()) ? "Corregir el wellness de hoy" : "Rellenar el wellness de hoy"}</button>` : ""}
    <div class="mcard"><h3>Esta semana</h3><div class="wsem">${dias.map(f => { const w = wd.find(x => x.fecha === f), b = bienDia(w);
      return `<button class="wdia ${w ? semaf(b) : "vacio"}" ${propio ? `onclick="abrirWellness('${f}')"` : "disabled"}><small>${new Date(f + "T12:00").toLocaleDateString("es-ES", { weekday: "short" })}</small><b>${new Date(f + "T12:00").getDate()}</b><span>${w ? b + "%" : propio ? "Rellenar" : "–"}</span></button>`; }).join("")}</div></div>
    <div class="mcard"><h3>Historial</h3><div class="scroll"><table class="mtab"><tr><th>Fecha</th><th>Sueño</th><th>Fatiga</th><th>Dolor</th><th>Estrés</th><th>Ánimo</th><th>Bienestar</th></tr>
      ${wd.slice(0, 30).map(w => `<tr><td>${fCorta(w.fecha)}</td><td>${w.calidad_sueno}</td><td>${w.fatiga}</td><td>${w.dolor_muscular}</td><td>${w.estres}</td><td>${w.estado_animo}</td><td>${pill(bienDia(w))}</td></tr>`).join("") || `<tr><td colspan="7" class="muted">Sin registros</td></tr>`}</table></div></div>`;
}

function zSesiones(j){
  const propio = yoMismo(j.id), ss = sesionesJ(j.id).filter(s => s.fecha <= masDias(hoyL(), 1)).slice(0, 25);
  return `<h2 class="mtit">Wellness pre y RPE</h2><p class="msub">Antes de cada entreno o partido, el wellness pre. Después, el RPE (1 muy suave · 10 máximo).</p>
    <div class="mcard">${ss.map(s => `<div class="mfila"><div><b>${esc(s.txt)}</b><small>${fCorta(s.fecha)}${s.hora ? " · " + hCorta(s.hora) : ""}${s.min != null ? " · " + s.min + " min" : ""}</small></div>
      <div class="row">${propio ? `<button class="chipb ${s.pre ? "ok" : ""}" onclick="ZJ.form='pre';ZJ.ses='${s.tipo + s.id}';render()">${s.pre ? "Pre ✓" : "Pre"}</button>
        <button class="chipb ${s.rpe != null ? "ok" : ""}" onclick="ZJ.form='rpe';ZJ.ses='${s.tipo + s.id}';render()">${s.rpe != null ? "RPE " + s.rpe : "RPE"}</button>`
      : `<span class="pill ${s.pre ? "g" : "x"}">Pre ${s.pre ? "✓" : "–"}</span><span class="pill ${s.rpe != null ? "g" : "x"}">RPE ${s.rpe ?? "–"}</span>`}</div></div>`).join("") || `<p class="muted">Todavía no estás en ninguna sesión.</p>`}</div>`;
}

function zEstadisticas(j){
  const jugados = [...D.partido].filter(p => p.goles_a_favor != null || D.juega.some(g => g.partido_id === p.id)).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const g = D.juega.filter(x => x.jugador_id === j.id), tot = k => g.reduce((a, x) => a + (x[k] || 0), 0);
  const pj = g.filter(x => (x.minutos ?? 0) > 0).length, entPas = D.entrenamiento.filter(e => e.fecha <= hoyL()), asis = D.entrena.filter(x => x.jugador_id === j.id && entPas.some(e => e.id === x.entrenamiento_id)).length;
  return `<h2 class="mtit">Estadísticas</h2><p class="msub">Temporada 2026/27, partido a partido.</p>
    <div class="mstats">${[["Convocatorias", g.length], ["Partidos jugados", pj], ["Minutos", tot("minutos")], ["Goles", tot("goles")], ["Amarillas", tot("tarjetas_amarillas")], ["Rojas", tot("tarjetas_rojas")], ["Min/partido", pj ? Math.round(tot("minutos") / pj) : 0], ["Asistencia entrenos", entPas.length ? Math.round(asis / entPas.length * 100) + "%" : "–"]].map(([t, v]) => `<div class="mcard"><small>${t}</small><b>${v}</b></div>`).join("")}</div>
    <div class="mcard"><h3>Partido a partido</h3><div class="scroll"><table class="mtab"><tr><th>J</th><th>Rival</th><th>Resultado</th><th>Convocado</th><th>Min</th><th>Goles</th><th>TA</th><th>TR</th><th>RPE</th></tr>
      ${jugados.map(p => { const x = g.find(y => y.partido_id === p.id); return `<tr><td>${p.jornada ?? ""}</td><td><span class="rivc">${escudo(equipoDe(p.equipo_id), 22)}${esc(p.rival)}</span></td>
        <td>${p.goles_a_favor != null ? `<span class="mres ${p.goles_a_favor > p.goles_en_contra ? "v" : p.goles_a_favor < p.goles_en_contra ? "d" : ""}">${p.goles_a_favor}-${p.goles_en_contra}</span>` : "–"}</td>
        <td>${x ? `<span class="pill g">Sí</span>` : `<span class="pill x">No</span>`}</td><td>${x?.minutos ?? "–"}</td><td>${x ? x.goles || 0 : "–"}</td><td>${x ? x.tarjetas_amarillas || 0 : "–"}</td><td>${x ? x.tarjetas_rojas || 0 : "–"}</td><td>${x?.esfuerzo_percibido ?? "–"}</td></tr>`; }).join("") || `<tr><td colspan="9" class="muted">Sin partidos</td></tr>`}</table></div></div>
    ${otrasCard(j)}`;
}

function zProgreso(j){
  const c28 = ventanaCarga(j.id, 28), wd = D.wellness_diario.filter(w => w.jugador_id === j.id).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(-14);
  const r = acwr(j.id);
  setTimeout(() => grafico("zgW", { type: "line", data: { labels: wd.map(w => fCorta(w.fecha)), datasets: [{ label: "Bienestar %", data: wd.map(bienDia), borderColor: COL.rojo, backgroundColor: "rgba(208,17,43,.12)", fill: true, tension: .3 }] },
    options: { plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100 } } } }));
  return `<h2 class="mtit">Progreso</h2><p class="msub">Tu carga y cómo te encuentras.</p>
    <div class="mstats">${[["Carga 28 días", c28.reduce((a, d) => a + d.ua, 0) + " UA"], ["Carga 7 días", c28.slice(-7).reduce((a, d) => a + d.ua, 0) + " UA"], ["Ratio agudo:crónico", r ? r.toFixed(2) : "–"], ["Último wellness", wd.length ? bienDia(wd[wd.length - 1]) + "%" : "–"]].map(([t, v]) => `<div class="mcard"><small>${t}</small><b>${v}</b></div>`).join("")}</div>
    <div class="mcard"><h3>Carga de los últimos 28 días</h3>${barrasDia(c28)}</div>
    <div class="mcard"><h3>Bienestar de los últimos registros</h3>${wd.length ? `<canvas id="zgW" height="120"></canvas>` : `<p class="muted">Sin registros.</p>`}</div>
    <p class="maviso">Indicadores descriptivos de seguimiento. No son diagnósticos ni predicciones de lesión. Ratio agudo:crónico entre 0,8 y 1,3 = carga estable.</p>`;
}

function zPerfil(j){
  const propio = yoMismo(j.id), dp = D.datos_personales.find(x => x.jugador_id === j.id) || {};
  const campo = (k, t, tipo = "text", ph = "") => propio ? `<label>${t}<input id="dp_${k}" type="${tipo}" value="${esc(dp[k] || "")}" placeholder="${ph}"></label>` : `<div class="dpv"><small>${t}</small><b>${esc(dp[k] || "–")}</b></div>`;
  return `<h2 class="mtit">Perfil</h2>
    <div class="mcard"><div class="mper">${avatar(j)}<div><b>${esc(nombre(j))}</b><small>Infantil A · Dorsal ${esc(j.dorsal ?? "—")} · ${esc(j.posicion || "Sin posición")}${j.edad ? " · " + j.edad + " años" : ""}</small>
      ${esEntrenador() ? `<label class="btn small ghost" style="cursor:pointer;margin-top:8px">Cambiar foto<input type="file" accept="image/*" hidden onchange="subirFoto(${j.id}, this.files[0])"></label>` : ""}</div></div></div>
    <div class="mcard"><h3>Datos personales</h3>${propio ? `<p class="muted">Solo los ve el entrenador.</p>` : ""}
      <div class="dpgrid">${campo("fecha_nacimiento", "Fecha de nacimiento", "date")}${campo("telefono", "Teléfono", "tel")}${campo("correo", "Correo", "email")}${campo("direccion", "Dirección")}
        ${campo("club_futbol", "Club de fútbol", "text", "Si juegas también a fútbol, o tu equipo")}${campo("tutor_nombre", "Padre, madre o tutor")}${campo("tutor_telefono", "Teléfono del tutor", "tel")}</div>
      ${propio ? `<button class="mbtn" onclick="guardarPersonales()">Guardar mis datos</button>` : dp.actualizado ? `<p class="muted">Actualizado el ${fCorta(dp.actualizado.slice(0, 10))}</p>` : `<p class="muted">Todavía no los ha rellenado.</p>`}</div>
    ${propio ? `<div class="mcard"><h3>Cambiar contraseña</h3><p class="muted">Tu usuario es <b>${esc(D.yo.usuario)}</b>.</p>
      <label class="mlab" for="zc1">Nueva contraseña</label><input id="zc1" type="password" autocomplete="new-password" minlength="8">
      <label class="mlab" for="zc2" style="margin-top:8px">Repítela</label><input id="zc2" type="password" autocomplete="new-password" minlength="8">
      <button class="mbtn" onclick="cambiarClave()">Guardar contraseña</button></div>` : ""}`;
}
async function guardarPersonales(){
  const f = { jugador_id: ZJ.jid, actualizado: new Date().toISOString() };
  ["fecha_nacimiento", "telefono", "correo", "direccion", "club_futbol", "tutor_nombre", "tutor_telefono"].forEach(k => f[k] = $("#dp_" + k).value.trim() || null);
  if (f.correo && !/^\S+@\S+\.\S+$/.test(f.correo)) return toast("Revisa el correo");
  const r = await sb.from("datos_personales").upsert(f);
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  toast("Datos guardados"); await cargar(); render();
}

// Formularios (solo el propio jugador)
const escala = (k, a, b, v) => `<div class="mesc5">${Array.from({ length: b - a + 1 }, (_, i) => a + i).map(n => `<button type="button" data-k="${k}" data-v="${n}" class="${v === n ? "on" : ""}" onclick="this.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===this))">${n}</button>`).join("")}</div>`;
const elegido = k => { const b = document.querySelector(`.mesc5 button.on[data-k="${k}"]`); return b ? +b.dataset.v : null; };
function zForm(j){
  if (!yoMismo(j.id)) { ZJ.form = null; return zInicio(j); }
  const volver = `<button class="mbtn sec" onclick="ZJ.form=null;render()">Cancelar</button>`;
  if (ZJ.form === "wd") {
    const f = ZJ.fecha || hoyL(), w = D.wellness_diario.find(x => x.jugador_id === j.id && x.fecha === f) || {};
    return `<h2 class="mtit">Wellness del ${fLarga(f)}</h2><p class="msub">Del 1 al 5, siempre 5 = mejor.</p>
      ${WCAMPOS.map(([k, t, lo, hi]) => `<div class="mcard"><h3>${t}</h3>${escala(k, 1, 5, w[k])}<div class="mext"><span>1 · ${lo}</span><span>5 · ${hi}</span></div></div>`).join("")}
      <button class="mbtn" onclick="guardarWellnessJ('${f}')">Guardar wellness</button> ${volver}`;
  }
  const ss = sesionesJ(j.id), s = ss.find(x => x.tipo + x.id === ZJ.ses);
  if (!s) { ZJ.form = null; return zSesiones(j); }
  if (ZJ.form === "pre") {
    const T = TABLA_DATO.wpre, w = s.tipo === "o" ? s.w : (D[s.tipo === "p" ? T.vp : T.ve].find(x => x.jugador_id === j.id && x[colSesion(s.tipo)] === s.id) || {});
    return `<h2 class="mtit">Wellness pre</h2><p class="msub">${esc(s.txt)} · ${fLarga(s.fecha)}</p>
      ${PCAMPOS.map(([k, t, a, b, lo, hi]) => `<div class="mcard"><h3>${t}</h3>${escala(k, a, b, w[k])}<div class="mext"><span>${a} · ${lo}</span><span>${b} · ${hi}</span></div></div>`).join("")}
      <button class="mbtn" onclick="guardarPreJ()">Guardar wellness pre</button> ${volver}`;
  }
  return `<h2 class="mtit">RPE de la sesión</h2><p class="msub">${esc(s.txt)} · ${fLarga(s.fecha)}. ¿Cuánto te costó? 1 muy suave · 10 máximo.</p>
    <div class="mcard"><h3>Esfuerzo percibido</h3>${escala("rpe", 1, 10, s.rpe)}</div>
    <div class="mcard"><h3>Minutos ${s.tipo === "e" ? "de entreno" : "jugados"}</h3><p style="margin:4px 0;font:800 26px var(--cond)">${s.min ?? "Pendiente"}</p><p class="muted" style="margin:0">Los pone el entrenador.${s.min != null && s.rpe != null ? ` Carga: ${s.rpe * s.min} UA` : ""}</p></div>
    <button class="mbtn" onclick="guardarRpeJ()">Guardar RPE</button> ${volver}`;
}
async function guardarWellnessJ(f){
  const fila = { jugador_id: ZJ.jid, fecha: f };
  for (const [k, t] of WCAMPOS) { fila[k] = elegido(k); if (fila[k] == null) return toast("Falta: " + t); }
  let r = await sb.from("wellness_diario").delete().eq("jugador_id", ZJ.jid).eq("fecha", f);
  if (!r.error) r = await sb.from("wellness_diario").insert(fila);
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  ZJ.form = null; ZJ.tab = "wellness"; toast("Wellness guardado"); await cargar(); render();
}
async function guardarDatoJ(clave, tipo, sid, jid, d){
  const T = TABLA_DATO[clave], col = colSesion(tipo), ya = D[tipo === "p" ? T.vp : T.ve].find(x => x.jugador_id === jid && x[col] === sid);
  if (ya) return sb.from(T.ent).update(d).eq("id", ya._id);
  const r = await sb.from(T.ent).insert({ jugador_id: jid, ...d }).select("id").single(); if (r.error) return r;
  return sb.from(T[tipo]).insert({ [T.fk]: r.data.id, [col]: sid });
}
async function guardarPreJ(){
  const d = {}; for (const [k, t] of PCAMPOS) { d[k] = elegido(k); if (d[k] == null) return toast("Falta: " + t); }
  const r = ZJ.ses[0] === "o" ? await guardarOtroJ(d) : await guardarDatoJ("wpre", ZJ.ses[0], +ZJ.ses.slice(1), ZJ.jid, d);
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  ZJ.form = null; toast("Wellness pre guardado"); await cargar(); render();
}
async function guardarRpeJ(){
  const rpe = elegido("rpe");
  if (rpe == null) return toast("Elige tu RPE");
  const tipo = ZJ.ses[0], sid = +ZJ.ses.slice(1);
  let r = tipo === "o" ? await guardarOtroJ({ esfuerzo_percibido: rpe }) : await guardarDatoJ("rpe", tipo, sid, ZJ.jid, { esfuerzo_percibido: rpe });
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  ZJ.form = null; toast("RPE guardado"); await cargar(); render();
}

// Wellness pre / RPE de un otro partido: una fila por convocatoria
async function guardarOtroJ(d){
  const oid = +ZJ.ses.slice(1), ya = (D.wellness_otro || []).find(x => x.otra_convocatoria_id === oid);
  return ya ? sb.from("wellness_otro").update(d).eq("id", ya.id) : sb.from("wellness_otro").insert({ otra_convocatoria_id: oid, jugador_id: ZJ.jid, ...d });
}
// Otros partidos y entrenos: con cadetes y selecciones (los mete el entrenador en Competición)
function otrasCard(j){
  const o = (D.otra_convocatoria || []).filter(x => x.jugador_id === j.id).map(x => ({ x, e: otEvento(x.evento_id) })).filter(y => y.e).sort((a, b) => b.e.fecha.localeCompare(a.e.fecha));
  if (!o.length) return "";
  return `<div class="mcard"><h3>Otros partidos y entrenos (cadetes y selecciones)</h3><div class="scroll"><table class="mtab"><tr><th>Fecha</th><th>Con quién</th><th>Qué</th><th>Resultado</th><th>Estado</th><th>Min</th><th>Goles</th><th>RPE</th></tr>
    ${o.map(({ x, e }) => `<tr><td>${fCorta(e.fecha)}</td><td>${OT_EQ[e.equipo]}</td><td>${e.tipo === "entrenamiento" ? "Entreno" : "vs " + esc(e.rival || "–")}</td>
      <td>${e.tipo === "partido" && e.goles_favor != null && e.goles_contra != null ? e.goles_favor + "-" + e.goles_contra : "–"}</td>
      <td>${x.estado === "convocado" ? `<span class="pill y">Va a ir</span>` : `<span class="pill g">Fue</span>`}</td><td>${x.minutos ?? "–"}</td><td>${x.goles ?? "–"}</td>
      <td>${(D.wellness_otro || []).find(y => y.otra_convocatoria_id === x.id)?.esfuerzo_percibido ?? "–"}</td></tr>`).join("")}</table></div></div>`;
}
