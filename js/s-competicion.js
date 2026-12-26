/* =====================================================================
   COMPETICIÓN — clasificación, resultados, goleadores y nuestro equipo
   ===================================================================== */
let compTab = "clasificacion", compJ = null;
function ultimaJornadaJugada(){ return Math.max(0, ...partidosLiga().filter(x => x.gl != null && x.gv != null).map(x => x.jornada)); }
function formaEquipo(id, n = 5){
  return partidosLiga().filter(x => (x.local === id || x.visitante === id) && x.gl != null && x.gv != null).sort((a, b) => b.jornada - a.jornada).slice(0, n).reverse()
    .map(x => { const loc = x.local === id, a = loc ? x.gl : x.gv, b = loc ? x.gv : x.gl; return a > b ? "v" : a < b ? "d" : "e"; });
}
function vCompeticion(){
  const J = ultimaJornadaJugada();
  $("#app").className = "fondo-arena";
  const cuerpo = { clasificacion: cClasificacion, resultados: cResultados, goleadores: cGoleadores, equipo: cEquipo, otros: cOtros }[compTab](J);
  $("#app").innerHTML = `${cabApartado("Competición", compTab === "otros" ? "Cadetes, selección coruñesa y selección gallega" : `Preferente Futgal · Grupo 1 · Jornada ${J} de ${JORNADAS}`, esEntrenador() && compTab !== "otros" ? `<button class="btn ghost small claro" onclick="edTab='liga';irA('edicion')">Meter resultados</button>` : "")}
    ${subtabs([["clasificacion", "Clasificación"], ["resultados", "Resultados"], ["goleadores", "Goleadores"], ["equipo", "Nuestro equipo"], ["otros", "Otros partidos y entrenos"]], compTab, "compIr")}
    ${cuerpo}`;
  if (compTab === "equipo") graficosEquipo();
}
function compIr(k){ compTab = k; render(); }

