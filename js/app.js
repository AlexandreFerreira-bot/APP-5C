/* =====================================================================
   CONFIGURACIÓN — datos del proyecto Supabase
   (Project Settings > API). La clave "anon / publishable" es PÚBLICA
   por diseño: la seguridad la ponen las políticas RLS de la base.
   NUNCA poner aquí la clave "service_role" / "secret".
   ===================================================================== */
const SUPABASE_URL = "https://pzhaxkyuohepxipoibhg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_adl28vKc5gPy6XjhX3h6gA_wn5LtQYV";

/* ---------- Escalas (las mismas que la app original) ----------
   Wellness pre:  cansancio 1 nada – 10 agotado · dolor 1 mucho – 5 nada · fatiga 1 muy cansado – 5 fresco
   Wellness diario (1-5): 5 = mejor estado en todos (fatiga, sueño, dolor, estrés, ánimo)
   RPE 1-10 tras la sesión. Carga UA = RPE × minutos. */
const POSICIONES = ["Portero","Cierre","Ala-cierre","Ala","Ala-pívot","Pívot"];
const JORNADAS = 26;
// Bienestar 0-100 (100 = perfecto)
const bienPre = w => w ? Math.round(((10 - w.cansancio) / 9 + (w.dolor_muscular - 1) / 4 + (w.fatiga - 1) / 4) / 3 * 100) : null;
const bienDia = w => w ? Math.round(((w.fatiga + w.calidad_sueno + w.dolor_muscular + w.estres + w.estado_animo) - 5) / 20 * 100) : null;

/* ---------- Estado ---------- */
let sb = null, user = null, tab = "presentacion", chart = null;
const D = {}; // datos cargados
// Tablas del modelo E-R (mismas que el JSON del Editor E-R en modelo/modelo-er.json)
const TABLAS = ["jugador","equipo","partido","partido_liga","entrenamiento","tarea","juega","entrena","tiene","wellness_diario",
  "wellness_pre","rpe","datos_fisicos",
  "conlleva_wp_partido","conlleva_wp_entreno","conlleva_rpe_partido","conlleva_rpe_entreno","conlleva_df_partido","conlleva_df_entreno"];
// Cada dato es UNA entidad (WELLNESS PRE, RPE, DATOS FÍSICOS) unida a su partido o entreno por CONLLEVA
const TABLA_DATO = {
  wpre:    { ent: "wellness_pre",  fk: "wellness_pre_id",  p: "conlleva_wp_partido",  e: "conlleva_wp_entreno",  vp: "wellness_pre_partido",  ve: "wellness_pre_entreno" },
  rpe:     { ent: "rpe",           fk: "rpe_id",           p: "conlleva_rpe_partido", e: "conlleva_rpe_entreno", vp: "rpe_partido",           ve: "rpe_entreno" },
  fisicos: { ent: "datos_fisicos", fk: "datos_fisicos_id", p: "conlleva_df_partido",  e: "conlleva_df_entreno",  vp: "datos_fisicos_partido", ve: "datos_fisicos_entreno" },
  stats:   { p: "juega" } };
const CAMPOS_DATO = ["cansancio","dolor_muscular","fatiga","esfuerzo_percibido","minutos","sprints"];

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmtF = f => f ? new Date(f + "T00:00").toLocaleDateString("es-ES",{day:"2-digit",month:"2-digit"}) : "–";
const nombre = j => `${j.nombre} ${j.apellidos}`;
function toast(t){ const e=$("#toast"); e.textContent=t; e.classList.add("on"); setTimeout(()=>e.classList.remove("on"),2200); }

/* ---------- Arranque ---------- */
async function init(){
  if (SUPABASE_URL.startsWith("PEGAR")) {
    $("#app").innerHTML = `<div class="banner"><b>Falta conectar la base de datos.</b><br>
      Pon la <i>Project URL</i> y la clave <i>anon</i> de Supabase al principio del script de <code>index.html</code>.</div>`;
    return;
  }
  // La sesión se guarda solo mientras la app está abierta: al volver a abrirla pide usuario y contraseña
  sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { storage: window.sessionStorage, persistSession: true } });
  const { data } = await sb.auth.getSession();
  user = data.session?.user ?? null;
  sb.auth.onAuthStateChange(async (_e, s) => {
    const antes = user?.id; user = s?.user ?? null; pintarUsuario();
    if ((user?.id) !== antes) { await cargar(); render(); }
  });
  pintarUsuario();
  await cargar();
  render();
}
// Sin sesión no se ve ningún dato (son datos reales de menores)
function vLogin(){
  $("#app").innerHTML = `<div class="login">
    <form class="login-c" onsubmit="event.preventDefault();doLogin()">
      <img src="img/escudo-5c.png" alt="Escudo del 5 Coruña FS" class="login-logo">
      <h2>5C Performance App</h2><p>Quinto Dato · 5 Coruña Fútbol Sala · Infantil A</p>
      <label>Usuario<input id="lgMail" autocapitalize="none" autocomplete="username" required placeholder="El que te dio el entrenador"></label>
      <label>Contraseña<input id="lgPass" type="password" autocomplete="current-password" required></label>
      <button class="btn">Entrar</button>
      <small>Jugadores: entra con tu usuario. Entrenador: con tu correo.</small>
    </form></div>`;
}
const PISTA_SVG = document.querySelector("header .pista").outerHTML;

async function cargar(){
  if (!user) { D.yo = null; return; }
  const res = await Promise.all(TABLAS.map(t => sb.from(t).select("*")));
  res.forEach((r, i) => { if (r.error) { toast("Error al leer " + TABLAS[i]); console.error(r.error); } D[TABLAS[i]] = r.data || []; });
  D.jugador.sort((a,b) => (a.dorsal ?? 99) - (b.dorsal ?? 99));
  // Mensajes de los jugadores: privados, solo con sesión iniciada
  D.mensaje = (await sb.from("mensaje").select("*")).data || [];
  D.plan_partido = (await sb.from("plan_partido").select("*")).data || [];
  D.datos_personales = (await sb.from("datos_personales").select("*")).data || [];
  D.otra_convocatoria = (await sb.from("otra_convocatoria").select("*")).data || [];
  D.wellness_otro = (await sb.from("wellness_otro").select("*")).data || [];
  D.otro_evento = (await sb.from("otro_evento").select("*")).data || [];
  D.otra_clasificacion = (await sb.from("otra_clasificacion").select("*")).data || [];
  // Cuenta con la que se ha entrado (entrenador o jugador) y, para el entrenador, los accesos de todos
  D.yo = user ? (await sb.from("perfil").select("*").eq("user_id", user.id).maybeSingle()).data : null;
  D.perfiles = user ? ((await sb.from("perfil").select("*")).data || []) : [];
  D.nota_entrenador = D.yo?.rol === "entrenador" ? ((await sb.from("nota_entrenador").select("*")).data || []) : [];
  D.cuerpo_tecnico = D.yo?.rol === "entrenador" ? ((await sb.from("cuerpo_tecnico").select("*")).data || []) : [];
  await cargarFotos();
  // Une cada dato con su sesión a través de CONLLEVA (vista: jugador + partido/entreno + valores + _id)
  for (const k of ["wpre","rpe","fisicos"]) { const T = TABLA_DATO[k];
    const unir = (con, col) => D[con].map(c => { const e = D[T.ent].find(x => x.id === c[T.fk]); return e ? { ...e, [col]: c[col], _id: e.id } : null; }).filter(Boolean);
    D[T.vp] = unir(T.p, "partido_id"); D[T.ve] = unir(T.e, "entrenamiento_id"); }
  // Junta en cada participación (JUEGA / ENTRENA) su wellness pre, RPE y datos físicos
  const juntar = (lista, col, tablas) => lista.map(r => {
    const o = { ...r }; CAMPOS_DATO.forEach(k => o[k] = null);
    tablas.forEach(t => { const x = D[t].find(y => y.jugador_id === r.jugador_id && y[col] === r[col]); if (x) CAMPOS_DATO.forEach(k => { if (k in x) o[k] = x[k]; }); });
    return o; });
  D.juega   = juntar(D.juega,   "partido_id",       ["wellness_pre_partido","rpe_partido","datos_fisicos_partido"]);
  D.entrena = juntar(D.entrena, "entrenamiento_id", ["wellness_pre_entreno","rpe_entreno","datos_fisicos_entreno"]);
  // Vistas de ayuda: nombre del rival, clasificación y datos de cada participación
  D.partido.forEach(p => p.rival = D.equipo.find(e => e.id === p.equipo_id)?.nombre ?? "?");
  D.clasificacion = D.equipo.map(e => ({ ...e, equipo: e.nombre }));
  const part = [...D.juega.map(r => ({ ...r, entrenamiento_id: null })), ...D.entrena.map(r => ({ ...r, partido_id: null }))];
  D.wellness_pre  = part.filter(r => r.cansancio != null);
  D.rpe           = part.filter(r => r.esfuerzo_percibido != null);
  D.datos_fisicos = part.filter(r => r.minutos != null);
}

/* ---------- Usuario ---------- */
function pintarUsuario(){
  $("#userBox").innerHTML = user
    ? `<span>${esc(D.yo?.usuario && user.email.endsWith("@" + DOMINIO_JUG) ? D.yo.usuario : user.email)}</span><button class="btn small ghost" onclick="sb.auth.signOut()">Salir</button>`
    : "";
}
async function doLogin(){
  const u = $("#lgMail").value.trim().toLowerCase();
  const { error } = await sb.auth.signInWithPassword({ email: u.includes("@") ? u : `${u}@${DOMINIO_JUG}`, password: $("#lgPass").value });
  if (error) return toast("Correo o contraseña incorrectos");
  toast("Sesión iniciada");
}
const DOMINIO_JUG = "jugadores.quintodato.example"; // los usuarios de jugador se guardan como usuario@este-dominio (no es un correo real)
const esEntrenador = () => D.yo?.rol === "entrenador";
const esJugador = () => D.yo?.rol === "jugador";
const puedeEditar = () => esEntrenador();
// Sin sesión se puede ver todo, pero guardar/borrar pide entrar
document.addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b || esEntrenador() || b.closest(".movil, .zona, .chat")) return;
  if (esJugador() && /J\(|abrirWellness|abrirPend|cambiarClave|guardarPersonales|enviarChat/.test(b.getAttribute("onclick") || "")) return; // lo suyo, siempre // en la Zona jugador cada uno guarda lo suyo (lo controla la base de datos)
  if (/guardar|borrar|nuevo|añadir|quitar/i.test(b.getAttribute("onclick") || "")) {
    ev.preventDefault(); ev.stopImmediatePropagation(); toast(user ? "Solo el entrenador puede cambiar esto" : "Para guardar cambios, pulsa Entrar"); }
}, true);
const candado = () => puedeEditar() ? "" : `<div class="banner">🔒 Aquí solo puedes mirar: los cambios los guarda el entrenador. ${esJugador() ? `Tu wellness, tu RPE y tus mensajes los rellenas en <a href="#zona" onclick="irA('zona');return false">Mi zona</a>.` : ""}</div>`;

