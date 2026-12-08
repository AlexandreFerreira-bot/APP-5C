-- ===================================================================
-- Modelo limpio (Editor E-R sin avisos). No se borra ningún dato:
-- lo antiguo pasa al esquema "archivo".
-- ===================================================================
create schema if not exists archivo;
revoke all on schema archivo from anon, authenticated;

-- Copias de seguridad de lo que cambia
create table archivo.partido_antes_equipo as select * from partido;
create table archivo.juega_antes   as select * from juega;
create table archivo.clasificacion_antes as select * from clasificacion;

-- 1. CLASIFICACION -> EQUIPO (cada equipo de la liga con su clasificación)
alter table clasificacion rename to equipo;
alter table equipo rename column equipo to nombre;

-- 2. PARTIDO: el rival pasa a ser clave foránea hacia EQUIPO
alter table partido add column equipo_id bigint references equipo(id);
update partido p set equipo_id = e.id from equipo e where e.nombre = p.rival;
do $$ begin
  if exists (select 1 from partido where equipo_id is null) then
    raise exception 'Hay partidos cuyo rival no está en la tabla equipo';
  end if;
end $$;
alter table partido alter column equipo_id set not null;
alter table partido drop column rival;

-- 3. JUEGA (jugador N:M partido) recoge wellness pre, RPE y datos físicos
alter table juega
  add column cansancio          smallint check (cansancio between 1 and 10),
  add column dolor_muscular     smallint check (dolor_muscular between 1 and 5),
  add column fatiga             smallint check (fatiga between 1 and 5),
  add column esfuerzo_percibido smallint check (esfuerzo_percibido between 1 and 10),
  add column minutos            smallint check (minutos between 0 and 200),
  add column sprints            smallint check (sprints >= 0);
insert into juega (jugador_id, partido_id)
select jugador_id, partido_id from datos_fisicos where partido_id is not null
union select jugador_id, partido_id from rpe where partido_id is not null
union select jugador_id, partido_id from wellness_pre where partido_id is not null
except select jugador_id, partido_id from juega;
update juega j set minutos = d.minutos, sprints = d.sprints from datos_fisicos d where d.jugador_id = j.jugador_id and d.partido_id = j.partido_id;
update juega j set esfuerzo_percibido = r.esfuerzo_percibido from rpe r where r.jugador_id = j.jugador_id and r.partido_id = j.partido_id;
update juega j set cansancio = w.cansancio, dolor_muscular = w.dolor_muscular, fatiga = w.fatiga from wellness_pre w where w.jugador_id = j.jugador_id and w.partido_id = j.partido_id;

-- 4. ENTRENA (jugador N:M entrenamiento) con los mismos datos de la sesión
create table entrena (
  jugador_id          bigint not null references jugador(id) on delete cascade,
  entrenamiento_id    bigint not null references entrenamiento(id) on delete cascade,
  cansancio           smallint check (cansancio between 1 and 10),
  dolor_muscular      smallint check (dolor_muscular between 1 and 5),
  fatiga              smallint check (fatiga between 1 and 5),
  esfuerzo_percibido  smallint check (esfuerzo_percibido between 1 and 10),
  minutos             smallint check (minutos between 0 and 200),
  sprints             smallint check (sprints >= 0),
  primary key (jugador_id, entrenamiento_id)
);
insert into entrena (jugador_id, entrenamiento_id)
select jugador_id, entrenamiento_id from datos_fisicos where entrenamiento_id is not null
union select jugador_id, entrenamiento_id from rpe where entrenamiento_id is not null
union select jugador_id, entrenamiento_id from wellness_pre where entrenamiento_id is not null;
update entrena x set minutos = d.minutos, sprints = d.sprints from datos_fisicos d where d.jugador_id = x.jugador_id and d.entrenamiento_id = x.entrenamiento_id;
update entrena x set esfuerzo_percibido = r.esfuerzo_percibido from rpe r where r.jugador_id = x.jugador_id and r.entrenamiento_id = x.entrenamiento_id;
update entrena x set cansancio = w.cansancio, dolor_muscular = w.dolor_muscular, fatiga = w.fatiga from wellness_pre w where w.jugador_id = x.jugador_id and w.entrenamiento_id = x.entrenamiento_id;

-- 5. Las tablas sueltas antiguas se guardan en "archivo"
drop view if exists carga_ua;
alter table wellness_pre  set schema archivo;
alter table rpe           set schema archivo;
alter table datos_fisicos set schema archivo;
alter table if exists juega_v1        set schema archivo;
alter table if exists wellness_pre_v1 set schema archivo;
alter table if exists jugador_v1      set schema archivo;
alter table if exists partido_v1      set schema archivo;

-- 6. Carga UA = RPE x minutos (vista calculada)
create view carga_ua with (security_invoker = true) as
select j.jugador_id, p.fecha, 'partido'::text as tipo, j.partido_id as sesion_id,
       j.esfuerzo_percibido, j.minutos, j.esfuerzo_percibido * j.minutos as carga_ua
from juega j join partido p on p.id = j.partido_id
where j.esfuerzo_percibido is not null and j.minutos is not null
union all
select x.jugador_id, e.fecha, 'entreno', x.entrenamiento_id,
       x.esfuerzo_percibido, x.minutos, x.esfuerzo_percibido * x.minutos
from entrena x join entrenamiento e on e.id = x.entrenamiento_id
where x.esfuerzo_percibido is not null and x.minutos is not null;

-- 7. Seguridad: solo con sesión iniciada
alter table entrena enable row level security;
create policy "edicion" on entrena for all to authenticated using (true) with check (true);
grant select, insert, update, delete on entrena to authenticated;
revoke all on entrena from anon;
grant select on carga_ua to authenticated;
revoke all on carga_ua from anon;
