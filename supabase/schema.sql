-- =====================================================================
--  QUINTO DATO — Esquema de base de datos (Supabase / PostgreSQL)
--  Basado en el modelo E-C "Modelo1" del grupo.
--  Uso: Supabase > SQL Editor > New query > pegar TODO > Run
--  (Se ejecuta una sola vez en un proyecto vacío.)
-- =====================================================================

-- ---------------------------------------------------------------
-- ENTIDADES
-- ---------------------------------------------------------------
create table jugador (
  id         bigint generated always as identity primary key,
  nombre     text not null,
  apellidos  text not null,
  dorsal     smallint check (dorsal between 1 and 99),
  posicion   text check (posicion in ('Portero','Cierre','Ala-cierre','Ala','Ala-pívot','Pívot')),
  edad       smallint check (edad between 5 and 60)
);

create table partido (
  id               bigint generated always as identity primary key,
  jornada          smallint check (jornada between 1 and 26),   -- liga de 26 jornadas
  fecha            date not null,
  hora             time,
  lugar            text,
  rival            text not null,
  condicion        text check (condicion in ('local','visitante')),
  goles_a_favor    smallint check (goles_a_favor >= 0),
  goles_en_contra  smallint check (goles_en_contra >= 0)
);

create table entrenamiento (
  id        bigint generated always as identity primary key,
  fecha     date not null,
  hora      time,
  lugar     text,
  objetivo  text
);

create table tarea (
  id          bigint generated always as identity primary key,
  nombre      text not null,
  parte       text check (parte in ('calentamiento','principal','vuelta a la calma')),
  duracion    smallint check (duracion > 0),           -- minutos
  intensidad  text check (intensidad in ('baja','media','alta'))
);

-- ---------------------------------------------------------------
-- RELACIONES M:N  (tabla propia con las dos claves — regla 6)
-- ---------------------------------------------------------------
-- JUEGA: Jugador M:N Partido
create table juega (
  jugador_id          bigint not null references jugador(id) on delete cascade,
  partido_id          bigint not null references partido(id) on delete cascade,
  goles               smallint not null default 0 check (goles >= 0),
  asistencias         smallint not null default 0 check (asistencias >= 0),
  tarjetas_amarillas  smallint not null default 0 check (tarjetas_amarillas between 0 and 2),
  tarjetas_rojas      smallint not null default 0 check (tarjetas_rojas between 0 and 1),
  primary key (jugador_id, partido_id)
);

-- TIENE: Entrenamiento M:N Tarea
create table tiene (
  entrenamiento_id  bigint not null references entrenamiento(id) on delete cascade,
  tarea_id          bigint not null references tarea(id) on delete cascade,
  orden             smallint not null default 1,
  primary key (entrenamiento_id, tarea_id)
);

-- ---------------------------------------------------------------
-- REGISTROS 1:N del jugador, ligados a UN partido O a UN entreno
-- (CONLLEVA). Exactamente una de las dos claves debe estar rellena.
-- Fecha y hora NO se repiten: salen del partido / entreno.
-- ---------------------------------------------------------------
-- VALORA → WELLNESS PRE
--   cansancio 1 nada – 10 agotado · dolor 1 mucho – 5 nada · fatiga 1 muy cansado – 5 fresco
create table wellness_pre (
  id                bigint generated always as identity primary key,
  jugador_id        bigint not null references jugador(id) on delete cascade,
  partido_id        bigint references partido(id) on delete cascade,
  entrenamiento_id  bigint references entrenamiento(id) on delete cascade,
  cansancio         smallint not null check (cansancio between 1 and 10),
  dolor_muscular    smallint not null check (dolor_muscular between 1 and 5),
  fatiga            smallint not null check (fatiga between 1 and 5),
  check (num_nonnulls(partido_id, entrenamiento_id) = 1)
);

-- PUNTÚA → RPE (esfuerzo percibido 1-10, después de la sesión)
create table rpe (
  id                  bigint generated always as identity primary key,
  jugador_id          bigint not null references jugador(id) on delete cascade,
  partido_id          bigint references partido(id) on delete cascade,
  entrenamiento_id    bigint references entrenamiento(id) on delete cascade,
  esfuerzo_percibido  smallint not null check (esfuerzo_percibido between 1 and 10),
  check (num_nonnulls(partido_id, entrenamiento_id) = 1)
);

