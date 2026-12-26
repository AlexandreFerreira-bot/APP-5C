-- Cuentas: cada jugador con su usuario y contraseña; el entrenador con la suya.
-- PERFIL dice si una cuenta (auth.users) es del entrenador o de qué jugador es.
create table if not exists public.perfil (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rol text not null check (rol in ('entrenador','jugador')),
  jugador_id bigint unique references public.jugador(id) on delete cascade,
  usuario text unique,
  check ((rol = 'jugador') = (jugador_id is not null))
);
alter table public.perfil enable row level security;
revoke all on public.perfil from anon;
grant select on public.perfil to authenticated;
-- (la cuenta del entrenador se marcó con rol 'entrenador' a mano, por su correo)
create or replace function public.es_entrenador() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from perfil where user_id = auth.uid() and rol = 'entrenador') $$;
create or replace function public.mi_jugador() returns bigint language sql stable security definer set search_path = public as
$$ select jugador_id from perfil where user_id = auth.uid() $$;
create policy perfil_ver on public.perfil for select to authenticated using (user_id = auth.uid() or public.es_entrenador());
alter table public.jugador add column if not exists foto text;
-- En todas las tablas: entrenador_todo (todo) + lectura_cuentas (leer).
-- En wellness_diario, wellness_pre, rpe, datos_fisicos y sus CONLLEVA: jugador_lo_suyo (solo sus filas).
-- MENSAJE: entrenador todo; el jugador lee y escribe solo los suyos.
-- Almacén privado "fotos": leer con sesión; subir/cambiar/borrar solo el entrenador.
-- Las cuentas de jugador las crea la función gestionar-acceso (supabase/functions).
