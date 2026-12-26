/* =====================================================================
   DATOS FÍSICOS (wellness diario, wellness pre, RPE y carga, minutos) y
   DATOS TÉCNICOS (convocatorias, minutos, goles, tarjetas, posición)
   ===================================================================== */
let dfTab = "diario", dfPer = 28, dfA = null, dfB = null;
const periodoIni = () => dfPer ? masDias(hoyL(), -dfPer + 1) : "2000-01-01";
const media = a => { const v = a.filter(x => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const r0 = v => v == null ? null : Math.round(v);
const colorV = v => v == null ? "#ddd" : v >= 70 ? COL.verde : v >= 50 ? COL.ambar : COL.rojo;

function vFisicos(){
  $("#app").className = "fondo-datos";
  const cuerpo = { diario: dfDiario, pre: dfPre, rpe: dfRpe, fisicos: dfMinutos, comparar: dfComparar }[dfTab]();
  $("#app").innerHTML = `${cabApartado("Datos físicos", "Cómo están y cuánto trabajan los jugadores", `<div class="chips claro">${[[7, "7 días"], [28, "28 días"], [0, "Temporada"]].map(([n, t]) => `<button class="chip ${dfPer === n ? "on" : ""}" onclick="dfPer=${n};render()">${t}</button>`).join("")}</div>`)}
    ${subtabs([["diario", "Wellness diario"], ["pre", "Wellness pre"], ["rpe", "RPE y carga"], ["fisicos", "Minutos y sprints"], ["comparar", "Comparar"]], dfTab, "dfIr")}
    ${cuerpo}`;
  dfGraficos();
}
function dfIr(k){ dfTab = k; render(); }
let dfPend = [];
const dfChart = (id, cfg) => dfPend.push([id, cfg]);
function dfGraficos(){ dfPend.forEach(([id, cfg]) => grafico(id, cfg)); dfPend = []; }

function dfDiario(){
  const ini = periodoIni(), wd = D.wellness_diario.filter(w => w.fecha >= ini && w.fecha <= hoyL());
  const fechas = [...new Set(wd.map(w => w.fecha))].sort();
  const ultF = fechas[fechas.length - 1], hoyW = wd.filter(w => w.fecha === ultF);
  const porJ = D.jugador.map(j => { const l = wd.filter(w => w.jugador_id === j.id).sort((a, b) => a.fecha.localeCompare(b.fecha)); return { j, ult: l[l.length - 1], med: r0(media(l.map(bienDia))) }; });
  const items = WCAMPOS.map(([k, t]) => ({ l: t, v: +(media(wd.map(w => w[k])) || 0).toFixed(1) }));
  dfChart("dfL", { type: "line", data: { labels: fechas.map(fCorta), datasets: [{ label: "Bienestar medio del equipo", data: fechas.map(f => r0(media(wd.filter(w => w.fecha === f).map(bienDia)))), borderColor: COL.rojo, backgroundColor: "rgba(208,17,43,.12)", fill: true, tension: .3, pointRadius: 2 }] },
    options: { plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100 } } } });
  const dias14 = Array.from({ length: 14 }, (_, i) => masDias(hoyL(), i - 13));
  return `<section class="card dk"><div class="kpis">${[["Último día con datos", ultF ? fCorta(ultF) : "–"], ["Respuestas ese día", `${hoyW.length}/${D.jugador.length}`], ["Bienestar medio", (r0(media(hoyW.map(bienDia))) ?? "–") + "%"], ["Jugadores por debajo de 50%", hoyW.filter(w => bienDia(w) < 50).length]].map(([t, v]) => `<div><small>${t}</small><b>${v}</b></div>`).join("")}</div></section>
    <div class="pp-grid"><section class="card dk"><h2>Evolución del equipo</h2><canvas id="dfL" height="190"></canvas></section>
    <section class="card dk"><h2>Media de cada pregunta <span class="muted">(1-5, 5 = mejor)</span></h2>${barras(items, { max: 5, color: COL.negro })}</section></div>
    <section class="card dk"><h2>Último wellness de cada jugador</h2>${barras(porJ.sort((a, b) => (bienDia(a.ult) ?? -1) - (bienDia(b.ult) ?? -1)).map(x => ({ l: `${x.j.dorsal ?? ""} ${esc(x.j.nombre)}`, v: bienDia(x.ult), c: colorV(bienDia(x.ult)) })), { max: 100, unidad: "%" })}</section>
    <section class="card dk"><h2>Mapa de los últimos 14 días</h2><div class="scroll"><table class="heat"><tr><th>Jugador</th>${dias14.map(f => `<th>${+f.slice(8)}</th>`).join("")}</tr>
      ${D.jugador.map(j => `<tr><td>${j.dorsal ?? ""} ${esc(j.nombre)}</td>${dias14.map(f => { const w = D.wellness_diario.find(x => x.jugador_id === j.id && x.fecha === f), b = bienDia(w); return `<td style="background:${w ? colorV(b) : "transparent"}" title="${fCorta(f)}: ${b ?? "sin datos"}">${b ?? ""}</td>`; }).join("")}</tr>`).join("")}</table></div>
      <p class="muted">Verde ≥ 70 % · ámbar 50-69 % · rojo &lt; 50 % · vacío = no lo rellenó.</p></section>`;
}
function dfPre(){
  const ini = periodoIni(), wp = D.wellness_pre.filter(r => (fechaDe(r) || "") >= ini);
  const ses = [...new Set(wp.map(r => (r.partido_id ? "p" : "e") + (r.partido_id || r.entrenamiento_id)))].map(k => ({ k, f: fechaDe(wp.find(r => (r.partido_id ? "p" : "e") + (r.partido_id || r.entrenamiento_id) === k)) })).sort((a, b) => a.f.localeCompare(b.f));
  dfChart("dfP", { type: "line", data: { labels: ses.map(s => fCorta(s.f) + (s.k[0] === "p" ? " (P)" : "")), datasets: [{ label: "Wellness pre medio", data: ses.map(s => r0(media(wp.filter(r => (r.partido_id ? "p" : "e") + (r.partido_id || r.entrenamiento_id) === s.k).map(bienPre)))), borderColor: COL.azul, backgroundColor: "rgba(30,95,168,.12)", fill: true, tension: .3, pointRadius: 2 }] },
    options: { plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100 } } } });
  const porJ = D.jugador.map(j => ({ j, u: ultimo(wp.filter(r => r.jugador_id === j.id)), m: r0(media(wp.filter(r => r.jugador_id === j.id).map(bienPre))) }));
  return `<div class="pp-grid"><section class="card dk"><h2>Wellness pre del equipo por sesión</h2><canvas id="dfP" height="190"></canvas><p class="muted">(P) = partido.</p></section>
    <section class="card dk"><h2>Media del periodo por jugador</h2>${barras(porJ.map(x => ({ l: `${x.j.dorsal ?? ""} ${esc(x.j.nombre)}`, v: x.m, c: colorV(x.m) })), { max: 100, unidad: "%" })}</section></div>
    <section class="card dk"><h2>Último wellness pre</h2><div class="scroll"><table class="mtab"><tr><th>Jugador</th><th>Sesión</th><th>Cansancio (1-10)</th><th>Dolor (1-5)</th><th>Fatiga (1-5)</th><th>Bienestar</th></tr>
      ${porJ.map(x => `<tr><td>${x.j.dorsal ?? ""} ${esc(nombre(x.j))}</td><td>${x.u ? fCorta(fechaDe(x.u)) + (x.u.partido_id ? " · partido" : " · entreno") : "–"}</td><td>${x.u?.cansancio ?? "–"}</td><td>${x.u?.dolor_muscular ?? "–"}</td><td>${x.u?.fatiga ?? "–"}</td><td>${pill(bienPre(x.u))}</td></tr>`).join("")}</table></div></section>`;
}
function dfRpe(){
  const ini = periodoIni();
  const semanas = (() => { const s = new Set(); D.jugador.forEach(j => cargas(j.id).filter(c => c.fecha >= ini).forEach(c => s.add(lunes(c.fecha)))); return [...s].sort(); })();
  dfChart("dfC", { type: "bar", data: { labels: semanas.map(fCorta), datasets: [{ label: "Entrenos", data: semanas.map(l => D.jugador.reduce((a, j) => a + cargas(j.id).filter(c => lunes(c.fecha) === l && c.tipo === "e").reduce((s, c) => s + c.ua, 0), 0)), backgroundColor: COL.azul },
    { label: "Partidos", data: semanas.map(l => D.jugador.reduce((a, j) => a + cargas(j.id).filter(c => lunes(c.fecha) === l && c.tipo === "p").reduce((s, c) => s + c.ua, 0), 0)), backgroundColor: COL.rojo },
    { label: "Otros partidos", data: semanas.map(l => D.jugador.reduce((a, j) => a + cargas(j.id).filter(c => lunes(c.fecha) === l && c.tipo === "o").reduce((s, c) => s + c.ua, 0), 0)), backgroundColor: "#D99A00" }] },
    options: { plugins: { legend: { position: "bottom" } }, scales: { x: { stacked: true }, y: { stacked: true, title: { display: true, text: "UA del equipo" } } } } });
  const porJ = D.jugador.map(j => { const rs = D.rpe.filter(r => r.jugador_id === j.id && (fechaDe(r) || "") >= ini); return { j, rpe: media(rs.map(r => r.esfuerzo_percibido)), c7: carga7(j.id), ratio: acwr(j.id) }; });
  return `<section class="card dk"><h2>Carga semanal del equipo</h2><canvas id="dfC" height="120"></canvas></section>
    <div class="pp-grid"><section class="card dk"><h2>Carga de los últimos 7 días</h2>${barras(porJ.sort((a, b) => b.c7 - a.c7).map(x => ({ l: `${x.j.dorsal ?? ""} ${esc(x.j.nombre)}`, v: x.c7, c: COL.negro })), { unidad: " UA" })}</section>
    <section class="card dk"><h2>Ratio agudo:crónico</h2>${barras(porJ.map(x => ({ l: `${x.j.dorsal ?? ""} ${esc(x.j.nombre)}`, v: x.ratio == null ? null : +x.ratio.toFixed(2), c: x.ratio == null ? "#ddd" : x.ratio > 1.5 ? COL.rojo : x.ratio > 1.3 || x.ratio < .8 ? COL.ambar : COL.verde })), { max: 2 })}
      <p class="muted">Carga de 7 días ÷ media semanal de 28 días. Verde 0,8-1,3 estable · ámbar fuera de rango · rojo &gt; 1,5 subida brusca.</p></section></div>
    <section class="card dk"><h2>RPE medio del periodo</h2>${barras(porJ.map(x => ({ l: `${x.j.dorsal ?? ""} ${esc(x.j.nombre)}`, v: x.rpe == null ? null : +x.rpe.toFixed(1), c: COL.rojo })), { max: 10 })}</section>`;
}
function dfMinutos(){
  const ini = periodoIni(), ps = [...D.partido].filter(p => p.fecha >= ini && p.fecha <= hoyL()).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const porJ = D.jugador.map(j => { const g = D.juega.filter(x => x.jugador_id === j.id && ps.some(p => p.id === x.partido_id)); return { j, min: g.reduce((a, x) => a + (x.minutos || 0), 0), spr: g.reduce((a, x) => a + (x.sprints || 0), 0) }; });
  dfChart("dfM", { type: "bar", data: { labels: ps.map(p => "J" + (p.jornada ?? "?") + " " + siglas(p.rival)), datasets: [{ label: "Minutos repartidos", data: ps.map(p => D.juega.filter(x => x.partido_id === p.id).reduce((a, x) => a + (x.minutos || 0), 0)), backgroundColor: COL.negro }] }, options: { plugins: { legend: { display: false } } } });
  return `<div class="pp-grid"><section class="card dk"><h2>Minutos en partidos</h2>${barras(porJ.sort((a, b) => b.min - a.min).map(x => ({ l: `${x.j.dorsal ?? ""} ${esc(x.j.nombre)}`, v: x.min, c: COL.rojo })), { unidad: " min" })}</section>
    <section class="card dk"><h2>Sprints en partidos</h2>${barras(porJ.sort((a, b) => b.spr - a.spr).map(x => ({ l: `${x.j.dorsal ?? ""} ${esc(x.j.nombre)}`, v: x.spr, c: COL.azul })))}</section></div>
    <section class="card dk"><h2>Minutos totales por partido</h2><canvas id="dfM" height="110"></canvas></section>`;
}
function dfComparar(){
  dfA ??= D.jugador[0]?.id; dfB ??= D.jugador[1]?.id;
  const est = estadoJugadores(), datos = id => { const e = est.find(x => x.j.id === id); const g = D.juega.filter(x => x.jugador_id === id);
    return { e, min: g.reduce((a, x) => a + (x.minutos || 0), 0), goles: g.reduce((a, x) => a + (x.goles || 0), 0), rpe: media(D.rpe.filter(r => r.jugador_id === id).map(r => r.esfuerzo_percibido)), c7: carga7(id) }; };
  const A = datos(dfA), B = datos(dfB), maxMin = Math.max(1, A.min, B.min), maxC = Math.max(1, A.c7, B.c7);
  const ejes = ["Wellness diario", "Wellness pre", "RPE medio ×10", "Minutos", "Carga 7 días"];
  const vals = d => [d.e?.wdM ?? 0, d.e?.wpM ?? 0, (d.rpe ?? 0) * 10, d.min / maxMin * 100, d.c7 / maxC * 100];
  const ja = D.jugador.find(j => j.id === dfA), jb = D.jugador.find(j => j.id === dfB);
  dfChart("dfR", { type: "radar", data: { labels: ejes, datasets: [{ label: ja?.nombre, data: vals(A), borderColor: COL.rojo, backgroundColor: "rgba(208,17,43,.18)" }, { label: jb?.nombre, data: vals(B), borderColor: COL.negro, backgroundColor: "rgba(24,25,29,.15)" }] },
    options: { scales: { r: { min: 0, max: 100, ticks: { display: false } } }, plugins: { legend: { position: "bottom" } } } });
  const sel = (v, k) => `<select onchange="${k}=+this.value;render()">${D.jugador.map(j => `<option value="${j.id}" ${j.id === v ? "selected" : ""}>${j.dorsal ?? ""} · ${esc(nombre(j))}</option>`).join("")}</select>`;
  const fila = (t, a, b, u = "") => `<tr><td>${t}</td><td class="n ${a > b ? "gana" : ""}">${a ?? "–"}${a != null ? u : ""}</td><td class="n ${b > a ? "gana" : ""}">${b ?? "–"}${b != null ? u : ""}</td></tr>`;
  return `<section class="card dk"><div class="cmpsel">${sel(dfA, "dfA")}<b>vs</b>${sel(dfB, "dfB")}</div>
    <div class="pp-grid"><div><canvas id="dfR" height="240"></canvas></div>
    <table class="mtab cmp"><tr><th></th><th class="n">${esc(ja?.nombre || "")}</th><th class="n">${esc(jb?.nombre || "")}</th></tr>
      ${fila("Disponibilidad", A.e?.disp, B.e?.disp, "%")}${fila("Wellness diario", A.e?.wdM, B.e?.wdM, "%")}${fila("Wellness pre", A.e?.wpM, B.e?.wpM, "%")}
      ${fila("RPE medio", A.rpe == null ? null : +A.rpe.toFixed(1), B.rpe == null ? null : +B.rpe.toFixed(1))}${fila("Carga 7 días", A.c7, B.c7, " UA")}${fila("Minutos temporada", A.min, B.min)}${fila("Goles", A.goles, B.goles)}</table></div></section>`;
}

