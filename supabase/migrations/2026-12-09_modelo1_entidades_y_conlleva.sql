-- Estilo Modelo1: WELLNESS PRE, RPE y DATOS FÍSICOS como una entidad cada una,
-- unidas a PARTIDO o a ENTRENAMIENTO por CONLLEVA (1:N opcional → tabla propia, regla 5)
create table archivo.wpp_antes as select * from wellness_pre_partido;
create table archivo.wpe_antes as select * from wellness_pre_entreno;
create table archivo.rpp_antes as select * from rpe_partido;
create table archivo.rpe_antes as select * from rpe_entreno;
create table archivo.dfp_antes as select * from datos_fisicos_partido;
create table archivo.dfe_antes as select * from datos_fisicos_entreno;

create table wellness_pre (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  cansancio smallint check (cansancio between 1 and 10),
  dolor_muscular smallint check (dolor_muscular between 1 and 5),
  fatiga smallint check (fatiga between 1 and 5),
  _tipo text, _sesion bigint);
create table rpe (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  esfuerzo_percibido smallint not null check (esfuerzo_percibido between 1 and 10),
  _tipo text, _sesion bigint);
create table datos_fisicos (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  minutos smallint check (minutos between 0 and 200),
  sprints smallint check (sprints >= 0),
  _tipo text, _sesion bigint);

-- CONLLEVA: la clave es la del lado N (cada registro va a una sola sesión)
create table conlleva_wp_partido  (wellness_pre_id  bigint primary key references wellness_pre(id)  on delete cascade, partido_id       bigint not null references partido(id)       on delete cascade);
create table conlleva_wp_entreno  (wellness_pre_id  bigint primary key references wellness_pre(id)  on delete cascade, entrenamiento_id bigint not null references entrenamiento(id) on delete cascade);
create table conlleva_rpe_partido (rpe_id           bigint primary key references rpe(id)           on delete cascade, partido_id       bigint not null references partido(id)       on delete cascade);
create table conlleva_rpe_entreno (rpe_id           bigint primary key references rpe(id)           on delete cascade, entrenamiento_id bigint not null references entrenamiento(id) on delete cascade);
create table conlleva_df_partido  (datos_fisicos_id bigint primary key references datos_fisicos(id) on delete cascade, partido_id       bigint not null references partido(id)       on delete cascade);
create table conlleva_df_entreno  (datos_fisicos_id bigint primary key references datos_fisicos(id) on delete cascade, entrenamiento_id bigint not null references entrenamiento(id) on delete cascade);

insert into wellness_pre (jugador_id, cansancio, dolor_muscular, fatiga, _tipo, _sesion)
  select jugador_id, cansancio, dolor_muscular, fatiga, 'p', partido_id from wellness_pre_partido
  union all select jugador_id, cansancio, dolor_muscular, fatiga, 'e', entrenamiento_id from wellness_pre_entreno;
insert into rpe (jugador_id, esfuerzo_percibido, _tipo, _sesion)
  select jugador_id, esfuerzo_percibido, 'p', partido_id from rpe_partido
  union all select jugador_id, esfuerzo_percibido, 'e', entrenamiento_id from rpe_entreno;
insert into datos_fisicos (jugador_id, minutos, sprints, _tipo, _sesion)
  select jugador_id, minutos, sprints, 'p', partido_id from datos_fisicos_partido
  union all select jugador_id, minutos, sprints, 'e', entrenamiento_id from datos_fisicos_entreno;
insert into conlleva_wp_partido  select id, _sesion from wellness_pre  where _tipo = 'p';
insert into conlleva_wp_entreno  select id, _sesion from wellness_pre  where _tipo = 'e';
insert into conlleva_rpe_partido select id, _sesion from rpe           where _tipo = 'p';
insert into conlleva_rpe_entreno select id, _sesion from rpe           where _tipo = 'e';
insert into conlleva_df_partido  select id, _sesion from datos_fisicos where _tipo = 'p';
insert into conlleva_df_entreno  select id, _sesion from datos_fisicos where _tipo = 'e';
alter table wellness_pre  drop column _tipo, drop column _sesion;
alter table rpe           drop column _tipo, drop column _sesion;
alter table datos_fisicos drop column _tipo, drop column _sesion;

drop view carga_ua;
drop table wellness_pre_partido, wellness_pre_entreno, rpe_partido, rpe_entreno, datos_fisicos_partido, datos_fisicos_entreno;

create view carga_ua with (security_invoker = true) as
select r.jugador_id, p.fecha, 'partido'::text as tipo, cr.partido_id as sesion_id, r.esfuerzo_percibido, d.minutos, r.esfuerzo_percibido * d.minutos as carga_ua
from rpe r join conlleva_rpe_partido cr on cr.rpe_id = r.id
join conlleva_df_partido cd on cd.partido_id = cr.partido_id join datos_fisicos d on d.id = cd.datos_fisicos_id and d.jugador_id = r.jugador_id
join partido p on p.id = cr.partido_id where d.minutos is not null
union all
select r.jugador_id, e.fecha, 'entreno', cr.entrenamiento_id, r.esfuerzo_percibido, d.minutos, r.esfuerzo_percibido * d.minutos
from rpe r join conlleva_rpe_entreno cr on cr.rpe_id = r.id
join conlleva_df_entreno cd on cd.entrenamiento_id = cr.entrenamiento_id join datos_fisicos d on d.id = cd.datos_fisicos_id and d.jugador_id = r.jugador_id
join entrenamiento e on e.id = cr.entrenamiento_id where d.minutos is not null;

do $$ declare t text; begin
  foreach t in array array['wellness_pre','rpe','datos_fisicos','conlleva_wp_partido','conlleva_wp_entreno','conlleva_rpe_partido','conlleva_rpe_entreno','conlleva_df_partido','conlleva_df_entreno'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "edicion" on %I for all to authenticated using (true) with check (true)', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
    execute format('revoke all on %I from anon', t);
  end loop; end $$;
grant select on carga_ua to authenticated;
revoke all on carga_ua from anon;
