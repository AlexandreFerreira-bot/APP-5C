// Crea o cambia el acceso (usuario + contraseña) de un jugador.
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
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  // ¿Quién llama? Tiene que ser el entrenador
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(jwt);
  if (!u?.user) return json({ error: "Sesión no válida" }, 401);
  const { data: yo } = await admin.from("perfil").select("rol").eq("user_id", u.user.id).maybeSingle();
  if (yo?.rol !== "entrenador") return json({ error: "Solo el entrenador puede gestionar accesos" }, 403);

  let b: { accion?: string; jugador_id?: number; usuario?: string; password?: string };
  try { b = await req.json(); } catch { return json({ error: "Datos no válidos" }, 400); }
  const jid = Number(b.jugador_id);
  if (!Number.isInteger(jid)) return json({ error: "Falta el jugador" }, 400);
  const { data: actual } = await admin.from("perfil").select("user_id, usuario").eq("jugador_id", jid).maybeSingle();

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

  const { data: ocupado } = await admin.from("perfil").select("jugador_id").eq("usuario", usuario).maybeSingle();
  if (ocupado && ocupado.jugador_id !== jid) return json({ error: "Ese usuario ya lo tiene otro jugador" }, 409);

  if (actual) {
    const r = await admin.auth.admin.updateUserById(actual.user_id, password ? { email, password, email_confirm: true } : { email, email_confirm: true });
    if (r.error) return json({ error: r.error.message }, 400);
    await admin.from("perfil").update({ usuario }).eq("user_id", actual.user_id);
  } else {
    const r = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { jugador_id: jid } });
    if (r.error) return json({ error: r.error.message }, 400);
    const p = await admin.from("perfil").insert({ user_id: r.data.user.id, rol: "jugador", jugador_id: jid, usuario });
    if (p.error) { await admin.auth.admin.deleteUser(r.data.user.id); return json({ error: p.error.message }, 400); }
  }
  return json({ ok: true, usuario });
});