/* ---------- DATOS TÉCNICOS ---------- */
let dtOrden = "min";
function vTecnicos(){
  $("#app").className = "fondo-datos";
  const jugados = [...D.partido].filter(p => p.goles_a_favor != null || D.juega.some(g => g.partido_id === p.id)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const st = D.jugador.map(j => { const g = D.juega.filter(x => x.jugador_id === j.id), s = k => g.reduce((a, x) => a + (x[k] || 0), 0), pj = g.filter(x => (x.minutos ?? 0) > 0).length;
    return { j, conv: g.length, pj, min: s("minutos"), goles: s("goles"), ta: s("tarjetas_amarillas"), tr: s("tarjetas_rojas"), mpp: pj ? Math.round(s("minutos") / pj) : 0, gpp: pj ? +(s("goles") / pj).toFixed(2) : 0, pctConv: jugados.length ? Math.round(g.length / jugados.length * 100) : 0 }; });
  const orden = [...st].sort((a, b) => dtOrden === "nombre" ? (a.j.dorsal ?? 99) - (b.j.dorsal ?? 99) : (b[dtOrden] - a[dtOrden]));
  const porPos = POSICIONES.map(p => ({ l: p, v: st.filter(x => x.j.posicion === p).reduce((a, x) => a + x.min, 0) })).filter(x => x.v);
  const th = (k, t) => `<th class="n"><button class="ord ${dtOrden === k ? "on" : ""}" onclick="dtOrden='${k}';render()">${t}</button></th>`;
  setTimeout(() => grafico("dtG", { type: "bar", data: { labels: st.map(x => x.j.dorsal ?? x.j.nombre), datasets: [{ label: "Minutos", data: st.map(x => x.min), backgroundColor: COL.negro, yAxisID: "y" }, { label: "Goles", data: st.map(x => x.goles), backgroundColor: COL.rojo, yAxisID: "y2" }] },
    options: { plugins: { legend: { position: "bottom" } }, scales: { y: { position: "left", title: { display: true, text: "Minutos" } }, y2: { position: "right", grid: { drawOnChartArea: false }, title: { display: true, text: "Goles" } } } } }));
  $("#app").innerHTML = `${cabApartado("Datos técnicos", `${jugados.length} partidos con datos · temporada 2026/27`)}
    <section class="card dk"><div class="kpis">${[["Goles del equipo", st.reduce((a, x) => a + x.goles, 0)], ["Minutos repartidos", st.reduce((a, x) => a + x.min, 0)], ["Amarillas", st.reduce((a, x) => a + x.ta, 0)], ["Rojas", st.reduce((a, x) => a + x.tr, 0)], ["Jugadores que han jugado", st.filter(x => x.pj).length + "/" + st.length]].map(([t, v]) => `<div><small>${t}</small><b>${v}</b></div>`).join("")}</div></section>
    <section class="card dk"><h2>Tabla de jugadores</h2><div class="scroll"><table class="mtab tec"><tr><th><button class="ord ${dtOrden === "nombre" ? "on" : ""}" onclick="dtOrden='nombre';render()">Jugador</button></th><th>Posición</th>
      ${th("conv", "Convoc.")}${th("pctConv", "% conv.")}${th("pj", "Jugados")}${th("min", "Minutos")}${th("mpp", "Min/PJ")}${th("goles", "Goles")}${th("gpp", "Goles/PJ")}${th("ta", "TA")}${th("tr", "TR")}</tr>
      ${orden.map(x => `<tr><td><span class="eqc">${avatar(x.j, "avj sm")}<b>${x.j.dorsal ?? ""} ${esc(nombre(x.j))}</b></span></td><td>${esc(x.j.posicion || "–")}</td><td class="n">${x.conv}</td><td class="n">${x.pctConv}%</td><td class="n">${x.pj}</td><td class="n"><b>${x.min}</b></td><td class="n">${x.mpp}</td><td class="n"><b>${x.goles}</b></td><td class="n">${x.gpp}</td><td class="n">${x.ta}</td><td class="n">${x.tr}</td></tr>`).join("")}</table></div></section>
    <div class="pp-grid"><section class="card dk"><h2>Minutos y goles</h2><canvas id="dtG" height="200"></canvas></section>
    <section class="card dk"><h2>Minutos por posición</h2>${barras(porPos, { unidad: " min", color: COL.rojo })}</section></div>
    <section class="card dk"><h2>Minutos partido a partido</h2><div class="scroll"><table class="heat"><tr><th>Jugador</th>${jugados.map(p => `<th title="${esc(p.rival)}">J${p.jornada ?? "?"}</th>`).join("")}</tr>
      ${D.jugador.map(j => `<tr><td>${j.dorsal ?? ""} ${esc(j.nombre)}</td>${jugados.map(p => { const g = D.juega.find(x => x.jugador_id === j.id && x.partido_id === p.id);
        return `<td style="background:${!g ? "transparent" : `rgba(208,17,43,${Math.min(1, (g.minutos || 0) / 40) * .85 + .08})`};color:${g && (g.minutos || 0) > 20 ? "#fff" : "inherit"}" title="${esc(p.rival)}: ${g ? (g.minutos ?? 0) + " min" : "no convocado"}">${g ? (g.minutos ?? "C") : ""}${g?.goles ? `<sup>${"•".repeat(g.goles)}</sup>` : ""}</td>`; }).join("")}</tr>`).join("")}</table></div>
      <p class="muted">Más rojo = más minutos · vacío = no convocado · C = convocado sin minutos · • = gol.</p></section>`;
}
