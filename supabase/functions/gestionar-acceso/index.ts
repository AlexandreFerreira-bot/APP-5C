// Crea o cambia el acceso (usuario + contraseña) de un jugador o de un miembro del cuerpo técnico.
// Los del cuerpo técnico entran con rol "entrenador": mismos permisos que el entrenador.
// Solo lo puede usar una cuenta con rol "entrenador". La clave de servidor
// (SUPABASE_SERVICE_ROLE_KEY) la pone Supabase aquí dentro: nunca va a la app.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
export const DOMINIO = "jugadores.quintodato.example";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  const URL = Deno.env.get("SUPABASE_URL")!;
  // Claves que Supabase pone en la función (las nuevas sb_secret / sb_publishable, o las antiguas)
  const dic = (n: string) => { try { return JSON.parse(Deno.env.get(n) || "{}"); } catch { return {}; } };
  const sec = dic("SUPABASE_SECRET_KEYS"), pub = dic("SUPABASE_PUBLISHABLE_KEYS");
  const SECRETA = sec.default || Object.values(sec)[0] || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const PUBLICA = pub.default || Object.values(pub)[0] || Deno.env.get("SUPABASE_ANON_KEY");
  if (!SECRETA || !PUBLICA) return json({ error: "Faltan las claves del servidor" }, 500);
  const admin = createClient(URL, SECRETA as string, { auth: { persistSession: false } });

  // ¿Quién llama? Se comprueba con su propia sesión: tiene que ser el entrenador
  const auth = req.headers.get("Authorization") || "";
  const comoEl = createClient(URL, PUBLICA as string, { auth: { persistSession: false }, global: { headers: { Authorization: auth } } });
  const { data: esEnt, error: eRol } = await comoEl.rpc("es_entrenador");
  if (eRol) { console.error("rol", eRol); return json({ error: "No se pudo comprobar tu cuenta: " + eRol.message }, 401); }
  if (esEnt !== true) return json({ error: "Solo el entrenador puede gestionar accesos" }, 403);

  let b: { accion?: string; jugador_id?: number; cuerpo_tecnico_id?: number; usuario?: string; password?: string };
  try { b = await req.json(); } catch { return json({ error: "Datos no válidos" }, 400); }
  // A quién: un jugador (rol jugador) o un miembro del cuerpo técnico (rol entrenador)
  const esCT = b.cuerpo_tecnico_id != null;
  const col = esCT ? "cuerpo_tecnico_id" : "jugador_id";
  const id = Number(esCT ? b.cuerpo_tecnico_id : b.jugador_id);
  if (!Number.isInteger(id)) return json({ error: esCT ? "Falta el miembro del cuerpo técnico" : "Falta el jugador" }, 400);
  if (esCT) { const { data: ct } = await admin.from("cuerpo_tecnico").select("id").eq("id", id).maybeSingle(); if (!ct) return json({ error: "Ese miembro del cuerpo técnico no existe" }, 404); }
  const { data: actual, error: eAct } = await admin.from("perfil").select("user_id, usuario").eq(col, id).maybeSingle();
  if (eAct) { console.error("perfil", eAct); return json({ error: "Error del servidor: " + eAct.message }, 500); }

  // Las cuentas que entran con su correo real (la del entrenador principal) no se tocan desde aquí
  if (actual) {
    const { data: u } = await admin.auth.admin.getUserById(actual.user_id);
    if (u?.user?.email && !u.user.email.endsWith("@" + DOMINIO)) return json({ error: "Esta cuenta entra con su correo y no se puede cambiar desde aquí" }, 400);
  }

  if (b.accion === "quitar") {
    if (actual) { const r = await admin.auth.admin.deleteUser(actual.user_id); if (r.error) return json({ error: r.error.message }, 400); }
    return json({ ok: true });
  }

  const usuario = String(b.usuario || "").trim().toLowerCase();
  const password = String(b.password || "");
  if (!/^[a-z0-9._-]{3,30}$/.test(usuario)) return json({ error: "Usuario: de 3 a 30 letras sin tildes, números, punto o guion" }, 400);
  // Al crear, la contraseña es obligatoria; al cambiar, si viene vacía se deja la que tenía
  if ((!actual || password) && password.length < 8) return json({ error: "La contraseña tiene que tener al menos 8 caracteres" }, 400);
  const email = `${usuario}@${DOMINIO}`;

  const { data: ocupado } = await admin.from("perfil").select("user_id").eq("usuario", usuario).maybeSingle();
  if (ocupado && ocupado.user_id !== actual?.user_id) return json({ error: "Ese usuario ya lo tiene otra persona" }, 409);

  if (actual) {
    const r = await admin.auth.admin.updateUserById(actual.user_id, password ? { email, password, email_confirm: true } : { email, email_confirm: true });
    if (r.error) { console.error("auth", r.error); return json({ error: r.error.message }, 400); }
    await admin.from("perfil").update({ usuario }).eq("user_id", actual.user_id);
  } else {
    const r = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { [col]: id } });
    if (r.error) { console.error("auth", r.error); return json({ error: r.error.message }, 400); }
    const p = await admin.from("perfil").insert({ user_id: r.data.user.id, rol: esCT ? "entrenador" : "jugador", [col]: id, usuario });
    if (p.error) { await admin.auth.admin.deleteUser(r.data.user.id); return json({ error: p.error.message }, 400); }
  }
  return json({ ok: true, usuario });
});