const ZONA_F4 = 2, ZONA_DESC = 3; // 2 primeros a la F4 del Campeonato Gallego · 3 últimos descienden
function cClasificacion(J){
  const cl = clasificacion(J), lider = cl[0];
  return `<section class="card arena">
    <div class="podio">${cl.slice(0, 3).map((r, i) => `<div class="pod p${i + 1} ${r.e.es_nuestro ? "nos" : ""}">${escudo(r.e, i ? 48 : 64)}<b>${esc(r.e.nombre)}</b><span>${r.pts} pts</span><em>${i + 1}º</em></div>`).join("")}</div>
    <div class="scroll"><table class="clas">
      <thead><tr><th>#</th><th>Equipo</th><th class="n">PJ</th><th class="n">G</th><th class="n">E</th><th class="n">P</th><th class="n">GF</th><th class="n">GC</th><th class="n">DG</th><th class="n">Pts</th><th>Últimos</th></tr></thead>
      <tbody>${cl.map((r, i) => `<tr class="${r.e.es_nuestro ? "nos" : ""} ${i < ZONA_F4 ? "z1" : ""} ${i >= cl.length - ZONA_DESC ? "zd" : ""}">
        <td class="pos" title="${i < ZONA_F4 ? "Clasifica a la F4 del Campeonato Gallego" : i >= cl.length - ZONA_DESC ? "Descenso" : ""}">${i + 1}</td><td><span class="eqc">${escudo(r.e, 26)}<b>${esc(r.e.nombre)}</b></span></td>
        <td class="n">${r.pj}</td><td class="n">${r.pg}</td><td class="n">${r.pe}</td><td class="n">${r.pp}</td><td class="n">${r.gf}</td><td class="n">${r.gc}</td><td class="n">${r.gf - r.gc > 0 ? "+" : ""}${r.gf - r.gc}</td>
        <td class="n pts">${r.pts}</td><td><span class="forma5">${formaEquipo(r.e.id).map(f => `<i class="${f}" title="${f === "v" ? "Victoria" : f === "d" ? "Derrota" : "Empate"}">${f === "v" ? "G" : f === "d" ? "P" : "E"}</i>`).join("")}</span></td></tr>`).join("")}</tbody></table></div>
    <div class="zleyenda"><span class="lf4"><i></i>1º y 2º: clasifican a la F4 del Campeonato Gallego</span><span class="ldes"><i></i>3 últimos: descienden</span></div>
    <div class="pts-bar">${cl.map(r => `<div class="${r.e.es_nuestro ? "nos" : ""}" title="${esc(r.e.nombre)}: ${r.pts} pts"><i style="height:${lider?.pts ? r.pts / lider.pts * 100 : 0}%"></i><span>${esc(siglas(r.e.nombre))}</span></div>`).join("")}</div>
  </section>`;
}
function cResultados(J){
  if (compJ == null) compJ = Math.max(1, J);
  const ms = partidosLiga().filter(x => x.jornada === compJ);
  const descansa = D.equipo.filter(e => !ms.some(m => m.local === e.id || m.visitante === e.id));
  return `<section class="card arena"><div class="jornadas">${Array.from({ length: JORNADAS }, (_, i) => i + 1).map(n => { const jugada = partidosLiga().some(x => x.jornada === n && x.gl != null);
      return `<button class="${n === compJ ? "on" : ""} ${jugada ? "jug" : ""}" onclick="compJ=${n};render()">${n}</button>`; }).join("")}</div>
    <h3 class="jt">Jornada ${compJ}</h3>
    <div class="partidos">${ms.map(m => { const L = equipoDe(m.local), V = equipoDe(m.visitante), jug = m.gl != null && m.gv != null;
      return `<div class="mp ${m.nuestro ? "nos" : ""}" ${m.nuestro && m.p ? `role="button" tabindex="0" onclick="verPartido(${m.p.id})"` : ""}><span class="eq l">${esc(L?.nombre || "?")}${escudo(L, 36)}</span>
        <span class="res ${jug ? "" : "pend"}">${jug ? `${m.gl}<i>-</i>${m.gv}` : m.p ? fCorta(m.p.fecha) : "–"}</span><span class="eq v">${escudo(V, 36)}${esc(V?.nombre || "?")}</span></div>`; }).join("") || `<p class="muted">Todavía no hay partidos metidos en esta jornada.</p>`}</div>
    ${descansa.length && ms.length ? `<p class="muted">Descansa: ${descansa.map(e => esc(e.nombre)).join(", ")}</p>` : ""}</section>`;
}
function cGoleadores(){
  const st = D.jugador.map(j => { const g = D.juega.filter(x => x.jugador_id === j.id); return { j, goles: g.reduce((a, x) => a + (x.goles || 0), 0), ta: g.reduce((a, x) => a + (x.tarjetas_amarillas || 0), 0), tr: g.reduce((a, x) => a + (x.tarjetas_rojas || 0), 0), pj: g.filter(x => (x.minutos ?? 0) > 0).length, min: g.reduce((a, x) => a + (x.minutos || 0), 0) }; });
  const gol = [...st].sort((a, b) => b.goles - a.goles || a.pj - b.pj).filter(x => x.goles), max = gol[0]?.goles || 1;
  const tarj = [...st].filter(x => x.ta || x.tr).sort((a, b) => (b.tr * 3 + b.ta) - (a.tr * 3 + a.ta));
  const total = st.reduce((a, x) => a + x.goles, 0);
  return `<div class="pp-grid"><section class="card arena"><h2>Máximos goleadores <span class="muted">${total} goles del equipo</span></h2>
      ${gol.slice(0, 3).length ? `<div class="podio">${gol.slice(0, 3).map((x, i) => `<div class="pod p${i + 1}">${avatar(x.j, "fav")}<b>${esc(x.j.nombre)}</b><span>${x.goles} goles</span><em>${i + 1}º</em></div>`).join("")}</div>` : ""}
      ${gol.map(x => `<div class="gol"><span class="dor">${x.j.dorsal ?? ""}</span><b>${esc(nombre(x.j))}</b><div class="hbt"><i style="width:${x.goles / max * 100}%"></i></div><em>${x.goles}</em><small>${x.pj ? (x.goles / x.pj).toFixed(2) : 0}/partido</small></div>`).join("") || `<p class="muted">Todavía no hay goles registrados.</p>`}</section>
    <section class="card arena"><h2>Tarjetas</h2>${tarj.map(x => `<div class="gol"><span class="dor">${x.j.dorsal ?? ""}</span><b>${esc(nombre(x.j))}</b><span class="tarjs">${"<i class='am'></i>".repeat(x.ta)}${"<i class='ro'></i>".repeat(x.tr)}</span></div>`).join("") || `<p class="muted">Ninguna tarjeta. ¡Equipo limpio!</p>`}</section></div>`;
}
function cEquipo(J){
  const nos = NUESTRO_ID(), cl = clasificacion(J), r = cl.find(x => x.e.id === nos), pos = cl.findIndex(x => x.e.id === nos) + 1;
  const ps = [...D.partido].filter(p => p.goles_a_favor != null);
  const casa = ps.filter(p => /local/i.test(p.condicion || "")), fuera = ps.filter(p => /visit/i.test(p.condicion || ""));
  const rec = l => { const g = l.filter(p => p.goles_a_favor > p.goles_en_contra).length, e = l.filter(p => p.goles_a_favor === p.goles_en_contra).length; return `${g}G ${e}E ${l.length - g - e}P`; };
  return r ? `<section class="card arena"><div class="kpis">${[["Posición", pos + "º"], ["Puntos", r.pts], ["Goles a favor", r.gf], ["Goles en contra", r.gc], ["En casa", rec(casa)], ["Fuera", rec(fuera)]].map(([t, v]) => `<div><small>${t}</small><b>${v}</b></div>`).join("")}</div></section>
    <div class="pp-grid"><section class="card arena"><h2>Posición jornada a jornada</h2><canvas id="gPos" height="180"></canvas></section>
    <section class="card arena"><h2>Goles por partido</h2><canvas id="gGol" height="180"></canvas></section></div>` : `<div class="card"><p class="muted">Marca cuál es tu equipo en Edición.</p></div>`;
}
function graficosEquipo(){
  const nos = NUESTRO_ID(), J = ultimaJornadaJugada(), base = Math.max(0, ...D.equipo.map(e => e.jornada_base || 0));
  const js = Array.from({ length: Math.max(0, J - base) }, (_, i) => base + i + 1);
  grafico("gPos", { type: "line", data: { labels: js.map(n => "J" + n), datasets: [{ label: "Posición", data: js.map(n => clasificacion(n).findIndex(x => x.e.id === nos) + 1), borderColor: COL.rojo, backgroundColor: COL.rojo, tension: .25 }] },
    options: { plugins: { legend: { display: false } }, scales: { y: { reverse: true, min: 1, max: D.equipo.length, ticks: { stepSize: 1 } } } } });
  const ps = [...D.partido].filter(p => p.goles_a_favor != null).sort((a, b) => a.fecha.localeCompare(b.fecha));
  grafico("gGol", { type: "bar", data: { labels: ps.map(p => "J" + (p.jornada ?? "?")), datasets: [{ label: "A favor", data: ps.map(p => p.goles_a_favor), backgroundColor: COL.rojo }, { label: "En contra", data: ps.map(p => p.goles_en_contra), backgroundColor: COL.negro }] },
    options: { plugins: { legend: { position: "bottom" } } } });
}
// Ficha de un partido nuestro (desde resultados o calendario)
function verPartido(id){
  const p = D.partido.find(x => x.id === id); if (!p) return;
  const conv = D.juega.filter(g => g.partido_id === id).map(g => ({ g, j: D.jugador.find(x => x.id === g.jugador_id) })).filter(x => x.j).sort((a, b) => (a.j.dorsal ?? 99) - (b.j.dorsal ?? 99));
  const pl = D.plan_partido.find(x => x.partido_id === id);
  modal(`<div class="vsbox mini">${escudo(equipoDe(NUESTRO_ID()) || { es_nuestro: true, nombre: "5C" }, 56)}<div class="vsc">${p.goles_a_favor != null ? `<span class="marcador">${p.goles_a_favor} - ${p.goles_en_contra}</span>` : `<span class="vsv">VS</span>`}
      <small>Jornada ${p.jornada ?? "?"} · ${fLarga(p.fecha)} ${hCorta(p.hora)}</small><small>${esc(p.condicion || "")} · ${esc(p.lugar || "")}</small></div>${escudo(equipoDe(p.equipo_id), 56)}</div>
    <h3>Convocados (${conv.length})</h3>${conv.length ? `<div class="scroll"><table class="mtab"><tr><th>Jugador</th><th>Min</th><th>Goles</th><th>TA</th><th>TR</th><th>RPE</th></tr>
      ${conv.map(({ g, j }) => `<tr><td>${j.dorsal ?? ""} ${esc(nombre(j))}</td><td>${g.minutos ?? "–"}</td><td>${g.goles || 0}</td><td>${g.tarjetas_amarillas || 0}</td><td>${g.tarjetas_rojas || 0}</td><td>${g.esfuerzo_percibido ?? "–"}</td></tr>`).join("")}</table></div>` : `<p class="muted">Sin convocatoria.</p>`}
    ${pl?.notas ? `<h3>Mensaje del plan</h3><p>${esc(pl.notas)}</p>` : ""}
    <p class="row"><button class="btn" onclick="modalDlg.close();ppSel=${id};irA('partido')">Ver plan de partido</button></p>`);
}