/* ---------- Pestañas ---------- */
// Cada perfil ve solo sus apartados
const TABS_ENT = [["presentacion","Presentación"],["planificar","Planificar"],["partido","Plan de partido"],["zona","Zona jugador"],["competicion","Competición"],["calendario","Calendario"],["fisicos","Datos físicos"],["tecnicos","Datos técnicos"],["area","Área entrenador"],["chat","Chat"],["edicion","Edición"]];
const TABS_JUG = [["presentacion","Presentación"],["zona","Mi zona"],["planificar","Planificar"],["partido","Plan de partido"],["competicion","Competición"],["calendario","Calendario"],["fisicos","Datos físicos"],["tecnicos","Datos técnicos"],["chat","Chat"]];
const TABS_ALL = TABS_ENT;
const tabsPerfil = () => !user ? [] : esEntrenador() ? TABS_ENT : esJugador() ? TABS_JUG : [["presentacion","Presentación"]];
// Avisos en las pestañas: pendientes del jugador y mensajes sin leer
const avisoTab = k => { if (!user) return 0;
  if (k === "zona" && esJugador()) return (typeof pendientesJ === "function") ? pendientesJ(D.yo.jugador_id).length : 0;
  if (k === "chat") return (D.mensaje || []).filter(m => !m.leido && (esEntrenador() ? m.autor === "jugador" : m.autor === "entrenador")).length;
  return 0; };
function pintarTabs(){
  $("#tabs").innerHTML = tabsPerfil().map(([k,t]) => { const n = avisoTab(k); return `<button class="${k===tab?"on":""}" onclick="irA('${k}')">${t}${n ? `<span class="tabaviso">${n}</span>` : ""}</button>`; }).join("");
}
function irA(k){ tab = k; if (location.hash !== "#" + k) history.replaceState(null, "", "#" + k); pintarTabs(); render(); }
// Enlaces directos a cada pestaña: .../APP-5C/#liga, #jugadores, #stats…
{ const h = location.hash.slice(1); if (TABS_ALL.some(([k]) => k === h)) tab = h; }
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (h !== tab && tabsPerfil().some(([k]) => k === h)) irA(h); });
function render(){
  if (!sb) return;
  if (chart) { chart.destroy(); chart = null; }
  limpiarGraficos();
  document.body.classList.toggle("sinsesion", !user);
  if (!user) { $("#tabs").innerHTML = ""; return vLogin(); }
  if (!tabsPerfil().some(([k]) => k === tab)) tab = esJugador() ? "zona" : "presentacion";
  if (esJugador()) ZJ.jid = D.yo.jugador_id;
  document.body.classList.toggle("modojugador", esJugador());
  pintarTabs();
  const VISTAS = { presentacion: vPresentacion, planificar: vPlanificar2, partido: vPlanPartido, zona: vZona, competicion: vCompeticion,
    calendario: vCalendario, fisicos: vFisicos, tecnicos: vTecnicos, area: vArea, chat: vChat, edicion: vEdicion };
  $("#app").className = "";
  VISTAS[tab]();
}

/* ---------- Utilidades de sesiones ---------- */
function sesiones(){
  const p = D.partido.map(x => ({ tipo:"p", id:x.id, fecha:x.fecha, hora:x.hora, txt:`vs ${x.rival}` }));
  const e = D.entrenamiento.map(x => ({ tipo:"e", id:x.id, fecha:x.fecha, hora:x.hora, txt:x.objetivo || "Entreno" }));
  return [...p, ...e].sort((a,b) => (b.fecha + (b.hora||"")).localeCompare(a.fecha + (a.hora||"")));
}
const colSesion = t => t === "p" ? "partido_id" : "entrenamiento_id";
const fechaDe = r => r.partido_id ? D.partido.find(p=>p.id===r.partido_id)?.fecha : D.entrenamiento.find(e=>e.id===r.entrenamiento_id)?.fecha;
function ultimo(lista, campoFecha){
  return lista.map(r => ({...r, _f: campoFecha ? r[campoFecha] : fechaDe(r)})).sort((a,b) => (b._f||"").localeCompare(a._f||""))[0];
}
// Carga UA = RPE × minutos de la misma sesión
function cargas(jid){
  return D.rpe.filter(r => r.jugador_id === jid).map(r => {
    const d = D.datos_fisicos.find(x => x.jugador_id===jid && x.partido_id===r.partido_id && x.entrenamiento_id===r.entrenamiento_id);
    return d ? { fecha: fechaDe(r), ua: r.esfuerzo_percibido * d.minutos, tipo: r.partido_id ? "p" : "e" } : null;
  }).concat((D.otra_convocatoria || []).filter(o => o.jugador_id === jid && o.minutos != null).map(o => {   // otros partidos y entrenos (cadetes, selecciones)
    const w = (D.wellness_otro || []).find(x => x.otra_convocatoria_id === o.id), ev = (D.otro_evento || []).find(e => e.id === o.evento_id);
    return ev && w?.esfuerzo_percibido != null ? { fecha: ev.fecha, ua: w.esfuerzo_percibido * o.minutos, tipo: "o" } : null;
  })).filter(Boolean).sort((a,b) => a.fecha.localeCompare(b.fecha));
}
const pill = v => v == null ? `<span class="pill x">–</span>`
  : `<span class="pill ${v>=70?"g":v>=50?"y":"r"}">${v}%</span>`;
// Último partido ya jugado (con resultado o con datos)
const ultimoJugado = () => [...D.partido]
  .filter(p => p.goles_a_favor != null || D.datos_fisicos.some(d => d.partido_id === p.id))
  .sort((a,b) => b.fecha.localeCompare(a.fecha))[0];

/* =====================================================================
   PLANIFICAR — reúne wellness diario, wellness pre, RPE y datos físicos
   de cada jugador para planificar el entrenamiento (como en la v8)
   ===================================================================== */
