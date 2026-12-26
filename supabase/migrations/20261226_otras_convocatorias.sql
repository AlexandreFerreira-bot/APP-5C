-- Partidos de nuestros jugadores fuera del Infantil A: con cadetes, selección coruñesa o selección gallega
create table if not exists public.otra_convocatoria (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references public.jugador(id) on delete cascade,
  tipo text not null check (tipo in ('cadete','seleccion_coruna','seleccion_gallega')),
  fecha date not null,
  evento text,            -- rival, torneo o concentración
  estado text not null default 'jugado' check (estado in ('jugado','convocado')),  -- convocado = va a ir
  minutos smallint check (minutos between 0 and 200),
  goles smallint check (goles >= 0),
  notas text
);
create index if not exists otra_convocatoria_jugador on public.otra_convocatoria(jugador_id);
alter table public.otra_convocatoria enable row level security;
revoke all on public.otra_convocatoria from anon;
grant select, insert, update, delete on public.otra_convocatoria to authenticated;
create policy entrenador_todo on public.otra_convocatoria for all to authenticated using (es_entrenador()) with check (es_entrenador());
create policy lectura_cuentas on public.otra_convocatoria for select to authenticated using (true);