-- REGISTRA → DATOS FÍSICOS
create table datos_fisicos (
  id                bigint generated always as identity primary key,
  jugador_id        bigint not null references jugador(id) on delete cascade,
  partido_id        bigint references partido(id) on delete cascade,
  entrenamiento_id  bigint references entrenamiento(id) on delete cascade,
  minutos           smallint not null check (minutos between 0 and 200),
  sprints           smallint check (sprints >= 0),
  check (num_nonnulls(partido_id, entrenamiento_id) = 1)
);

-- RELLENA → WELLNESS DIARIO (escala 1-5, 5 = mejor estado en todo; no depende de sesión)
create table wellness_diario (
  id               bigint generated always as identity primary key,
  jugador_id       bigint not null references jugador(id) on delete cascade,
  fecha            date not null default current_date,
  fatiga           smallint not null check (fatiga between 1 and 5),
  calidad_sueno    smallint not null check (calidad_sueno between 1 and 5),
  dolor_muscular   smallint not null check (dolor_muscular between 1 and 5),
  estres           smallint not null check (estres between 1 and 5),
  estado_animo     smallint not null check (estado_animo between 1 and 5),
  unique (jugador_id, fecha)
);

-- CLASIFICACIÓN de la liga (se edita a mano desde la app)
create table clasificacion (
  id         bigint generated always as identity primary key,
  equipo     text not null unique,
  puntos     smallint not null default 0 check (puntos >= 0),
  pj         smallint not null default 0 check (pj between 0 and 26),
  pg         smallint not null default 0 check (pg >= 0),
  pe         smallint not null default 0 check (pe >= 0),
  pp         smallint not null default 0 check (pp >= 0),
  gf         smallint check (gf >= 0),
  gc         smallint check (gc >= 0),
  es_nuestro boolean not null default false
);

create unique index partido_jornada_unica on partido (jornada) where jornada is not null;
-- Un registro por jugador y sesión
create unique index on wellness_pre  (jugador_id, partido_id)       where partido_id is not null;
create unique index on wellness_pre  (jugador_id, entrenamiento_id) where entrenamiento_id is not null;
create unique index on rpe           (jugador_id, partido_id)       where partido_id is not null;
create unique index on rpe           (jugador_id, entrenamiento_id) where entrenamiento_id is not null;
create unique index on datos_fisicos (jugador_id, partido_id)       where partido_id is not null;
create unique index on datos_fisicos (jugador_id, entrenamiento_id) where entrenamiento_id is not null;

-- ---------------------------------------------------------------
-- VISTA: carga UA = RPE × minutos (dato derivado, no se guarda)
-- ---------------------------------------------------------------
create view carga_ua with (security_invoker = true) as
select r.jugador_id,
       coalesce(p.fecha, e.fecha)                 as fecha,
       case when r.partido_id is not null then 'partido' else 'entreno' end as tipo,
       r.partido_id, r.entrenamiento_id,
       r.esfuerzo_percibido, d.minutos,
       r.esfuerzo_percibido * d.minutos           as carga_ua
from rpe r
join datos_fisicos d
  on d.jugador_id = r.jugador_id
 and d.partido_id       is not distinct from r.partido_id
 and d.entrenamiento_id is not distinct from r.entrenamiento_id
left join partido p       on p.id = r.partido_id
left join entrenamiento e on e.id = r.entrenamiento_id;

-- ---------------------------------------------------------------
-- SEGURIDAD (RLS)
--  Datos reales de menores: SOLO usuarios con sesión iniciada pueden
--  ver, añadir, editar o borrar. Sin sesión no se ve nada.
-- ---------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['jugador','partido','entrenamiento','tarea','juega','tiene',
                           'wellness_pre','rpe','datos_fisicos','wellness_diario','clasificacion']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "edicion" on %I for all to authenticated using (true) with check (true)', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
    execute format('revoke all on %I from anon', t);
  end loop;
end $$;
grant select on carga_ua to authenticated;
revoke all on carga_ua from anon;