const OBJETIVOS = ["Ataque","Defensa","Transiciones","Balón parado","Recuperación"];
// Tareas recomendadas (★) para cada objetivo, por palabras del nombre de la tarea
const RECOMIENDA = {
  "Ataque":       ["rondo","posesión","finalización","técnica","rueda"],
  "Defensa":      ["activación","defensa","presión","reducido"],
  "Transiciones": ["rondo","presión","finalización","condicionado"],
  "Balón parado": ["activación","córner","falta","estrategia"],
  "Recuperación": ["activación","técnica","compensatorio"],
};
let PLAN = null;
function nuevoPlan(){
  const man = new Date(Date.now() + 86400000).toISOString().slice(0,10);
  PLAN = { fecha: man, hora: "19:00", lugar: "Barrio de las Flores", objetivo: "Ataque", tareas: null, conv: null };
}
const recomendada = (t, obj) => /calma|estiramiento/i.test(t.nombre) || (RECOMIENDA[obj] || []).some(k => t.nombre.toLowerCase().includes(k));
const semaf = v => v == null ? "x" : v >= 70 ? "g" : v >= 50 ? "y" : "r";
function estadoJugadores(){
  const ultP = ultimoJugado();
  return D.jugador.map(j => {
    const wp = ultimo(D.wellness_pre.filter(r => r.jugador_id===j.id));
    const wd = ultimo(D.wellness_diario.filter(r => r.jugador_id===j.id), "fecha");
    const rp = ultimo(D.rpe.filter(r => r.jugador_id===j.id));
    const jp = ultP ? D.juega.find(g => g.jugador_id===j.id && g.partido_id===ultP.id) : null;
    const tem = D.juega.filter(g => g.jugador_id === j.id).reduce((a,g) => ({ min: a.min + (g.minutos||0), spr: a.spr + (g.sprints||0),
      ua: a.ua + (g.esfuerzo_percibido && g.minutos ? g.esfuerzo_percibido * g.minutos : 0) }), { min:0, spr:0, ua:0 });
    const wpM = bienPre(wp), wdM = bienDia(wd), parts = [wpM, wdM].filter(v => v != null);
    const disp = parts.length ? Math.round(parts.reduce((a,b)=>a+b,0) / parts.length) : null;
    return { j, wpM, wdM, wdF: wd?.fecha, disp, rpe: rp?.esfuerzo_percibido,
      min: jp?.minutos ?? (ultP ? 0 : null), spr: jp?.sprints ?? (ultP ? 0 : null),
      ua: jp?.esfuerzo_percibido && jp?.minutos ? jp.esfuerzo_percibido * jp.minutos : null, tem };
  }).sort((a,b) => (b.disp ?? -1) - (a.disp ?? -1));
}
function vPlanificar(){
  if (!PLAN) nuevoPlan();
  const est = estadoJugadores(), ultP = ultimoJugado();
  const hoy = new Date().toISOString().slice(0,10);
  const prox = D.partido.filter(p => p.fecha >= hoy).sort((a,b) => a.fecha.localeCompare(b.fecha))[0];
  const cuenta = c => est.filter(e => semaf(e.disp) === c).length;
  const rojos = est.filter(e => semaf(e.disp) === "r");
  // Tareas y convocados por defecto: recomendadas del objetivo; todos menos los rojos
  if (!PLAN.tareas) PLAN.tareas = new Set(D.tarea.filter(t => recomendada(t, PLAN.objetivo)).map(t => t.id));
  if (!PLAN.conv) PLAN.conv = new Set(est.filter(e => semaf(e.disp) !== "r").map(e => e.j.id));
  const tareasOrd = [...D.tarea].sort((a,b) => ["calentamiento","principal","vuelta a la calma"].indexOf(a.parte) - ["calentamiento","principal","vuelta a la calma"].indexOf(b.parte));
  const minTot = D.tarea.filter(t => PLAN.tareas.has(t.id)).reduce((a,t) => a + (t.duracion||0), 0);
  const aviso = est.some(e => semaf(e.disp) === "r" && PLAN.conv.has(e.j.id)) && D.tarea.some(t => PLAN.tareas.has(t.id) && t.intensidad === "alta");
  const pct = v => v == null ? `<span class="pill x">–</span>` : `<span class="pill ${semaf(v)}">${v}%</span>`;
  $("#app").innerHTML = `
  <div class="card"><h2>Estado hoy</h2>
    <p style="margin:0;font-size:16px">
      <span class="pill g">${cuenta("g")}</span> disponibles ·
      <span class="pill y">${cuenta("y")}</span> con precaución ·
      <span class="pill r">${cuenta("r")}</span> en rojo
      ${prox ? ` · próximo partido: <b>J${prox.jornada ?? "?"} · ${fmtF(prox.fecha)} ${prox.hora?.slice(0,5) ?? ""} vs ${esc(prox.rival)}</b> (${prox.condicion === "local" ? "en casa" : "fuera"})` : ""}</p>
    ${rojos.length ? `<p class="muted" style="margin-bottom:0">Compensatorio recomendado para: <b>${rojos.map(e => esc(e.j.nombre + " " + e.j.apellidos.split(" ")[0])).join(", ")}</b>.</p>` : ""}
  </div>

  <div class="card scroll"><h2>Estado de cada jugador <span class="muted">(de mejor a peor)</span></h2>
    <table>
      <tr><th>Jugador</th><th class="n">Disponibilidad</th><th class="n">Wellness diario</th><th class="n">Wellness pre</th><th class="n">RPE</th>
        <th class="n">Min</th><th class="n">Sprints</th><th class="n">UA</th><th class="n">Temporada<br><span class="muted">min · sprints · UA</span></th></tr>
      ${est.map(e => `<tr>
        <td><span class="dor">${e.j.dorsal ?? ""}</span>${esc(nombre(e.j))} <span class="muted">${esc(e.j.posicion||"")}</span></td>
        <td class="n">${pct(e.disp)}</td><td class="n">${pct(e.wdM)}${e.wdF ? `<br><span class="muted">${fmtF(e.wdF)}</span>` : ""}</td><td class="n">${pct(e.wpM)}</td>
        <td class="n">${e.rpe ?? "–"}</td><td class="n">${e.min ?? "–"}</td><td class="n">${e.spr ?? "–"}</td><td class="n"><b>${e.ua ?? "–"}</b></td>
        <td class="n">${e.tem.min} · ${e.tem.spr} · ${e.tem.ua}</td></tr>`).join("")}
    </table>
    <p class="muted">Último registro de cada wellness (en % de bienestar) y datos del último partido jugado${ultP ? ` (J${ultP.jornada ?? "?"}, ${fmtF(ultP.fecha)} vs ${esc(ultP.rival)})` : ""}. Disponibilidad = media de los dos wellness. Carga UA = RPE × minutos.</p>
  </div>

  <div class="card"><h2>Evolución de la carga UA</h2>
    <div class="row" style="margin-bottom:10px"><label>Ver<select id="uaSel" onchange="pintarUA()">
      <option value="">Equipo (suma de todos)</option>${D.jugador.map(j=>`<option value="${j.id}">${esc(nombre(j))}</option>`).join("")}
    </select></label></div>
    <p class="muted" id="uaNota" style="margin-top:0"></p>
    <div style="height:280px"><canvas id="uaChart"></canvas></div>
  </div>

  <div class="card"><h2>Planificar entrenamiento</h2>
    <h3 style="font:700 19px var(--cond);margin:4px 0 8px">1. Sesión</h3>
    <div class="row">
      <label>Fecha<input type="date" value="${PLAN.fecha}" onchange="PLAN.fecha=this.value"></label>
      <label>Hora<input type="time" value="${PLAN.hora}" onchange="PLAN.hora=this.value"></label>
      <label>Lugar<input value="${esc(PLAN.lugar)}" onchange="PLAN.lugar=this.value"></label>
    </div>
    <p style="margin:12px 0 4px" class="muted">Objetivo (★ = tarea recomendada)</p>
    <div class="row">${OBJETIVOS.map(o => `<button class="btn small ${o===PLAN.objetivo?"":"ghost"}" onclick="cambiarObjetivo('${o}')">${o}</button>`).join("")}</div>

    <h3 style="font:700 19px var(--cond);margin:18px 0 8px">2. Tareas <span class="muted" style="font-family:var(--texto);font-weight:400">· ${minTot} minutos en total</span></h3>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:8px">
      ${tareasOrd.map(t => `<label style="display:flex;gap:8px;align-items:center;padding:8px 10px;border:1px solid var(--linea);border-radius:3px;cursor:pointer;${PLAN.tareas.has(t.id)?"background:var(--rojo-claro);border-color:var(--rojo)":""}">
        <input type="checkbox" ${PLAN.tareas.has(t.id)?"checked":""} onchange="PLAN.tareas[this.checked?'add':'delete'](${t.id});render()" style="accent-color:var(--rojo)">
        ${miniTarea(t)}
        <span style="flex:1">${recomendada(t, PLAN.objetivo) ? "★ " : ""}${esc(t.nombre)}<br><span class="muted">${esc(t.parte||"")} · ${t.duracion ?? "?"}'</span></span>
        <span class="pill ${t.intensidad==="alta"?"r":t.intensidad==="media"?"y":"g"}">${esc(t.intensidad||"")}</span></label>`).join("")}
    </div>
    ${aviso ? `<p class="banner" style="margin-top:12px">⚠️ Hay jugadores en rojo convocados con tareas de intensidad alta.</p>` : ""}

    <h3 style="font:700 19px var(--cond);margin:18px 0 4px">3. Jugadores disponibles <span class="muted" style="font-family:var(--texto);font-weight:400">· ${PLAN.conv.size} convocados</span></h3>
    <p class="muted" style="margin-top:0">De mejor a peor wellness. Los que están en rojo salen sin marcar.</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px">
      ${est.map(e => `<label style="display:flex;gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--linea);border-left:5px solid var(--${semaf(e.disp)==="g"?"ok":semaf(e.disp)==="y"?"mid":semaf(e.disp)==="r"?"bad":"linea"});border-radius:3px;cursor:pointer">
        <input type="checkbox" ${PLAN.conv.has(e.j.id)?"checked":""} onchange="PLAN.conv[this.checked?'add':'delete'](${e.j.id});render()" style="width:18px;height:18px;accent-color:var(--rojo)">
        <span style="flex:1"><span class="dor">${e.j.dorsal ?? ""}</span><b>${esc(e.j.nombre)} ${esc(e.j.apellidos.split(" ")[0])}</b><br>
          <span class="muted">${e.disp ?? "–"}% · últ. partido ${e.min ?? "–"} min · ${e.spr ?? "–"} spr · ${e.ua ?? "–"} UA</span></span>
        <span class="muted" style="text-align:right">${e.tem.min} min<br>${e.tem.spr} spr<br>${e.tem.ua} UA</span></label>`).join("")}
    </div>
    <p class="row" style="margin-top:16px"><button class="btn" onclick="guardarPlan()">Guardar entrenamiento</button>
      <button class="btn ghost" onclick="nuevoPlan();render()">Empezar de nuevo</button></p>
    <p class="muted">Al guardar se crea el entrenamiento con sus tareas y los convocados quedan marcados como «Asistió»; después metes su wellness pre, RPE y datos físicos en sus pestañas.</p>
  </div>`;
  pintarUA();
}
/* Miniatura de cada tarea: pista de fútbol sala con jugadores (rojo = nosotros, gris = rival) */
function miniTarea(t){
  const n = (t.nombre||"").toLowerCase(), id = "mk" + t.id;
  let g = "";
  const P = (x,y,c="#C8102E") => g += `<circle cx="${x}" cy="${y}" r="3.2" fill="${c}" stroke="#fff" stroke-width="1"/>`;
  const R = (x,y) => P(x,y,"#4A4F55"), C = (x,y) => P(x,y,"#F2B705");
  const B = (x,y) => g += `<circle cx="${x}" cy="${y}" r="1.8" fill="#111"/>`;
  const F = (x1,y1,x2,y2,d=0) => g += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#111" stroke-width="1" ${d?'stroke-dasharray="2 2"':''} marker-end="url(#${id})"/>`;
  const K = (x,y) => g += `<path d="M${x-2.5} ${y+2}L${x} ${y-2.5}L${x+2.5} ${y+2}Z" fill="#F28C28"/>`;
  const MP = (x,y) => g += `<rect x="${x-1.5}" y="${y-4}" width="3" height="8" fill="#fff" stroke="#111" stroke-width=".8"/>`;
  if (/rondo/.test(n)) { [[50,14],[68,30],[50,46],[32,30]].forEach(p=>P(...p)); R(50,30); B(52,16); F(50,14,66,28); F(68,30,52,44,1); }
  else if (/activaci|movilidad/.test(n)) { [20,35,50,65,80].forEach((x,i)=>K(x,i%2?22:38)); P(10,30); B(13,31); g += `<path d="M12 30 Q20 46 35 22 T65 22 T88 30" fill="none" stroke="#111" stroke-width="1" stroke-dasharray="2 2" marker-end="url(#${id})"/>`; }
  else if (/rueda/.test(n)) { [[30,15],[60,15],[60,45],[30,45]].forEach(p=>P(...p)); F(30,15,57,15); F(60,15,60,42); F(60,45,33,45); F(60,45,92,32,1); B(32,16); }
  else if (/posesi|comodin/.test(n)) { [[30,18],[45,40],[60,20],[72,42]].forEach(p=>P(...p)); [[38,28],[52,30],[64,32],[48,16]].forEach(p=>R(...p)); C(20,30); C(82,30); B(31,20); F(30,18,57,20); F(60,20,80,29,1); }
  else if (/presi[oó]n tras/.test(n)) { R(50,30); B(53,30); [[34,18],[34,44],[66,16],[66,44]].forEach(p=>{P(...p); F(p[0],p[1],p[0]+(50-p[0])*.7,p[1]+(30-p[1])*.7);}); [[78,30],[25,30]].forEach(p=>R(...p)); }
  else if (/2x1|3x2|finalizaci/.test(n)) { P(55,22); P(55,40); R(75,30); R(95,30); B(58,22); F(55,22,70,22); F(55,40,85,36,1); F(70,22,92,28); }
  else if (/miniporter/.test(n)) { MP(4,30); MP(96,30); [[25,18],[30,42],[40,30]].forEach(p=>P(...p)); [[60,20],[65,40],[75,30]].forEach(p=>R(...p)); B(42,31); F(40,30,58,28,1); }
  else if (/salida de presi/.test(n)) { R(10,30); [[22,15],[22,45],[38,22],[38,40]].forEach(p=>P(...p)); [[28,26],[30,36],[48,15],[48,45]].forEach(p=>R(...p)); B(24,16); F(22,15,36,21); F(38,22,62,22,1); F(38,40,62,42,1); }
  else if (/inferioridad|2x3/.test(n)) { R(96,30); P(80,24); P(80,38); [[55,16],[58,30],[55,44]].forEach(p=>R(...p)); B(60,30); F(58,30,74,30,1); F(80,24,70,28); }
  else if (/c[oó]rner|banda/.test(n)) { P(98,2); B(96,4); [[80,20],[84,32],[74,40]].forEach(p=>P(...p)); [[86,22],[88,30],[80,38]].forEach(p=>R(...p)); F(96,4,82,20); F(80,20,92,28,1); }
  else if (/falta|5x4/.test(n)) { B(62,30); P(64,30); [[80,22],[80,27],[80,32]].forEach(p=>R(...p)); R(96,30); [[50,15],[50,45],[70,15],[70,45]].forEach(p=>P(...p)); F(64,30,72,15); F(70,15,92,26,1); }
  else if (/partido|5x5/.test(n)) { [[6,30],[22,18],[22,42],[38,22],[40,38]].forEach(p=>P(...p)); [[94,30],[78,18],[78,42],[62,22],[60,38]].forEach(p=>R(...p)); B(50,30); F(40,38,56,40,1); }
  else if (/t[eé]cnica|conducci/.test(n)) { [30,42,54,66].forEach((x,i)=>K(x,i%2?26:34)); P(16,30); B(19,30); g += `<path d="M19 30 Q30 22 42 30 T66 30" fill="none" stroke="#111" stroke-width="1" stroke-dasharray="2 2"/>`; F(68,30,93,30); }
  else if (/compensat/.test(n)) { [20,40,60,80].forEach(x=>K(x,46)); P(30,26); P(55,26); g += `<path d="M18 20 h70" stroke="#111" stroke-width="1" stroke-dasharray="1 3"/>`; F(30,26,48,26,1); }
  else if (/estiramiento|charla/.test(n)) { R(50,30); for (let i=0;i<8;i++){ const a=i*Math.PI/4; P(50+16*Math.cos(a), 30+16*Math.sin(a)); } }
  else { P(35,22); P(35,40); R(60,30); B(38,22); F(35,22,55,22); F(35,40,80,32,1); }
  return `<svg viewBox="0 0 100 60" width="96" height="58" style="flex:none;border-radius:3px;background:#EAD9BF" aria-label="Esquema de ${esc(t.nombre)}">
    <defs><marker id="${id}" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#111"/></marker></defs>
    <g fill="none" stroke="#fff" stroke-width="1"><rect x="1" y="1" width="98" height="58"/><line x1="50" y1="1" x2="50" y2="59"/><circle cx="50" cy="30" r="7"/>
    <path d="M1 14 A16 16 0 0 1 1 46"/><path d="M99 14 A16 16 0 0 0 99 46"/></g>
    <rect x="0" y="25" width="2" height="10" fill="#C8102E"/><rect x="98" y="25" width="2" height="10" fill="#C8102E"/>${g}</svg>`;
}
function cambiarObjetivo(o){ PLAN.objetivo = o; PLAN.tareas = null; render(); }
async function guardarPlan(){
  if (!PLAN.fecha) return toast("Pon la fecha del entrenamiento");
  if (!PLAN.tareas.size) return toast("Elige al menos una tarea");
  const { data, error } = await sb.from("entrenamiento").insert({ fecha: PLAN.fecha, hora: PLAN.hora || null, lugar: PLAN.lugar || null, objetivo: PLAN.objetivo }).select("id").single();
  if (error) return toast("No se pudo guardar: " + error.message);
  const orden = ["calentamiento","principal","vuelta a la calma"];
  const ts = D.tarea.filter(t => PLAN.tareas.has(t.id)).sort((a,b) => orden.indexOf(a.parte) - orden.indexOf(b.parte));
  let r = await sb.from("tiene").insert(ts.map((t,i) => ({ entrenamiento_id: data.id, tarea_id: t.id, orden: i + 1 })));
  if (!r.error && PLAN.conv.size) r = await sb.from("entrena").insert([...PLAN.conv].map(j => ({ jugador_id: j, entrenamiento_id: data.id })));
  if (r.error) return toast("Entreno creado, pero falló una parte: " + r.error.message);
  toast(`Entrenamiento del ${fmtF(PLAN.fecha)} guardado con ${ts.length} tareas y ${PLAN.conv.size} convocados`);
  nuevoPlan(); await cargar(); render();
}
function pintarUA(){
  if (chart) chart.destroy();
  const sel = +$("#uaSel").value || null;
  const fechas = [...new Set(D.jugador.flatMap(j => cargas(j.id).map(c => c.fecha)))].sort();
  const serie = fechas.map(f => {
    const v = (sel ? [sel] : D.jugador.map(j=>j.id)).flatMap(id => cargas(id).filter(c => c.fecha===f).map(c => c.ua));
    return v.length ? v.reduce((a,b)=>a+b,0) : null;
  });
  const etiqueta = f => { const p = D.partido.find(x => x.fecha === f); return fmtF(f) + (p ? ` · J${p.jornada}` : " · entreno"); };
  const n = serie.filter(v => v != null).length;
  const med = n ? Math.round(serie.filter(v=>v!=null).reduce((a,b)=>a+b,0) / n) : 0;
  $("#uaNota").innerHTML = n >= 2 ? `Suma de RPE × minutos ${sel ? "del jugador" : "de todos los jugadores"} en cada sesión. Media: <b>${med} UA</b> · Última: <b>${serie.filter(v=>v!=null).at(-1)} UA</b>.`
    : `Solo hay carga UA de <b>${n} sesión</b>, así que no se puede dibujar una línea. Para que aparezca, mete el <b>RPE</b> y los <b>minutos</b> de más sesiones en sus pestañas.`;
  chart = new Chart($("#uaChart"), {
    type: "line",
    data: { labels: fechas.map(etiqueta), datasets: [{ label: "Carga UA", data: serie, borderColor: "#D0112B", backgroundColor: "rgba(208,17,43,.10)", pointBackgroundColor: "#D0112B", pointRadius: 6, pointHoverRadius: 8, borderWidth: 3, fill: true, tension: .3, spanGaps: true }] },
    options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, title: { display: true, text: "UA" } } } }
  });
}

