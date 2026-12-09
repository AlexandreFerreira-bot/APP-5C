-- =====================================================================
--  QUINTO DATO — Datos de prueba FICTICIOS (nombres inventados)
--  Ejecutar DESPUÉS de schema.sql. No contiene datos reales.
-- =====================================================================
select setseed(0.5);

insert into jugador (nombre, apellidos, dorsal, posicion, edad) values
  ('Mateo','Ficticio Uno',1,'Portero',13), ('Lucas','Ficticio Dos',3,'Cierre',13),
  ('Bruno','Ficticio Tres',4,'Cierre',13), ('Iker','Ficticio Cuatro',5,'Ala',13),
  ('Thiago','Ficticio Cinco',7,'Ala',13),  ('Martín','Ficticio Seis',8,'Ala-cierre',13),
  ('Nico','Ficticio Siete',9,'Pívot',13),  ('Pablo','Ficticio Ocho',10,'Ala-pívot',13),
  ('Hugo','Ficticio Nueve',11,'Pívot',13), ('Dani','Ficticio Diez',13,'Portero',13);

insert into equipo (nombre, puntos, pj, pg, pe, pp, gf, gc, es_nuestro) values
  ('5 Coruña FS',7,4,2,1,1,13,11,true), ('Equipo Rival A',9,4,3,0,1,12,8,false),
  ('Equipo Rival B',6,4,2,0,2,9,9,false), ('Equipo Rival C',4,4,1,1,2,10,12,false),
  ('Equipo Rival D',3,4,1,0,3,6,10,false);

insert into partido (jornada, fecha, hora, lugar, condicion, goles_a_favor, goles_en_contra, equipo_id)
select v.j, v.f::date, v.h::time, v.l, v.c, v.gf, v.gc, e.id
from (values
  (1,'2026-11-08','10:00','Novo Mesoiro','local',4,2,'Equipo Rival A'),
  (2,'2026-11-15','12:30',null,'visitante',1,3,'Equipo Rival B'),
  (3,'2026-11-22','10:00','Novo Mesoiro','local',5,5,'Equipo Rival C'),
  (4,'2026-11-29','11:00',null,'visitante',3,1,'Equipo Rival D')) v(j,f,h,l,c,gf,gc,rival)
join equipo e on e.nombre = v.rival;

insert into entrenamiento (fecha, hora, lugar, objetivo) values
  ('2026-11-04','18:00','Novo Mesoiro','Salida de presión'),
  ('2026-11-06','18:00','Novo Mesoiro','Finalización'),
  ('2026-11-11','18:00','Novo Mesoiro','Defensa 1x1'),
  ('2026-11-13','18:00','Novo Mesoiro','Ataque posicional 3-1'),
  ('2026-11-18','18:00','Novo Mesoiro','Transiciones'),
  ('2026-11-20','18:00','Novo Mesoiro','Balón parado');

insert into tarea (nombre, parte, duracion, intensidad) values
  ('Rondo 4x1','calentamiento',10,'media'),
  ('Rueda de finalización','principal',15,'alta'),
  ('Partido condicionado 4x4','principal',20,'alta'),
  ('Estiramientos','vuelta a la calma',7,'baja');

insert into tiene (entrenamiento_id, tarea_id, orden)
select e.id, t.id, t.id from entrenamiento e cross join tarea t;

-- Cada jugador en cada partido y en cada entreno, con sus datos
insert into juega (jugador_id, partido_id, goles, tarjetas_amarillas)
select j.id, p.id, case when j.posicion = 'Portero' then 0 else floor(random()*2.2)::int end, case when random() < 0.1 then 1 else 0 end
from jugador j cross join partido p;
insert into entrena (jugador_id, entrenamiento_id) select j.id, e.id from jugador j cross join entrenamiento e;
-- Wellness pre, RPE y datos físicos: una fila por jugador y sesión + su CONLLEVA
do $$ declare r record; nid bigint; begin
  for r in select jugador_id, partido_id from juega loop
    insert into wellness_pre (jugador_id, cansancio, dolor_muscular, fatiga) values (r.jugador_id, 1 + floor(random()*10), 1 + floor(random()*5), 1 + floor(random()*5)) returning id into nid;
    insert into conlleva_wp_partido values (nid, r.partido_id);
    insert into rpe (jugador_id, esfuerzo_percibido) values (r.jugador_id, 6 + floor(random()*5)) returning id into nid;
    insert into conlleva_rpe_partido values (nid, r.partido_id);
    insert into datos_fisicos (jugador_id, minutos, sprints) values (r.jugador_id, 5 + floor(random()*30), floor(random()*25)) returning id into nid;
    insert into conlleva_df_partido values (nid, r.partido_id);
  end loop;
  for r in select jugador_id, entrenamiento_id from entrena loop
    insert into wellness_pre (jugador_id, cansancio, dolor_muscular, fatiga) values (r.jugador_id, 1 + floor(random()*10), 1 + floor(random()*5), 1 + floor(random()*5)) returning id into nid;
    insert into conlleva_wp_entreno values (nid, r.entrenamiento_id);
    insert into rpe (jugador_id, esfuerzo_percibido) values (r.jugador_id, 4 + floor(random()*5)) returning id into nid;
    insert into conlleva_rpe_entreno values (nid, r.entrenamiento_id);
    insert into datos_fisicos (jugador_id, minutos, sprints) values (r.jugador_id, 75 + floor(random()*16), floor(random()*25)) returning id into nid;
    insert into conlleva_df_entreno values (nid, r.entrenamiento_id);
  end loop;
end $$;

insert into wellness_diario (jugador_id, fecha, fatiga, calidad_sueno, dolor_muscular, estres, estado_animo)
select j.id, d::date, 1 + floor(random()*5), 1 + floor(random()*5), 1 + floor(random()*5),
       1 + floor(random()*5), 1 + floor(random()*5)
from jugador j cross join generate_series(date '2026-11-23', date '2026-11-29', interval '1 day') d;
