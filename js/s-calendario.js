/* =====================================================================
   CALENDARIO — semana, mes, trimestre y temporada. Entrenos en azul,
   partidos en rojo con el escudo del rival. Pulsando se abre lo que se hizo.
   ===================================================================== */
let calVista = "mes", calRef = null;
const DIAS = ["L", "M", "X", "J", "V", "S", "D"];
const lunes = f => { const d = new Date(f + "T12:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return diaL(d); };
const primeroMes = f => f.slice(0, 8) + "01";
const sumMes = (f, n) => { const d = new Date(f.slice(0, 8) + "01T12:00"); d.setMonth(d.getMonth() + n); return diaL(d); };
const nomMes = f => new Date(f + "T12:00").toLocaleDateString("es-ES", { month: "long", year: "numeric" });
function eventosDia(f){
  return [...D.partido.filter(p => p.fecha === f).map(p => ({ t: "p", o: p })), ...D.entrenamiento.filter(e => e.fecha === f).map(e => ({ t: "e", o: e }))]
    .sort((a, b) => (a.o.hora || "").localeCompare(b.o.hora || ""));
}
const chipEv = (ev, corto) => ev.t === "p"
  ? `<button class="ev p" onclick="verPartido(${ev.o.id})" title="Partido vs ${esc(ev.o.rival)}">${escudo(equipoDe(ev.o.equipo_id), corto ? 18 : 22)}<span>${corto ? esc(siglas(ev.o.rival)) : `${hCorta(ev.o.hora)} vs ${esc(ev.o.rival)}`}${ev.o.goles_a_favor != null ? ` <b>${ev.o.goles_a_favor}-${ev.o.goles_en_contra}</b>` : ""}</span></button>`
  : `<button class="ev e" onclick="verEntreno(${ev.o.id})" title="Entreno: ${esc(ev.o.objetivo || "")}"><i></i><span>${corto ? "Entreno" : `${hCorta(ev.o.hora)} ${esc(ev.o.objetivo || "Entreno")}`}</span></button>`;
function mesGrid(ref, mini){
  const ini = lunes(primeroMes(ref)), m = ref.slice(5, 7), hoy = hoyL();
  const celdas = Array.from({ length: 42 }, (_, i) => masDias(ini, i));
  const filas = celdas[35].slice(5, 7) !== m ? 35 : 42;
  return `<div class="mes ${mini ? "mini" : ""}">${mini ? `<h3>${nomMes(ref)}</h3>` : ""}<div class="mgrid">${DIAS.map(d => `<span class="dsem">${d}</span>`).join("")}
    ${celdas.slice(0, filas).map(f => { const ev = eventosDia(f), fuera = f.slice(5, 7) !== m;
      return `<div class="dia ${fuera ? "fuera" : ""} ${f === hoy ? "hoy" : ""} ${ev.some(x => x.t === "p") ? "hayp" : ev.length ? "haye" : ""}"><span class="dn">${+f.slice(8)}</span>
        ${mini ? (ev.length ? `<span class="dots">${ev.map(x => x.t === "p" ? escudo(equipoDe(x.o.equipo_id), 16) : `<i class="de"></i>`).join("")}</span>` : "") : ev.map(x => chipEv(x)).join("")}</div>`; }).join("")}</div></div>`;
}
function vCalendario(){
  if (!calRef) calRef = hoyL();
  const temporadaIni = (+calRef.slice(0, 4) - (+calRef.slice(5, 7) < 8 ? 1 : 0)) + "-09-01";
  let titulo = "", cuerpo = "";
  if (calVista === "semana") {
    const l = lunes(calRef), dias = Array.from({ length: 7 }, (_, i) => masDias(l, i));
    titulo = `Semana del ${fCorta(l)} al ${fCorta(dias[6])}`;
    cuerpo = `<div class="semana">${dias.map(f => `<div class="sdia ${f === hoyL() ? "hoy" : ""}"><h4>${new Date(f + "T12:00").toLocaleDateString("es-ES", { weekday: "long" })}<b>${+f.slice(8)}</b></h4>
      ${eventosDia(f).map(x => x.t === "p" ? `<button class="sev p" onclick="verPartido(${x.o.id})">${escudo(equipoDe(x.o.equipo_id), 40)}<span><b>vs ${esc(x.o.rival)}</b><small>${hCorta(x.o.hora)} · ${esc(x.o.condicion || "")} · J${x.o.jornada ?? "?"}</small>${x.o.goles_a_favor != null ? `<em>${x.o.goles_a_favor} - ${x.o.goles_en_contra}</em>` : ""}</span></button>`
        : `<button class="sev e" onclick="verEntreno(${x.o.id})"><i></i><span><b>${esc(x.o.objetivo || "Entrenamiento")}</b><small>${hCorta(x.o.hora)} · ${esc(x.o.lugar || "")}</small><small>${D.tiene.filter(t => t.entrenamiento_id === x.o.id).length} tareas · ${D.entrena.filter(t => t.entrenamiento_id === x.o.id).length} jugadores</small></span></button>`).join("") || `<p class="libre">Descanso</p>`}</div>`).join("")}</div>`;
  } else if (calVista === "mes") {
    titulo = nomMes(calRef); cuerpo = mesGrid(calRef);
  } else if (calVista === "trimestre") {
    const i = primeroMes(calRef); titulo = `${nomMes(i)} – ${nomMes(sumMes(i, 2))}`;
    cuerpo = `<div class="meses3">${[0, 1, 2].map(n => mesGrid(sumMes(i, n), true)).join("")}</div>`;
  } else {
    titulo = `Temporada ${temporadaIni.slice(0, 4)}/${(+temporadaIni.slice(2, 4) + 1)}`;
    cuerpo = `<div class="meses10">${Array.from({ length: 10 }, (_, n) => mesGrid(sumMes(temporadaIni, n), true)).join("")}</div>`;
  }
  const paso = { semana: 7, mes: 1, trimestre: 3, temporada: 12 }[calVista];
  const nE = D.entrenamiento.length, nP = D.partido.length;
  $("#app").className = "fondo-pista";
  $("#app").innerHTML = `${cabApartado("Calendario", `${nP} partidos · ${nE} entrenamientos`, `<div class="leyenda"><span class="lp">Partido</span><span class="le">Entreno</span></div>`)}
    <section class="card cal">
      <div class="calbar"><div class="row"><button class="btn small ghost" onclick="calMover(-${paso})" aria-label="Anterior">‹</button><button class="btn small ghost" onclick="calRef=hoyL();render()">Hoy</button><button class="btn small ghost" onclick="calMover(${paso})" aria-label="Siguiente">›</button><h2>${titulo}</h2></div>
        ${subtabs([["semana", "Semana"], ["mes", "Mes"], ["trimestre", "Trimestre"], ["temporada", "Temporada"]], calVista, "calIr")}</div>
      ${cuerpo}
    </section>`;
}
function calIr(v){ calVista = v; render(); }
function calMover(n){ calRef = calVista === "semana" ? masDias(calRef, n) : sumMes(calRef, n); render(); }
