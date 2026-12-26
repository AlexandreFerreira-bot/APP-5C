/* =====================================================================
   CHAT — conversación entre el entrenador y cada jugador
   ===================================================================== */
let chatJ = null, chatTimer = null;
async function refrescarChat(){
  const r = await sb.from("mensaje").select("*"); if (r.error) return;
  const antes = (D.mensaje || []).length; D.mensaje = r.data || [];
  if (tab === "chat" && D.mensaje.length !== antes) render(); else pintarTabs();
}
function vChat(){
  clearInterval(chatTimer); chatTimer = setInterval(() => { if (tab === "chat" && !document.hidden) refrescarChat(); else clearInterval(chatTimer); }, 20000);
  const ent = esEntrenador();
  if (esJugador()) chatJ = D.yo.jugador_id;
  const hilos = D.jugador.map(j => { const ms = D.mensaje.filter(m => m.jugador_id === j.id); return { j, ms, ult: ms.reduce((a, m) => m.fecha > a ? m.fecha : a, ""), sinLeer: ms.filter(m => !m.leido && m.autor === "jugador").length }; })
    .sort((a, b) => b.ult.localeCompare(a.ult) || (a.j.dorsal ?? 99) - (b.j.dorsal ?? 99));
  if (ent && !D.jugador.some(j => j.id === chatJ)) chatJ = hilos[0]?.j.id;
  const j = D.jugador.find(x => x.id === chatJ);
  const ms = j ? D.mensaje.filter(m => m.jugador_id === j.id).sort((a, b) => a.fecha.localeCompare(b.fecha)) : [];
  const yo = ent ? "entrenador" : "jugador";
  $("#app").innerHTML = `${cabApartado("Chat", ent ? "Habla con cada jugador. Los mensajes solo los veis tú y él." : "Habla con el entrenador. Solo lo veis tú y él.")}
  <div class="chat ${ent ? "ent" : ""}">
    ${ent ? `<aside class="chlista">${hilos.map(h => `<button class="${h.j.id === chatJ ? "on" : ""}" onclick="chatJ=${h.j.id};render()">${avatar(h.j, "cav")}<span><b>${esc(nombre(h.j))}</b><small>${h.ms.length ? esc(h.ms.sort((a, b) => b.fecha.localeCompare(a.fecha))[0].texto.slice(0, 40)) : "Sin mensajes"}</small></span>${h.sinLeer ? `<em>${h.sinLeer}</em>` : ""}</button>`).join("")}</aside>` : ""}
    <section class="chhilo">
      <div class="chcab">${j ? (ent ? `${avatar(j, "cav")}<b>${esc(nombre(j))}</b>` : `<img src="img/escudo-5c.png" class="cav" alt=""><b>Entrenador</b>`) : ""}</div>
      <div class="chmsgs" id="chMsgs">${ms.map(m => `<div class="burbuja ${m.autor === yo ? "mia" : "suya"}"><p>${esc(m.texto)}</p><small>${new Date(m.fecha).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}${m.autor === yo ? (m.leido ? " · Leído" : " · Enviado") : ""}</small></div>`).join("") || `<p class="muted chvacio">Todavía no hay mensajes. ${ent ? "" : "Escribe al entrenador si te has hecho daño, no puedes ir o tienes cualquier duda."}</p>`}</div>
      ${j ? `<form class="chform" onsubmit="event.preventDefault();enviarChat()"><textarea id="chTxt" rows="2" maxlength="1000" placeholder="Escribe un mensaje…" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();enviarChat()}"></textarea><button class="btn">Enviar</button></form>` : ""}
    </section>
  </div>`;
  const box = $("#chMsgs"); if (box) box.scrollTop = box.scrollHeight;
  // Marca como leídos los mensajes del otro
  const otros = ms.filter(m => !m.leido && m.autor !== yo).map(m => m.id);
  if (otros.length) sb.from("mensaje").update({ leido: true }).in("id", otros).then(r => { if (!r.error) { D.mensaje.forEach(m => { if (otros.includes(m.id)) m.leido = true; }); pintarTabs(); } });
}
async function enviarChat(){
  const t = $("#chTxt").value.trim(); if (!t) return;
  const r = await sb.from("mensaje").insert({ jugador_id: chatJ, texto: t, autor: esEntrenador() ? "entrenador" : "jugador" });
  if (r.error) return toast("No se pudo enviar: " + r.error.message);
  await refrescarChat(); render(); setTimeout(() => $("#chTxt")?.focus(), 50);
}
