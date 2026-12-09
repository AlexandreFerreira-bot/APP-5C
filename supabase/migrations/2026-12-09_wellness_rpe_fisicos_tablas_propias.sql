-- Wellness pre, RPE y datos físicos pasan a tener tabla propia (partido y entreno)
create table archivo.juega_antes_cajas  as select * from juega;
create table archivo.entrena_antes_cajas as select * from entrena;

create table wellness_pre_partido (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  partido_id bigint not null references partido(id) on delete cascade,
  cansancio smallint check (cansancio between 1 and 10),
  dolor_muscular smallint check (dolor_muscular between 1 and 5),
  fatiga smallint check (fatiga between 1 and 5),
  unique (jugador_id, partido_id));
create table wellness_pre_entreno (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  entrenamiento_id bigint not null references entrenamiento(id) on delete cascade,
  cansancio smallint check (cansancio between 1 and 10),
  dolor_muscular smallint check (dolor_muscular between 1 and 5),
  fatiga smallint check (fatiga between 1 and 5),
  unique (jugador_id, entrenamiento_id));
create table rpe_partido (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  partido_id bigint not null references partido(id) on delete cascade,
  esfuerzo_percibido smallint not null check (esfuerzo_percibido between 1 and 10),
  unique (jugador_id, partido_id));
create table rpe_entreno (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  entrenamiento_id bigint not null references entrenamiento(id) on delete cascade,
  esfuerzo_percibido smallint not null check (esfuerzo_percibido between 1 and 10),
  unique (jugador_id, entrenamiento_id));
create table datos_fisicos_partido (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  partido_id bigint not null references partido(id) on delete cascade,
  minutos smallint check (minutos between 0 and 200),
  sprints smallint check (sprints >= 0),
  unique (jugador_id, partido_id));
create table datos_fisicos_entreno (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  entrenamiento_id bigint not null references entrenamiento(id) on delete cascade,
  minutos smallint check (minutos between 0 and 200),
  sprints smallint check (sprints >= 0),
  unique (jugador_id, entrenamiento_id));

insert into wellness_pre_partido (jugador_id, partido_id, cansancio, dolor_muscular, fatiga)
  select jugador_id, partido_id, cansancio, dolor_muscular, fatiga from juega where coalesce(cansancio, dolor_muscular, fatiga) is not null;
insert into wellness_pre_entreno (jugador_id, entrenamiento_id, cansancio, dolor_muscular, fatiga)
  select jugador_id, entrenamiento_id, cansancio, dolor_muscular, fatiga from entrena where coalesce(cansancio, dolor_muscular, fatiga) is not null;
insert into rpe_partido (jugador_id, partido_id, esfuerzo_percibido)
  select jugador_id, partido_id, esfuerzo_percibido from juega where esfuerzo_percibido is not null;
insert into rpe_entreno (jugador_id, entrenamiento_id, esfuerzo_percibido)
  select jugador_id, entrenamiento_id, esfuerzo_percibido from entrena where esfuerzo_percibido is not null;
insert into datos_fisicos_partido (jugador_id, partido_id, minutos, sprints)
  select jugador_id, partido_id, minutos, sprints from juega where coalesce(minutos, sprints) is not null;
insert into datos_fisicos_entreno (jugador_id, entrenamiento_id, minutos, sprints)
  select jugador_id, entrenamiento_id, minutos, sprints from entrena where coalesce(minutos, sprints) is not null;

drop view carga_ua;
alter table juega   drop column cansancio, drop column dolor_muscular, drop column fatiga, drop column esfuerzo_percibido, drop column minutos, drop column sprints;
alter table entrena drop column cansancio, drop column dolor_muscular, drop column fatiga, drop column esfuerzo_percibido, drop column minutos, drop column sprints;

create view carga_ua with (security_invoker = true) as
select r.jugador_id, p.fecha, 'partido'::text as tipo, r.partido_id as sesion_id, r.esfuerzo_percibido, d.minutos, r.esfuerzo_percibido * d.minutos as carga_ua
from rpe_partido r join datos_fisicos_partido d using (jugador_id, partido_id) join partido p on p.id = r.partido_id where d.minutos is not null
union all
select r.jugador_id, e.fecha, 'entreno', r.entrenamiento_id, r.esfuerzo_percibido, d.minutos, r.esfuerzo_percibido * d.minutos
from rpe_entreno r join datos_fisicos_entreno d using (jugador_id, entrenamiento_id) join entrenamiento e on e.id = r.entrenamiento_id where d.minutos is not null;

do $$ declare t text; begin
  foreach t in array array['wellness_pre_partido','wellness_pre_entreno','rpe_partido','rpe_entreno','datos_fisicos_partido','datos_fisicos_entreno'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "edicion" on %I for all to authenticated using (true) with check (true)', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
    execute format('revoke all on %I from anon', t);
  end loop; end $$;
grant select on carga_ua to authenticated;
revoke all on carga_ua from anon;
