-- Liga completa: partidos de los demás equipos + clasificación de partida
create table partido_liga (
  id bigint generated always as identity primary key,
  jornada smallint not null check (jornada between 1 and 26),
  equipo_local_id bigint not null references equipo(id),
  equipo_visitante_id bigint not null references equipo(id),
  goles_local smallint check (goles_local >= 0),
  goles_visitante smallint check (goles_visitante >= 0),
  check (equipo_local_id <> equipo_visitante_id),
  unique (jornada, equipo_local_id), unique (jornada, equipo_visitante_id)
);
alter table partido_liga enable row level security;
create policy "edicion" on partido_liga for all to authenticated using (true) with check (true);
grant select, insert, update, delete on partido_liga to authenticated;
revoke all on partido_liga from anon;
alter table equipo add column jornada_base smallint not null default 0 check (jornada_base between 0 and 26);
update equipo set jornada_base = 8 where pj > 0;
-- Quitar asistencias (copia guardada en archivo.juega_asistencias)
create table archivo.juega_asistencias as select jugador_id, partido_id, asistencias from juega;
alter table juega drop column asistencias;
