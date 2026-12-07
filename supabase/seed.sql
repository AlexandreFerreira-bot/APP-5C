-- =====================================================================
--  QUINTO DATO — Datos de prueba FICTICIOS (nombres inventados)
--  Ejecutar DESPUÉS de schema.sql, en SQL Editor > New query > Run.
--  No contiene datos reales de ningún jugador.
-- =====================================================================
select setseed(0.5);

insert into jugador (nombre, apellidos, dorsal, posicion, edad) values
  ('Mateo','Ficticio Uno',1,'Portero',13), ('Lucas','Ficticio Dos',3,'Cierre',13),
  ('Bruno','Ficticio Tres',4,'Cierre',13), ('Iker','Ficticio Cuatro',5,'Ala',13),
  ('Thiago','Ficticio Cinco',7,'Ala',13),  ('Martín','Ficticio Seis',8,'Ala',13),
  ('Nico','Ficticio Siete',9,'Pívot',13),  ('Pablo','Ficticio Ocho',10,'Ala-pívot',13),
  ('Hugo','Ficticio Nueve',11,'Pívot',13), ('Dani','Ficticio Diez',13,'Portero',13);

insert into partido (jornada, fecha, hora, lugar, rival, condicion, goles_a_favor, goles_en_contra) values
  (1,'2026-11-08','10:00','Novo Mesoiro','Equipo Rival A','local',4,2),
  (2,'2026-11-15','12:30','Pabellón visitante','Equipo Rival B','visitante',1,3),
  (3,'2026-11-22','10:00','Novo Mesoiro','Equipo Rival C','local',5,5),
  (4,'2026-11-29','11:00','Pabellón visitante','Equipo Rival D','visitante',3,1);

insert into entrenamiento (fecha, hora, lugar, objetivo) values
  ('2026-11-04','18:00','Novo Mesoiro','Salida de presión'),
  ('2026-11-06','18:00','Novo Mesoiro','Finalización'),
  ('2026-11-11','18:00','Novo Mesoiro','Defensa 1x1'),
  ('2026-11-13','18:00','Novo Mesoiro','Ataque posicional 3-1'),
  ('2026-11-18','18:00','Novo Mesoiro','Transiciones'),
  ('2026-11-20','18:00','Novo Mesoiro','Balón parado'),
  ('2026-11-25','18:00','Novo Mesoiro','Juego de portero-jugador'),
  ('2026-11-27','18:00','Novo Mesoiro','Presión alta');

insert into tarea (nombre, parte, duracion, intensidad) values
  ('Rondo 4x1','calentamiento',10,'media'),
  ('Movilidad articular','calentamiento',8,'baja'),
  ('Rueda de finalización','principal',15,'alta'),
  ('Partido condicionado 4x4','principal',20,'alta'),
  ('Superioridad 3x2','principal',15,'alta'),
  ('Estiramientos','vuelta a la calma',7,'baja');

-- Cada entreno: calentamiento + 2 tareas principales + vuelta a la calma
insert into tiene (entrenamiento_id, tarea_id, orden)
select e.id, t.id, row_number() over (partition by e.id order by t.id)
from entrenamiento e
join tarea t on t.parte <> 'principal' and t.nombre in ('Rondo 4x1','Estiramientos')
             or t.id in (3 + e.id % 3, 3 + (e.id + 1) % 3);

-- Estadísticas de partido
insert into juega (jugador_id, partido_id, goles, asistencias, tarjetas_amarillas)
select j.id, p.id,
       case when j.posicion = 'Portero' then 0 else floor(random()*2.2)::int end,
       floor(random()*2)::int,
       case when random() < 0.1 then 1 else 0 end
from jugador j cross join partido p;

-- Wellness pre, RPE y datos físicos de cada sesión
do $$
declare j record; s record;
begin
  for j in select id from jugador loop
    for s in select id, 'p' as tipo from partido union all select id, 'e' from entrenamiento loop
      insert into wellness_pre (jugador_id, partido_id, entrenamiento_id, cansancio, dolor_muscular, fatiga)
      values (j.id, case when s.tipo='p' then s.id end, case when s.tipo='e' then s.id end,
              1 + floor(random()*5), 1 + floor(random()*4), 1 + floor(random()*5));
      insert into rpe (jugador_id, partido_id, entrenamiento_id, esfuerzo_percibido)
      values (j.id, case when s.tipo='p' then s.id end, case when s.tipo='e' then s.id end,
              case when s.tipo='p' then 6 + floor(random()*5) else 4 + floor(random()*5) end);
      insert into datos_fisicos (jugador_id, partido_id, entrenamiento_id, minutos, sprints)
      values (j.id, case when s.tipo='p' then s.id end, case when s.tipo='e' then s.id end,
              case when s.tipo='p' then 5 + floor(random()*30) else 75 + floor(random()*16) end,
              floor(random()*25));
    end loop;
  end loop;
end $$;

-- Wellness diario de la última semana
insert into wellness_diario (jugador_id, fecha, fatiga, calidad_sueno, dolor_muscular, estres, estado_animo)
select j.id, d::date,
       1 + floor(random()*5), 1 + floor(random()*5), 1 + floor(random()*5),
       1 + floor(random()*5), 1 + floor(random()*5)
from jugador j cross join generate_series(date '2026-11-23', date '2026-11-29', interval '1 day') d;

insert into clasificacion (equipo, puntos, pj, pg, pe, pp, gf, gc, es_nuestro) values
  ('5 Coruña FS',7,4,2,1,1,13,11,true), ('Equipo Rival A',9,4,3,0,1,12,8,false),
  ('Equipo Rival B',6,4,2,0,2,9,9,false), ('Equipo Rival C',4,4,1,1,2,10,12,false),
  ('Equipo Rival D',3,4,1,0,3,6,10,false);