/* =====================================================================
   PARTIDOS Y ENTRENOS
   ===================================================================== */
function vSesiones(){
  const ed = puedeEditar() ? "" : "disabled";
  $("#app").innerHTML = `${candado()}
  <p class="muted">Los partidos de liga (jornadas 1-26) se crean y editan en la pestaña <b>Liga y clasificación</b>.</p>
  <div>
    <div class="card"><h2>Nuevo entrenamiento</h2>
      <div class="row">
        <label>Fecha<input type="date" id="eF"></label><label>Hora<input type="time" id="eH"></label>
        <label>Lugar<input id="eL" value="Barrio de las Flores"></label><label>Objetivo<input id="eO"></label>
        <button class="btn" ${ed} onclick="nuevoEntreno()">Guardar</button>
      </div></div>
  </div>
  <div class="card"><h2>Calendario</h2><div class="scroll"><table>
    <tr><th>Fecha</th><th>Tipo</th><th>Detalle</th><th>Lugar</th><th>Tareas / Resultado</th><th></th></tr>
    ${sesiones().map(s => {
      if (s.tipo === "p") { const p = D.partido.find(x=>x.id===s.id);
        return `<tr><td>${fmtF(p.fecha)} ${p.hora?.slice(0,5)||""}</td><td><span class="tag p">J${p.jornada ?? "?"}</span></td>
          <td>vs ${esc(p.rival)} <span class="muted">(${esc(p.condicion||"")})</span></td><td>${esc(p.lugar||"")}</td>
          <td><b>${p.goles_a_favor ?? "-"} – ${p.goles_en_contra ?? "-"}</b></td>
          <td><button class="btn small ghost" onclick="edTab='liga';irA('edicion')">Editar</button></td></tr>`; }
      const e = D.entrenamiento.find(x=>x.id===s.id);
      const ts = D.tiene.filter(t=>t.entrenamiento_id===e.id).sort((a,b)=>a.orden-b.orden).map(t=>D.tarea.find(x=>x.id===t.tarea_id)).filter(Boolean);
      return `<tr><td>${fmtF(e.fecha)} ${e.hora?.slice(0,5)||""}</td><td><span class="tag">Entreno</span></td>
        <td>${esc(e.objetivo||"")}</td><td>${esc(e.lugar||"")}</td>
        <td>${ts.map(t=>esc(t.nombre)).join(" · ") || '<span class="muted">sin tareas</span>'}
          <select ${ed} onchange="ponerTarea(${e.id},this.value)"><option value="">+ tarea</option>
          ${D.tarea.filter(t=>!ts.includes(t)).map(t=>`<option value="${t.id}">${esc(t.nombre)}</option>`).join("")}</select></td>
        <td><button class="btn small ghost" ${ed} onclick="borrar('entrenamiento',${e.id})">Borrar</button></td></tr>`;
    }).join("")}
  </table></div></div>
  <div class="card"><h2>Banco de tareas</h2>
    <div class="row" style="margin-bottom:10px">
      <label>Nombre<input id="tN"></label>
      <label>Parte<select id="tP"><option>calentamiento</option><option>principal</option><option>vuelta a la calma</option></select></label>
      <label>Duración (min)<input type="number" id="tD" min="1"></label>
      <label>Intensidad<select id="tI"><option>baja</option><option>media</option><option>alta</option></select></label>
      <button class="btn" ${ed} onclick="nuevaTarea()">Añadir tarea</button>
    </div>
    <table><tr><th>Tarea</th><th>Parte</th><th class="n">Duración</th><th>Intensidad</th></tr>
    ${D.tarea.map(t=>`<tr><td>${esc(t.nombre)}</td><td>${esc(t.parte||"")}</td><td class="n">${t.duracion ?? "–"}'</td><td>${esc(t.intensidad||"")}</td></tr>`).join("")}</table>
  </div>`;
}
const num = id => { const v = $(id).value; return v === "" ? null : +v; };
async function guardar(promesa, ok){
  const { error } = await promesa;
  if (error) { console.error(error); return toast("No se pudo guardar: " + error.message); }
  toast(ok || "Guardado"); await cargar(); render();
}
function nuevoEntreno(){
  if (!$("#eF").value) return toast("La fecha es obligatoria");
  guardar(sb.from("entrenamiento").insert({ fecha:$("#eF").value, hora:$("#eH").value||null, lugar:$("#eL").value||null, objetivo:$("#eO").value||null }), "Entreno guardado");
}
function nuevaTarea(){
  if (!$("#tN").value.trim()) return toast("Pon un nombre a la tarea");
  guardar(sb.from("tarea").insert({ nombre:$("#tN").value.trim(), parte:$("#tP").value, duracion:num("#tD"), intensidad:$("#tI").value }), "Tarea añadida");
}
function ponerTarea(eid, tid){
  if (!tid) return;
  const orden = D.tiene.filter(t=>t.entrenamiento_id===eid).length + 1;
  guardar(sb.from("tiene").insert({ entrenamiento_id:eid, tarea_id:+tid, orden }), "Tarea añadida al entreno");
}
function borrar(tabla, id){
  if (!confirm("¿Seguro? Se borrarán también sus registros asociados.")) return;
  guardar(sb.from(tabla).delete().eq("id", id), "Borrado");
}

/* =====================================================================
   LIGA — 26 jornadas con resultado editable + clasificación editable
   ===================================================================== */
const NUESTRO = () => D.equipo.find(e => e.es_nuestro);
const nomEq = id => D.equipo.find(e => e.id === id)?.nombre ?? "?";
let jorSel = null;
// Todos los partidos de liga con resultado: el nuestro (tabla partido) + los demás (partido_liga)
function partidosLiga(){
  const nos = NUESTRO(); const out = [];
  D.partido.filter(p => p.jornada).forEach(p => {
    const l = p.condicion === "visitante" ? p.equipo_id : nos?.id, v = p.condicion === "visitante" ? nos?.id : p.equipo_id;
    out.push({ jornada: p.jornada, local: l, visitante: v,
      gl: p.condicion === "visitante" ? p.goles_en_contra : p.goles_a_favor,
      gv: p.condicion === "visitante" ? p.goles_a_favor : p.goles_en_contra, nuestro: true, p });
  });
  D.partido_liga.forEach(m => out.push({ jornada: m.jornada, local: m.equipo_local_id, visitante: m.equipo_visitante_id, gl: m.goles_local, gv: m.goles_visitante, m }));
  return out;
}
// Clasificación tras la jornada J = clasificación de partida + resultados posteriores a su jornada_base
function clasificacion(J){
  const t = {};
  D.equipo.forEach(e => t[e.id] = { e, pts: e.puntos||0, pj: e.pj||0, pg: e.pg||0, pe: e.pe||0, pp: e.pp||0, gf: e.gf||0, gc: e.gc||0 });
  partidosLiga().filter(x => x.jornada <= J && x.gl != null && x.gv != null).forEach(x => {
    [[x.local, x.gl, x.gv], [x.visitante, x.gv, x.gl]].forEach(([id, a, b]) => {
      const r = t[id]; if (!r || x.jornada <= r.e.jornada_base) return;
      r.pj++; r.gf += a; r.gc += b;
      if (a > b) { r.pg++; r.pts += 3; } else if (a === b) { r.pe++; r.pts += 1; } else r.pp++;
    });
  });
  return Object.values(t).sort((a,b) => b.pts-a.pts || (b.gf-b.gc)-(a.gf-a.gc) || b.gf-a.gf || a.e.nombre.localeCompare(b.e.nombre));
}
function jornadaPorDefecto(){
  // La primera jornada (después de la de partida) a la que le faltan partidos o resultados
  const base = Math.max(0, ...D.equipo.map(e => e.jornada_base));
  for (let n = base + 1; n <= JORNADAS; n++) {
    const ms = partidosLiga().filter(x => x.jornada === n);
    if (ms.length < 6 || ms.some(x => x.gl == null || x.gv == null)) return n;
  }
  return JORNADAS;
}
function vLiga(){
  jorSel ??= jornadaPorDefecto();
  const J = jorSel, nos = NUESTRO(), nm = v => v ?? "";
  const nuestro = D.partido.find(p => p.jornada === J);
  const otros = D.partido_liga.filter(m => m.jornada === J);
  const huecos = Math.max(0, 6 - (nuestro ? 1 : 0) - otros.length);
  const rivales = D.equipo.filter(e => !e.es_nuestro).sort((a,b) => a.nombre.localeCompare(b.nombre));
  // En cada fila se puede elegir cualquier equipo, también el nuestro: la fila con el 5 Coruña es nuestro partido
  const todos = [...D.equipo].sort((a,b) => (b.es_nuestro - a.es_nuestro) || a.nombre.localeCompare(b.nombre));
  const opts = sel => `<option value="">— elegir —</option>` + todos.map(e => `<option value="${e.id}" ${e.id===sel?"selected":""}>${e.es_nuestro?"★ ":""}${esc(e.nombre)}</option>`).join("");
  const enJ = new Set(partidosLiga().filter(x => x.jornada === J).flatMap(x => [x.local, x.visitante]));
  const descansa = D.equipo.filter(e => !enJ.has(e.id));
  const cla = clasificacion(J);
  const base = Math.max(0, ...D.equipo.map(e => e.jornada_base));
  const fila = (m = {}, p = null) => {
    // m: partido de otros equipos (partido_liga) · p: nuestro partido (tabla partido)
    let l = m.equipo_local_id, v = m.equipo_visitante_id, gl = m.goles_local, gv = m.goles_visitante;
    if (p) { const loc = p.condicion !== "visitante";
      l = loc ? nos?.id : p.equipo_id; v = loc ? p.equipo_id : nos?.id;
      gl = loc ? p.goles_a_favor : p.goles_en_contra; gv = loc ? p.goles_en_contra : p.goles_a_favor; }
    return `<tr class="ml" data-pid="${p?.id ?? ""}" style="${p ? "background:var(--rojo-claro);font-weight:600" : ""}">
      <td><select data-c="equipo_local_id" style="min-width:170px;max-width:240px">${opts(l)}</select></td>
      <td class="n"><input type="number" min="0" data-c="goles_local" value="${nm(gl)}"></td>
      <td class="n">–</td>
      <td class="n"><input type="number" min="0" data-c="goles_visitante" value="${nm(gv)}"></td>
      <td><select data-c="equipo_visitante_id" style="min-width:170px;max-width:240px">${opts(v)}</select></td>
      <td style="white-space:nowrap">${p ? `<input type="date" data-c="fecha" value="${nm(p.fecha)}" title="Fecha de nuestro partido">
          <button class="btn small ghost" onclick="irRegistrar(${p.id})">Jugadores</button>` : ""}
        ${m.equipo_local_id || p ? `<button class="btn small ghost" onclick="quitarFila(${m.equipo_local_id ?? "null"},${m.equipo_visitante_id ?? "null"},${p?.id ?? "null"})" title="Quitar este partido">✕</button>` : ""}</td></tr>`;
  };
  const filaNuestro = nuestro ? fila({}, nuestro) : "";
  const filaOtro = m => fila(m);
  $("#app").innerHTML = `
  <div class="card">
    <div class="row" style="justify-content:space-between;align-items:center;margin-bottom:12px">
      <h2 style="margin:0">Jornada ${J}</h2>
      <div class="row" style="align-items:center">
        <button class="btn small ghost" ${J<=1?"disabled":""} onclick="jorSel=${J-1};render()">◀ Anterior</button>
        <select onchange="jorSel=+this.value;render()">${Array.from({length:JORNADAS},(_,i)=>`<option value="${i+1}" ${i+1===J?"selected":""}>Jornada ${i+1}</option>`).join("")}</select>
        <button class="btn small ghost" ${J>=JORNADAS?"disabled":""} onclick="jorSel=${J+1};render()">Siguiente ▶</button>
      </div>
    </div>
    <div class="scroll"><table>
      <tr><th>Local</th><th class="n">Goles</th><th class="n"></th><th class="n">Goles</th><th>Visitante</th><th></th></tr>
      ${filaNuestro}${otros.map(filaOtro).join("")}${Array.from({length: huecos}, () => fila()).join("")}
    </table></div>
    <p><b>Descansa:</b> ${descansa.length === 1 ? esc(descansa[0].nombre) : descansa.length === 0 ? "—" : `<span class="muted">faltan partidos por meter (${descansa.length} equipos sin partido)</span>`}</p>
    <p class="row" style="margin:0"><button class="btn" onclick="guardarJornadaLiga(${J})">Guardar jornada ${J}</button></p>
    <p class="muted">Nuestro partido va en rojo: puedes cambiar el rival, si jugamos en casa o fuera (pon ★ 5 Coruña a la izquierda o a la derecha), el resultado y la fecha.
      ${nuestro ? "" : "Esta jornada no tenemos partido: si jugamos, elige ★ 5 Coruña en una fila vacía. "}Pon los 6 partidos con su resultado y la clasificación se actualiza sola.</p>
  </div>
  <div class="card"><h2>Clasificación tras la jornada ${J}</h2>
    ${J < base ? `<p class="banner">La clasificación de partida es de la jornada ${base}. Para ver jornadas anteriores habría que meter sus resultados y poner la partida a 0.</p>` : ""}
    <div class="scroll"><table>
      <tr><th class="n">#</th><th>Equipo</th><th class="n">Pts</th><th class="n">PJ</th><th class="n">PG</th><th class="n">PE</th><th class="n">PP</th><th class="n">GF</th><th class="n">GC</th><th class="n">DG</th></tr>
      ${cla.map((r,i) => `<tr style="${r.e.es_nuestro?"background:var(--rojo-claro);font-weight:600":""}">
        <td class="n">${i+1}</td><td>${esc(r.e.nombre)}</td><td class="n"><b>${r.pts}</b></td><td class="n">${r.pj}</td><td class="n">${r.pg}</td><td class="n">${r.pe}</td><td class="n">${r.pp}</td>
        <td class="n">${r.gf}</td><td class="n">${r.gc}</td><td class="n">${r.gf-r.gc}</td></tr>`).join("")}
    </table></div>
    <details style="margin-top:14px"><summary style="cursor:pointer;color:var(--rojo);font-weight:600">Clasificación de partida (corregir a mano)</summary>
      <p class="muted">Son los números de cada equipo <b>hasta la jornada de partida</b>; los resultados de las jornadas siguientes se suman solos.
        Si vais a meter todos los resultados desde la jornada 1, pon la jornada de partida a 0 y los números a 0.</p>
      <div class="row" style="margin-bottom:8px"><label>Jornada de partida<input type="number" min="0" max="${JORNADAS}" id="jBase" value="${base}"></label></div>
      <div class="scroll"><table id="claT">
        <tr><th>Equipo</th><th class="n">Pts</th><th class="n">PJ</th><th class="n">PG</th><th class="n">PE</th><th class="n">PP</th><th class="n">GF</th><th class="n">GC</th><th></th></tr>
        ${D.equipo.slice().sort((a,b)=>b.puntos-a.puntos).map(c => `<tr data-id="${c.id}">
          <td><input data-c="nombre" value="${esc(c.nombre)}" style="min-width:220px"></td>
          ${["puntos","pj","pg","pe","pp","gf","gc"].map(k => `<td class="n"><input type="number" min="0" data-c="${k}" value="${nm(c[k])}"></td>`).join("")}
          <td><button class="btn small ghost" onclick="borrarEquipo(${c.id})">✕</button></td></tr>`).join("")}
      </table></div>
      <p class="row"><button class="btn" onclick="guardarClasificacion()">Guardar partida</button><button class="btn ghost" onclick="nuevoEquipo()">+ Añadir equipo</button></p>
    </details>
  </div>
  <div class="card"><h2>Nuestro calendario</h2>
    <div class="scroll"><table>
      <tr><th class="n">J</th><th>Fecha</th><th>Hora</th><th>Rival</th><th>Campo</th><th class="n">GF</th><th class="n">GC</th><th></th></tr>
      ${Array.from({length: JORNADAS}, (_, i) => i + 1).map(n => { const p = D.partido.find(x => x.jornada === n) || {};
        return `<tr data-j="${n}" data-id="${p.id ?? ""}">
          <td class="n"><b>${n}</b></td>
          <td><input type="date" data-c="fecha" value="${nm(p.fecha)}"></td>
          <td><input type="time" data-c="hora" value="${nm(p.hora?.slice(0,5))}"></td>
          <td><select data-c="equipo_id" style="min-width:200px"><option value="">Descansamos / sin fijar</option>${rivales.map(e => `<option value="${e.id}" ${e.id===p.equipo_id?"selected":""}>${esc(e.nombre)}</option>`).join("")}</select></td>
          <td><select data-c="condicion"><option value="local" ${p.condicion==="local"?"selected":""}>Local</option><option value="visitante" ${p.condicion==="visitante"?"selected":""}>Visitante</option></select></td>
          <td class="n"><input type="number" min="0" data-c="goles_a_favor" value="${nm(p.goles_a_favor)}"></td>
          <td class="n"><input type="number" min="0" data-c="goles_en_contra" value="${nm(p.goles_en_contra)}"></td>
          <td><button class="btn small" onclick="guardarJornada(${n})">Guardar</button>
              ${p.id ? `<button class="btn small ghost" onclick="irRegistrar(${p.id})">Jugadores</button>` : ""}</td></tr>`; }).join("")}
    </table></div>
  </div>`;
}
const valFila = tr => Object.fromEntries([...tr.querySelectorAll("[data-c]")].map(i => [i.dataset.c,
  i.type==="number" || i.dataset.c.endsWith("_id") ? (i.value===""?null:+i.value) : (i.value.trim()||null)]));
async function guardarJornadaLiga(J){
  const nos = NUESTRO()?.id, filas = [...document.querySelectorAll("tr.ml")].map(tr => ({ v: valFila(tr), pid: +tr.dataset.pid || null }))
    .filter(f => f.v.equipo_local_id || f.v.equipo_visitante_id);
  for (const f of filas) {
    if (!f.v.equipo_local_id || !f.v.equipo_visitante_id) return toast("En cada partido elige el equipo local y el visitante");
    if (f.v.equipo_local_id === f.v.equipo_visitante_id) return toast("Un equipo no puede jugar contra sí mismo");
  }
  const usados = filas.flatMap(f => [f.v.equipo_local_id, f.v.equipo_visitante_id]);
  if (new Set(usados).size !== usados.length) return toast("Un equipo aparece dos veces en la misma jornada");
  if (filas.some(f => f.pid && f.v.equipo_local_id !== nos && f.v.equipo_visitante_id !== nos)) return toast("Para quitar nuestro partido usa la ✕ de su fila");
  const err = r => { if (r.error) { toast(/duplicate|unique/i.test(r.error.message) ? "Ese partido (mismo local y visitante) ya está en otra jornada" : "No se pudo guardar: " + r.error.message); return true; } };
  // Nuestro partido → tabla PARTIDO
  for (const f of filas.filter(f => f.v.equipo_local_id === nos || f.v.equipo_visitante_id === nos)) {
    const { equipo_local_id: l, equipo_visitante_id: v, goles_local: gl, goles_visitante: gv } = f.v, loc = l === nos;
    const datos = { equipo_id: loc ? v : l, condicion: loc ? "local" : "visitante", goles_a_favor: loc ? gl : gv, goles_en_contra: loc ? gv : gl };
    if (loc) datos.lugar = "Novo Mesoiro";
    if (f.v.fecha) datos.fecha = f.v.fecha;
    if (f.pid) { if (err(await sb.from("partido").update(datos).eq("id", f.pid))) return; }
    else {
      const ant = D.partido.filter(p => p.jornada && p.jornada < J).sort((a,b) => b.jornada - a.jornada)[0];
      datos.fecha ??= ant ? new Date(new Date(ant.fecha + "T12:00").getTime() + 7 * 86400000 * (J - ant.jornada)).toISOString().slice(0,10) : new Date().toISOString().slice(0,10);
      if (err(await sb.from("partido").insert({ ...datos, jornada: J }))) return;
    }
  }
  // Los demás partidos (PARTIDO_LIGA: Equipo N:M Equipo) → se rehace la jornada entera
  const otros = filas.filter(f => f.v.equipo_local_id !== nos && f.v.equipo_visitante_id !== nos)
    .map(f => ({ jornada: J, equipo_local_id: f.v.equipo_local_id, equipo_visitante_id: f.v.equipo_visitante_id, goles_local: f.v.goles_local, goles_visitante: f.v.goles_visitante }));
  if (err(await sb.from("partido_liga").delete().eq("jornada", J))) return;
  if (otros.length && err(await sb.from("partido_liga").insert(otros))) return;
  toast(`Jornada ${J} guardada`); await cargar(); render();
}
function borrarPartidoLiga(l, v){
  if (!confirm("¿Quitar este partido de la jornada?")) return;
  guardar(sb.from("partido_liga").delete().eq("equipo_local_id", l).eq("equipo_visitante_id", v), "Partido quitado");
}
function quitarFila(l, v, pid){
  if (pid) {
    if (!confirm("¿Quitar nuestro partido de esta jornada? Se borrarán también los datos de los jugadores de ese partido (wellness, RPE, minutos, goles…).")) return;
    return guardar(sb.from("partido").delete().eq("id", pid), "Nuestro partido quitado");
  }
  borrarPartidoLiga(l, v);
}
async function guardarJornada(n){
  const tr = document.querySelector(`tr[data-j="${n}"]`), v = valFila(tr), id = +tr.dataset.id || null;
  if (!v.equipo_id || !v.fecha) {
    if (id && confirm(`¿Quitar nuestro partido de la jornada ${n}? Se borrarán también los datos de los jugadores de ese partido.`)) return guardar(sb.from("partido").delete().eq("id", id), "Jornada vaciada");
    return toast("Pon al menos la fecha y el rival");
  }
  v.lugar = v.condicion === "local" ? "Novo Mesoiro" : (D.partido.find(p=>p.id===id)?.lugar ?? null);
  guardar(id ? sb.from("partido").update(v).eq("id", id) : sb.from("partido").insert({ ...v, jornada: n }), `Jornada ${n} guardada`);
}
function irRegistrar(pid){ sesSel = "p" + pid; edTab = "corregir"; corrTab = "stats"; irA("edicion"); }
async function guardarClasificacion(){
  const jb = +$("#jBase").value || 0;
  for (const tr of document.querySelectorAll("#claT tr[data-id]")) {
    const v = valFila(tr);
    if (!v.nombre) return toast("Hay un equipo sin nombre");
    ["puntos","pj","pg","pe","pp"].forEach(k => v[k] ??= 0);
    v.jornada_base = jb;
    const { error } = await sb.from("equipo").update(v).eq("id", +tr.dataset.id);
    if (error) return toast("No se pudo guardar: " + error.message);
  }
  toast("Clasificación de partida guardada"); await cargar(); render();
}
function nuevoEquipo(){
  const n = prompt("Nombre del equipo"); if (!n?.trim()) return;
  guardar(sb.from("equipo").insert({ nombre: n.trim() }), "Equipo añadido");
}
function borrarEquipo(id){
  if (!confirm("¿Quitar este equipo de la liga?")) return;
  guardar(sb.from("equipo").delete().eq("id", id), "Equipo quitado (si tiene partidos, primero quita esos partidos)");
}

/* =====================================================================
   REGISTRAR SESIÓN — wellness pre, RPE, datos físicos y estadísticas
   ===================================================================== */
let sesSel = null;
/* Cada sección guarda solo sus columnas en la fila del jugador en esa sesión
   (JUEGA si es partido, ENTRENA si es entreno). La casilla "Jugó/Asistió" es la fila. */
const SECCIONES = {
  wpre:    { titulo: "Wellness pre (partidos y entrenos)", soloPartidos: false,
             ayuda: "Antes de la sesión. Cansancio 1 nada – 10 agotado · Dolor muscular 1 mucho – 5 nada · Fatiga 1 muy cansado – 5 fresco.",
             campos: [["cansancio","Cansancio",1,10],["dolor_muscular","Dolor muscular",1,5],["fatiga","Fatiga",1,5]],
             media: r => bienPre(r), mediaTxt: "Bienestar medio" },
  rpe:     { titulo: "RPE (partidos y entrenos)", soloPartidos: false,
             ayuda: "Esfuerzo percibido después de la sesión, de 1 (muy suave) a 10 (máximo). Con los minutos de «Datos físicos» se calcula la carga UA.",
             campos: [["esfuerzo_percibido","RPE",1,10]], ua: true,
             media: r => r.esfuerzo_percibido, mediaTxt: "RPE medio" },
  fisicos: { titulo: "Datos físicos", soloPartidos: false,
             ayuda: "Minutos jugados (o de entreno) y número de sprints de cada jugador.",
             campos: [["minutos","Minutos",0,200],["sprints","Nº de sprints",0,200]], ua: true,
             media: r => r.minutos, mediaTxt: "Minutos de media" },
  stats:   { titulo: "Goles y tarjetas", soloPartidos: true,
             ayuda: "Goles, tarjetas amarillas y tarjetas rojas de cada jugador en el partido.",
             campos: [["goles","Goles",0,20],["tarjetas_amarillas","T. amarillas",0,2],["tarjetas_rojas","T. rojas",0,1]],
             media: r => r.goles, mediaTxt: "Goles del equipo", suma: true },
};
function vSeccion(clave){
  const S = SECCIONES[clave];
  const hoy = new Date().toISOString().slice(0,10);
  const ss = sesiones().filter(s => !S.soloPartidos || s.tipo === "p");
  if (!sesSel || !ss.some(s => s.tipo + s.id === sesSel)) { const s0 = ss.find(s => s.fecha <= hoy) || ss[0]; sesSel = s0 ? s0.tipo + s0.id : null; }
  if (!sesSel) { $("#app").innerHTML = `<div class="card"><h2>${S.titulo}</h2><p class="muted">Primero crea un partido o un entreno.</p></div>`; return; }
  const tipo = sesSel[0], sid = +sesSel.slice(1), col = colSesion(tipo), lista = tipo === "p" ? D.juega : D.entrena;
  const verbo = tipo === "p" ? "Jugó" : "Asistió";
  const fila = jid => lista.find(x => x.jugador_id === jid && x[col] === sid);
  const sesTxt = s => `${fmtF(s.fecha)} · ${s.tipo==="p" ? "J" + (D.partido.find(x=>x.id===s.id)?.jornada ?? "?") + " " : "Entreno · "}${esc(s.txt)}`;
  // Histórico: una fila por sesión con la media del equipo
  const hist = sesiones().filter(s => !S.soloPartidos || s.tipo === "p").map(s => {
    const c = colSesion(s.tipo), rs = (s.tipo === "p" ? D.juega : D.entrena).filter(x => x[c] === s.id && S.campos.some(([k]) => x[k] != null));
    const vals = rs.map(S.media).filter(v => v != null);
    return { s, n: rs.length, v: vals.length ? (S.suma ? vals.reduce((a,b)=>a+b,0) : Math.round(vals.reduce((a,b)=>a+b,0) / vals.length * 10) / 10) : null };
  }).filter(h => h.n);
  $("#app").innerHTML = `
  <div class="card"><h2>${S.titulo}</h2>
    <div class="row">
      <label>Sesión<select onchange="sesSel=this.value;render()">
        ${ss.map(s => `<option value="${s.tipo}${s.id}" ${sesSel===s.tipo+s.id?"selected":""}>${s.tipo==="p"?"⚽ ":"🏃 "}${sesTxt(s)}</option>`).join("")}
      </select></label>
      <button class="btn" onclick="guardarSeccion('${clave}')">Guardar</button>
    </div>
    <p class="muted">${S.ayuda} Marca <b>${verbo}</b> en quien participó (se marca solo al escribir).</p>
  </div>
  <div class="card scroll"><table>
    <tr><th class="n">${verbo}</th><th>Jugador</th>${S.campos.map(([,t,a,b]) => `<th class="n">${t} <span class="muted">(${a}-${b})</span></th>`).join("")}${S.ua ? `<th class="n">Carga UA</th>` : ""}</tr>
    ${D.jugador.map(j => { const f = fila(j.id) || {};
      return `<tr oninput="if(event.target.dataset.k)this.querySelector('.jugo').checked=true">
        <td class="n"><input type="checkbox" class="jugo" data-j="${j.id}" ${fila(j.id)?"checked":""} style="width:20px;height:20px;accent-color:var(--rojo)"></td>
        <td><span class="dor">${j.dorsal??""}</span>${esc(nombre(j))}</td>
        ${S.campos.map(([k,,a,b]) => `<td class="n"><input type="number" data-k="${k}" data-j="${j.id}" min="${a}" max="${b}" value="${f[k] ?? ""}"></td>`).join("")}
        ${S.ua ? `<td class="n"><b>${f.esfuerzo_percibido && f.minutos != null ? f.esfuerzo_percibido * f.minutos : "–"}</b></td>` : ""}</tr>`; }).join("")}
  </table></div>
  <div class="card scroll"><h2>Histórico</h2>
    ${hist.length ? `<table><tr><th>Sesión</th><th class="n">Jugadores con datos</th><th class="n">${S.mediaTxt}</th></tr>
      ${hist.map(h => `<tr style="cursor:pointer" onclick="sesSel='${h.s.tipo}${h.s.id}';render();scrollTo(0,0)"><td>${h.s.tipo==="p"?"⚽ ":"🏃 "}${sesTxt(h.s)}</td><td class="n">${h.n}</td><td class="n"><b>${h.v ?? "–"}${clave==="wpre" && h.v!=null ? " %" : ""}</b></td></tr>`).join("")}</table>`
      : `<p class="muted">Todavía no hay datos de ${S.titulo.toLowerCase()}. Elige una sesión arriba y rellénala.</p>`}
  </div>`;
}
async function guardarSeccion(clave){
  const S = SECCIONES[clave], tipo = sesSel[0], sid = +sesSel.slice(1), col = colSesion(tipo);
  const part = tipo === "p" ? "juega" : "entrena", lista = tipo === "p" ? D.juega : D.entrena;
  const T = TABLA_DATO[clave];
  const val = {};
  document.querySelectorAll("#app input[data-k]").forEach(i => { (val[i.dataset.j] ??= {})[i.dataset.k] = i.value === "" ? null : +i.value; });
  const marcados = [...document.querySelectorAll("#app .jugo:checked")].map(c => +c.dataset.j);
  for (const jid of marcados) for (const [k,t,a,b] of S.campos) { const v = val[jid]?.[k]; if (v != null && (v < a || v > b)) return toast(`${t}: tiene que estar entre ${a} y ${b}`); }
  const datos = jid => Object.fromEntries(S.campos.map(([k]) => [k, val[jid]?.[k] ?? (clave === "stats" ? 0 : null)]));
  const err = r => { if (r.error) { console.error(r.error); toast("No se pudo guardar: " + r.error.message); return true; } };
  let r;
  if (clave === "stats") {
    // Goles y tarjetas van en JUEGA
    if (marcados.length && err(await sb.from("juega").upsert(marcados.map(j => ({ jugador_id: j, partido_id: sid, ...datos(j) })), { onConflict: "jugador_id,partido_id" }))) return;
  } else {
    // 1) Participación: queda marcado como "Jugó/Asistió" (sin tocar sus goles)
    if (marcados.length && err(await sb.from(part).upsert(marcados.map(j => ({ jugador_id: j, [col]: sid })), { onConflict: `jugador_id,${col}`, ignoreDuplicates: true }))) return;
    // 2) El dato es una entidad propia unida a la sesión por CONLLEVA
    const vista = D[tipo === "p" ? T.vp : T.ve];
    for (const jid of marcados) {
      const d = datos(jid), hay = S.campos.some(([k]) => d[k] != null), ya = vista.find(x => x.jugador_id === jid && x[col] === sid);
      if (ya && hay) { if (err(await sb.from(T.ent).update(d).eq("id", ya._id))) return; }
      else if (ya && !hay) { if (err(await sb.from(T.ent).delete().eq("id", ya._id))) return; }
      else if (hay) {
        r = await sb.from(T.ent).insert({ jugador_id: jid, ...d }).select("id").single(); if (err(r)) return;
        if (err(await sb.from(T[tipo]).insert({ [T.fk]: r.data.id, [col]: sid }))) return;
      }
    }
  }
  // 3) Los desmarcados que estaban: ya no participaron en esta sesión
  const quitar = lista.filter(x => x[col] === sid && !marcados.includes(x.jugador_id)).map(x => x.jugador_id);
  if (quitar.length) {
    if (!confirm(`Has desmarcado a ${quitar.length} jugador(es). Se quitarán de esta sesión con todos sus datos (wellness pre, RPE, físicos${tipo==="p"?", goles y tarjetas":""}). ¿Seguir?`)) { await cargar(); return render(); }
    if (err(await sb.from(part).delete().eq(col, sid).in("jugador_id", quitar))) return;
    for (const k of ["wpre","rpe","fisicos"]) { const U = TABLA_DATO[k];
      const ids = D[tipo === "p" ? U.vp : U.ve].filter(x => x[col] === sid && quitar.includes(x.jugador_id)).map(x => x._id);
      if (ids.length && err(await sb.from(U.ent).delete().in("id", ids))) return; }
  }
  toast(`${S.titulo.split(" (")[0]} guardado`); await cargar(); render();
}

/* =====================================================================
   WELLNESS DIARIO
   ===================================================================== */
let diaSel = null;
function vDiario(){
  diaSel ??= new Date().toISOString().slice(0,10);
  const campos = [["fatiga","Fatiga"],["calidad_sueno","Sueño"],["dolor_muscular","Dolor"],["estres","Estrés"],["estado_animo","Ánimo"]];
  $("#app").innerHTML = `${candado()}
  <div class="card"><div class="row">
    <label>Día<input type="date" value="${diaSel}" onchange="diaSel=this.value;render()"></label>
    <button class="btn acc" ${puedeEditar()?"":"disabled"} onclick="guardarDiario()">Guardar día</button></div>
    <p class="muted">Escala 1-5, siempre 5 = mejor: fatiga (5 fresco), sueño (5 muy bueno), dolor (5 nada), estrés (5 nada), ánimo (5 muy bueno).</p></div>
  <div class="card scroll"><table>
    <tr><th>Jugador</th>${campos.map(c=>`<th class="n">${c[1]}</th>`).join("")}</tr>
    ${D.jugador.map(j => { const w = D.wellness_diario.find(x=>x.jugador_id===j.id && x.fecha===diaSel) || {};
      return `<tr><td><span class="dor">${j.dorsal??""}</span>${esc(nombre(j))}</td>${campos.map(([k])=>`<td class="n"><input type="number" min="1" max="5" data-j="${j.id}" data-k="${k}" value="${w[k]??""}"></td>`).join("")}</tr>`;
    }).join("")}
  </table></div>`;
}
async function guardarDiario(){
  const val = {};
  document.querySelectorAll("#app input[data-k]").forEach(i => { (val[i.dataset.j] ??= {})[i.dataset.k] = i.value===""?null:+i.value; });
  const filas = Object.entries(val).filter(([,x]) => Object.values(x).every(v=>v!=null)).map(([jid,x]) => ({ jugador_id:+jid, fecha:diaSel, ...x }));
  let r = await sb.from("wellness_diario").delete().eq("fecha", diaSel);
  if (!r.error && filas.length) r = await sb.from("wellness_diario").insert(filas);
  if (r.error) return toast("No se pudo guardar: " + r.error.message);
  toast(`Guardado (${filas.length} jugadores)`); await cargar(); render();
}

/* =====================================================================
   JUGADORES
   ===================================================================== */
function vJugadores(){
  const ed = puedeEditar() ? "" : "disabled";
  // PJ = partidos en los que el jugador está marcado como "Jugó" (filas de JUEGA)
  const tot = jid => D.juega.filter(g => g.jugador_id === jid).reduce((a,g) => ({ pj:a.pj+1, min:a.min+(g.minutos||0), g:a.g+(g.goles||0), ta:a.ta+(g.tarjetas_amarillas||0), tr:a.tr+(g.tarjetas_rojas||0) }), { pj:0, min:0, g:0, ta:0, tr:0 });
  const ent = jid => D.entrena.filter(x => x.jugador_id === jid).length;
  $("#app").innerHTML = `${candado()}${cardAccesos()}
  <div class="card"><h2>Añadir jugador</h2><div class="row">
    <label>Nombre<input id="jN"></label><label>Apellidos<input id="jA"></label>
    <label>Dorsal<input type="number" id="jD" min="1" max="99"></label>
    <label>Posición<select id="jP">${POSICIONES.map(p=>`<option>${p}</option>`).join("")}</select></label>
    <label>Edad<input type="number" id="jE" min="5" max="60"></label>
    <button class="btn" ${ed} onclick="nuevoJugador()">Guardar</button></div></div>
  <div class="card scroll"><h2>Plantilla y estadísticas</h2><table>
    <tr><th class="n">Dorsal</th><th>Nombre</th><th>Apellidos</th><th>Posición</th><th class="n">Edad</th>
        <th class="n">PJ</th><th class="n">Minutos</th><th class="n">Goles</th><th class="n">T. amarillas</th><th class="n">T. rojas</th><th class="n">Entrenos</th><th></th></tr>
    ${D.jugador.map(j => { const t = tot(j.id); return `<tr data-jid="${j.id}">
      <td class="n"><input type="number" data-c="dorsal" min="1" max="99" value="${j.dorsal??""}" style="width:56px;font-weight:700;color:var(--rojo)"></td>
      <td><input data-c="nombre" value="${esc(j.nombre)}" style="width:110px"></td>
      <td><input data-c="apellidos" value="${esc(j.apellidos)}" style="width:160px"></td>
      <td><select data-c="posicion">${POSICIONES.map(p=>`<option ${p===j.posicion?"selected":""}>${p}</option>`).join("")}</select></td>
      <td class="n"><input type="number" data-c="edad" min="5" max="60" value="${j.edad??""}" style="width:56px"></td>
      <td class="n"><b>${t.pj}</b></td><td class="n">${t.min}</td><td class="n">${t.g}</td>
      <td class="n">${t.ta ? `<span class="pill y">${t.ta}</span>` : 0}</td><td class="n">${t.tr ? `<span class="pill r">${t.tr}</span>` : 0}</td>
      <td class="n">${ent(j.id)}</td>
      <td style="white-space:nowrap"><button class="btn small" ${ed} onclick="guardarJugador(${j.id})">Guardar</button>
        <button class="btn small ghost" ${ed} onclick="borrar('jugador',${j.id})">Borrar</button></td></tr>`; }).join("")}
  </table>
  <p class="muted">PJ cuenta los partidos en los que el jugador está marcado como <b>Jugó</b> en «Goles y tarjetas». Todo se recalcula al guardar.</p></div>`;
}
function guardarJugador(id){
  const v = valFila(document.querySelector(`tr[data-jid="${id}"]`));
  if (!v.nombre || !v.apellidos) return toast("Nombre y apellidos son obligatorios");
  guardar(sb.from("jugador").update(v).eq("id", id), "Jugador actualizado");
}
function nuevoJugador(){
  if (!$("#jN").value.trim() || !$("#jA").value.trim()) return toast("Nombre y apellidos son obligatorios");
  guardar(sb.from("jugador").insert({ nombre:$("#jN").value.trim(), apellidos:$("#jA").value.trim(), dorsal:num("#jD"), posicion:$("#jP").value, edad:num("#jE") }), "Jugador añadido");
}

/* =====================================================================
   CUENTAS Y FOTOS — cada jugador tiene su usuario y contraseña; el entrenador el suyo.
   Las fotos están en un almacén privado de Supabase: solo se ven con sesión iniciada.
   ===================================================================== */
async function cargarFotos(){
  D.fotos = {}; D.fotoEquipo = null; D.galeria = []; D.galeriaPaths = [];
  if (!user) return;
  const paths = [...D.jugador.map(j => j.foto), ...D.equipo.map(e => e.escudo), ...(D.cuerpo_tecnico || []).map(c => c.foto)].filter(Boolean);
  const eq = await sb.storage.from("fotos").list("", { search: "equipo" });
  const fe = (eq.data || []).find(f => f.name.startsWith("equipo"));
  if (fe) paths.push(fe.name);
  const gal = ((await sb.storage.from("fotos").list("presentacion", { sortBy: { column: "name", order: "asc" } })).data || []).filter(f => f.name.endsWith(".jpg")).map(f => "presentacion/" + f.name);
  paths.push(...gal);
  if (!paths.length) return;
  const r = await sb.storage.from("fotos").createSignedUrls(paths, 3600);
  (r.data || []).forEach(x => { if (x.signedUrl) D.fotos[x.path] = x.signedUrl; });
  if (fe) D.fotoEquipo = D.fotos[fe.name] || null;
  D.galeriaPaths = gal.filter(p => D.fotos[p]);
  D.galeria = [...(D.fotoEquipo ? [[D.fotoEquipo, "Infantil A 26/27"]] : []), ...D.galeriaPaths.map(p => [D.fotos[p], "5 Coruña FS"])];
}
const avatar = (j, cls = "mavatar") => D.fotos?.[j.foto] ? `<img class="${cls} foto" src="${D.fotos[j.foto]}" alt="Foto de ${esc(j.nombre)}">` : `<span class="${cls}">${esc(j.dorsal ?? siglas(nombre(j)))}</span>`;

async function cambiarClave(){
  const a = $("#zc1").value, b = $("#zc2").value;
  if (a.length < 8) return toast("Mínimo 8 caracteres");
  if (a !== b) return toast("Las dos contraseñas no coinciden");
  const { error } = await sb.auth.updateUser({ password: a });
  if (error) return toast("No se pudo cambiar: " + error.message);
  $("#zc1").value = $("#zc2").value = ""; toast("Contraseña cambiada");
}

// Contraseña provisional fácil de dictar (sin letras que se confunden)
function clavePro(){
  const L = "abcdefghjkmnpqrstuvwxyz", N = "23456789", r = n => crypto.getRandomValues(new Uint32Array(n));
  return [...r(5)].map(x => L[x % L.length]).join("") + [...r(3)].map(x => N[x % N.length]).join("");
}
const usuarioSug = j => (j.nombre.split(" ")[0] + (j.dorsal ?? j.id)).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

function cardAccesos(){
  if (!esEntrenador()) return "";
  return `<div class="card"><h2>Accesos y fotos de los jugadores</h2>
    <p class="muted">Elige el usuario y la contraseña de cada jugador (si dejas la contraseña vacía, la app inventa una). Dáselos en persona: al entrar, la puede cambiar en <b>Mi zona → Perfil</b>. Las fotos solo se ven con sesión iniciada.</p>
    <div class="scroll"><table class="accesos">
      <tr><th>Foto</th><th>Jugador</th><th>Usuario</th><th>Contraseña</th><th>Estado</th><th></th></tr>
      ${D.jugador.map(j => { const p = D.perfiles.find(x => x.jugador_id === j.id); return `<tr>
        <td><label class="subefoto" title="Cambiar foto">${avatar(j, "avj")}<input type="file" accept="image/*" hidden onchange="subirFoto(${j.id}, this.files[0])"></label></td>
        <td><span class="dor">${j.dorsal ?? ""}</span>${esc(nombre(j))}</td>
        <td><input id="usr${j.id}" value="${esc(p?.usuario || usuarioSug(j))}" style="width:140px" autocapitalize="none" aria-label="Usuario de ${esc(j.nombre)}"></td>
        <td><span class="clave"><input id="pwd${j.id}" type="password" placeholder="${p ? "Nueva (opcional)" : "Mín. 8 caracteres"}" style="width:150px" autocomplete="new-password" aria-label="Contraseña de ${esc(j.nombre)}">${ojo()}</span></td>
        <td>${p ? `<span class="pill g">Con acceso</span>` : `<span class="pill x">Sin acceso</span>`}</td>
        <td style="white-space:nowrap"><button class="btn small" onclick="darAcceso(${j.id})">${p ? "Guardar cambios" : "Crear acceso"}</button>
          ${p ? `<button class="btn small ghost" onclick="quitarAcceso(${j.id})">Quitar</button>` : ""}</td></tr>`; }).join("")}
    </table></div>
    <div class="row" style="margin-top:14px;align-items:center"><b>Foto del equipo</b>
      <label class="btn ghost small" style="cursor:pointer">${D.fotoEquipo ? "Cambiar foto" : "Subir foto"}<input type="file" accept="image/*" hidden onchange="subirFoto(null, this.files[0])"></label>
      ${D.fotoEquipo ? `<img src="${D.fotoEquipo}" alt="Foto del equipo" style="height:60px;border-radius:8px">` : `<span class="muted">Sale arriba en el inicio de la app de cada jugador.</span>`}</div></div>`;
}
async function darAcceso(jid){
  const usuario = $("#usr" + jid).value.trim().toLowerCase(), escrita = $("#pwd" + jid).value.trim();
  const p = D.perfiles.find(x => x.jugador_id === jid);
  if (escrita && escrita.length < 8) return toast("La contraseña tiene que tener al menos 8 caracteres");
  const password = escrita || (p ? null : clavePro());
  const { data, error } = await sb.functions.invoke("gestionar-acceso", { body: { jugador_id: jid, usuario, password } });
  const msg = data?.error || (error && (await error.context?.json?.().catch(() => null))?.error) || error?.message;
  if (msg || !data?.ok) return toast("No se pudo: " + (msg || "error"));
  const j = D.jugador.find(x => x.id === jid);
  $("#credDlg .cnom").textContent = nombre(j); $("#credDlg .cusr").textContent = data.usuario; ponerClaveDlg(password);
  credDlg.showModal(); await cargar(); render();
}
async function quitarAcceso(jid){
  if (!confirm("¿Quitar el acceso a este jugador? No podrá entrar hasta que le crees uno nuevo. Sus datos no se borran.")) return;
  const { data, error } = await sb.functions.invoke("gestionar-acceso", { body: { accion: "quitar", jugador_id: jid } });
  if (error || !data?.ok) return toast("No se pudo quitar el acceso");
  toast("Acceso quitado"); await cargar(); render();
}
// Reduce la foto en el navegador (máx. 1200 px, JPEG) antes de subirla
function reducir(file, max, tipo = "image/jpeg"){
  return new Promise((ok, ko) => { const img = new Image(); img.onload = () => {
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => b ? ok(b) : ko(new Error("No se pudo leer la foto")), tipo, .82); URL.revokeObjectURL(img.src); };
    img.onerror = () => ko(new Error("Ese archivo no es una foto válida")); img.src = URL.createObjectURL(file); });
}
async function subirFoto(jid, file){
  if (!file) return;
  try {
    const blob = await reducir(file, jid ? 600 : 1400);
    const path = jid ? `jugadores/${jid}-${Date.now()}.jpg` : "equipo.jpg";
    const r = await sb.storage.from("fotos").upload(path, blob, { contentType: "image/jpeg", upsert: true });
    if (r.error) throw r.error;
    if (jid) { const ant = D.jugador.find(x => x.id === jid)?.foto;
      const u = await sb.from("jugador").update({ foto: path }).eq("id", jid); if (u.error) throw u.error;
      if (ant) await sb.storage.from("fotos").remove([ant]); }
    toast("Foto guardada"); await cargar(); render();
  } catch (e) { toast("No se pudo subir: " + e.message); }
}

/* =====================================================================
   PRESENTACIÓN — primera pestaña: qué es Quinto Dato y qué puede hacer cada perfil
   ===================================================================== */
const REPO_URL = "https://github.com/AlexandreFerreira-bot/APP-5C";
let hayVideo = null;
async function comprobarVideo(){
  if (hayVideo !== null) return;
  try { hayVideo = (await fetch("video/presentacion.mp4", { method: "HEAD" })).ok; } catch { hayVideo = false; }
  if (tab === "presentacion") render();
}
const FUNC_ENT = [
  ["Planificar", "Ve el estado de cada jugador (wellness, RPE, minutos) y monta el entreno con tareas recomendadas según el objetivo."],
  ["Liga y clasificación", "Mete los resultados de las 26 jornadas y la clasificación se calcula sola."],
  ["Partidos y entrenos", "Crea las sesiones, sus tareas y quién participa."],
  ["Wellness, RPE y datos físicos", "Registra o revisa los datos de cada jugador en cada partido y entreno."],
  ["Mensajes", "Lee lo que te escriben los jugadores."],
  ["Jugadores", "Plantilla, estadísticas, fotos y los accesos de cada jugador."]];
const FUNC_JUG = [
  ["Inicio", "Tu carga de los últimos 7 días, el próximo partido y tu último registro."],
  ["Wellness y RPE", "Cuentas cómo te encuentras cada día y cuánto te costó cada sesión, en segundos."],
  ["Temporada", "Tus partidos, goles, tarjetas, minutos y asistencia a entrenos."],
  ["Progreso", "Gráficas de tu carga y de tu wellness, con todo tu historial."],
  ["Mensajes", "Escribes al entrenador, por ejemplo si te has hecho daño."],
  ["Perfil", "Tus datos y el cambio de contraseña."]];
const PASOS = [["El jugador rellena", "Wellness por la mañana y RPE después de entrenar o jugar, desde su móvil."],
  ["Se guarda en la base de datos", "Todo queda en Supabase, con acceso solo para quien tiene cuenta."],
  ["El entrenador lo ve", "Cada jugador sale con su semáforo de disponibilidad y su carga."],
  ["Se planifica", "El siguiente entreno se ajusta a cómo está el equipo."]];
function vPresentacion(){
  comprobarVideo();
  const galeria = [["img/pabellon.jpg", "Partido en el pabellón"], ["img/sede.jpg", "La Pizarra, la sede del club"], ...(D.galeria || [])];
  const ent = esEntrenador();
  $("#app").innerHTML = `
  <section class="pr-hero">
    <img src="img/logo-blanco.png" alt="" class="pr-logo">
    <div><h2>5C Performance App</h2>
      <p>La app del Infantil A del 5 Coruña Fútbol Sala para planificar entrenos y partidos con los datos de cada jugador: cómo se encuentra, cuánto se esfuerza y cuánto juega.</p>
      <button class="btn pr-cta" onclick="irA('${esJugador() ? "zona" : "planificar"}')">${esJugador() ? "Ir a mi zona" : "Empezar a planificar"}</button></div>
  </section>

  <section class="pr-video card">
    ${hayVideo ? `<video controls preload="metadata" poster="img/pabellon.jpg" src="video/presentacion.mp4"></video>`
      : `<div class="pr-novideo"><img src="img/escudo-5c.png" alt=""><div><h3>Vídeo de presentación</h3><p class="muted">${hayVideo === null ? "Comprobando…" : "Aquí irá el vídeo que explica la app. Todavía no está subido."}</p></div></div>`}
  </section>

  <section class="card"><h2>Cómo funciona</h2>
    <ol class="pr-pasos">${PASOS.map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join("")}</ol></section>

  <section class="pr-dos">
    <div class="card ${ent ? "pr-tuyo" : ""}"><h2>Entrenador</h2>${ent ? `<p class="pr-eres">Este es tu perfil</p>` : ""}
      ${FUNC_ENT.map(([t, d]) => `<p class="pr-f"><b>${t}</b>${d}</p>`).join("")}</div>
    <div class="card ${esJugador() ? "pr-tuyo" : ""}"><h2>Jugador</h2>${esJugador() ? `<p class="pr-eres">Este es tu perfil</p>` : ""}
      ${FUNC_JUG.map(([t, d]) => `<p class="pr-f"><b>${t}</b>${d}</p>`).join("")}</div>
  </section>

  <section class="card"><h2>El club</h2>
    <div class="pr-gal">${galeria.map(([src, alt]) => `<figure><img src="${src}" alt="${esc(alt)}" loading="lazy"><figcaption>${esc(alt)}</figcaption></figure>`).join("")}</div>
    ${ent ? `<p class="row" style="margin-top:12px;align-items:center"><label class="btn ghost small" style="cursor:pointer">Añadir foto a la presentación<input type="file" accept="image/*" hidden onchange="subirFotoGaleria(this.files[0])"></label>
      <span class="muted">Se guardan en privado: solo las ve quien entra con su cuenta.</span></p>` : ""}</section>

  <section class="card pr-cred"><h2>Quién la ha hecho</h2>
    <p>Proyecto de la asignatura <b>Tecnología en la Actividad Física y el Deporte</b> (CAFyD, Universidade da Coruña) para el 5 Coruña Fútbol Sala.</p>
    <p class="muted">Hecha con Claude. El código está en <a href="${REPO_URL}" target="_blank" rel="noopener">GitHub</a>, la web se publica con GitHub Pages y los datos se guardan en Supabase.</p></section>`;
}
async function subirFotoGaleria(file){
  if (!file) return;
  try { const blob = await reducir(file, 1400);
    const r = await sb.storage.from("fotos").upload(`presentacion/${Date.now()}.jpg`, blob, { contentType: "image/jpeg" });
    if (r.error) throw r.error; toast("Foto añadida"); await cargar(); render();
  } catch (e) { toast("No se pudo subir: " + e.message); }
}
