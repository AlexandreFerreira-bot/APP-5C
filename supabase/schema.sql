-- =====================================================================
--  QUINTO DATO — Esquema de base de datos (Supabase / PostgreSQL)
--  Es el paso a tablas del modelo E-R de modelo/modelo-er.json (Modelo1 corregido,
--  hecho con el Editor E-R, sin avisos de revisión): 9 entidades, 15 correspondencias, 19 tablas.
--  Uso en un proyecto vacío: SQL Editor > New query > pegar TODO > Run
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

-- Equipos de la liga con su clasificación (se edita a mano desde la app)
create table equipo (
  id         bigint generated always as identity primary key,
  nombre     text not null unique,
  puntos     smallint not null default 0 check (puntos >= 0),
  pj         smallint not null default 0 check (pj between 0 and 26),
  pg         smallint not null default 0 check (pg >= 0),
  pe         smallint not null default 0 check (pe >= 0),
  pp         smallint not null default 0 check (pp >= 0),
  gf         smallint check (gf >= 0),
  gc         smallint check (gc >= 0),
  es_nuestro boolean not null default false,
  -- puntos…gc son la clasificación de partida hasta esta jornada; lo posterior lo suma la app
  jornada_base smallint not null default 0 check (jornada_base between 0 and 26)
);

-- SE ENFRENTA (Equipo 1:N Partido, obligatoria en Partido) → equipo_id en partido
create table partido (
  id               bigint generated always as identity primary key,
  jornada          smallint check (jornada between 1 and 26),
  fecha            date not null,
  hora             time,
  lugar            text,
  condicion        text check (condicion in ('local','visitante')),
  goles_a_favor    smallint check (goles_a_favor >= 0),
  goles_en_contra  smallint check (goles_en_contra >= 0),
  equipo_id        bigint not null references equipo(id)
);
create unique index partido_jornada_unica on partido (jornada) where jornada is not null;

-- Partidos de la liga entre los demás equipos (el nuestro va en "partido")
-- PARTIDO_LIGA: Equipo N:M Equipo (local y visitante) → tabla con los dos equipos como clave
create table partido_liga (
  equipo_local_id      bigint not null references equipo(id),
  equipo_visitante_id  bigint not null references equipo(id),
  jornada              smallint not null check (jornada between 1 and 26),
  goles_local          smallint check (goles_local >= 0),
  goles_visitante      smallint check (goles_visitante >= 0),
  primary key (equipo_local_id, equipo_visitante_id),
  check (equipo_local_id <> equipo_visitante_id),
  unique (jornada, equipo_local_id),
  unique (jornada, equipo_visitante_id)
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
  duracion    smallint check (duracion > 0),
  intensidad  text check (intensidad in ('baja','media','alta'))
);

-- RELLENA (Jugador 1:N Wellness_diario, obligatoria) → jugador_id en wellness_diario
-- Escala 1-5, 5 = mejor estado en todo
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

-- ---------------------------------------------------------------
-- CORRESPONDENCIAS N:M → tabla propia, clave = las dos claves
-- ---------------------------------------------------------------
-- JUEGA: Jugador N:M Partido (jugó ese partido: goles y tarjetas)
create table juega (
  jugador_id          bigint not null references jugador(id) on delete cascade,
  partido_id          bigint not null references partido(id) on delete cascade,
  goles               smallint not null default 0 check (goles >= 0),
  tarjetas_amarillas  smallint not null default 0 check (tarjetas_amarillas between 0 and 2),
  tarjetas_rojas      smallint not null default 0 check (tarjetas_rojas between 0 and 1),
  primary key (jugador_id, partido_id)
);

-- ENTRENA: Jugador N:M Entrenamiento (asistió a ese entreno)
create table entrena (
  jugador_id          bigint not null references jugador(id) on delete cascade,
  entrenamiento_id    bigint not null references entrenamiento(id) on delete cascade,
  primary key (jugador_id, entrenamiento_id)
);

-- TIENE: Entrenamiento N:M Tarea
create table tiene (
  entrenamiento_id  bigint not null references entrenamiento(id) on delete cascade,
  tarea_id          bigint not null references tarea(id) on delete cascade,
  orden             smallint not null default 1,
  primary key (entrenamiento_id, tarea_id)
);

-- ---------------------------------------------------------------
-- WELLNESS PRE, RPE y DATOS FÍSICOS (como en el Modelo1): una entidad cada una
-- VALORA / PUNTÚA / REGISTRA: Jugador 1:N (obligatoria) → jugador_id en la entidad
-- Wellness pre: cansancio 1 nada – 10 agotado · dolor 1 mucho – 5 nada · fatiga 1 muy cansado – 5 fresco
-- RPE (esfuerzo_percibido) 1-10 tras la sesión
-- ---------------------------------------------------------------
create table wellness_pre (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  cansancio smallint check (cansancio between 1 and 10),
  dolor_muscular smallint check (dolor_muscular between 1 and 5),
  fatiga smallint check (fatiga between 1 and 5));
create table rpe (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  esfuerzo_percibido smallint not null check (esfuerzo_percibido between 1 and 10));
create table datos_fisicos (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references jugador(id) on delete cascade,
  minutos smallint check (minutos between 0 and 200),
  sprints smallint check (sprints >= 0));

-- CONLLEVA: Partido o Entrenamiento 1:N (opcional: cada registro es de un partido O de un entreno)
-- Regla 5: 1:N opcional → tabla propia; su clave es la del lado N
create table conlleva_wp_partido  (wellness_pre_id  bigint primary key references wellness_pre(id)  on delete cascade, partido_id       bigint not null references partido(id)       on delete cascade);
create table conlleva_wp_entreno  (wellness_pre_id  bigint primary key references wellness_pre(id)  on delete cascade, entrenamiento_id bigint not null references entrenamiento(id) on delete cascade);
create table conlleva_rpe_partido (rpe_id           bigint primary key references rpe(id)           on delete cascade, partido_id       bigint not null references partido(id)       on delete cascade);
create table conlleva_rpe_entreno (rpe_id           bigint primary key references rpe(id)           on delete cascade, entrenamiento_id bigint not null references entrenamiento(id) on delete cascade);
create table conlleva_df_partido  (datos_fisicos_id bigint primary key references datos_fisicos(id) on delete cascade, partido_id       bigint not null references partido(id)       on delete cascade);
create table conlleva_df_entreno  (datos_fisicos_id bigint primary key references datos_fisicos(id) on delete cascade, entrenamiento_id bigint not null references entrenamiento(id) on delete cascade);

-- ---------------------------------------------------------------
-- VISTA: carga UA = RPE × minutos (dato derivado, no se guarda)
-- ---------------------------------------------------------------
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

-- ---------------------------------------------------------------
-- SEGURIDAD (RLS): datos de menores → solo usuarios con sesión
-- iniciada pueden ver, añadir, editar o borrar.
-- ---------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['jugador','equipo','partido','partido_liga','entrenamiento','tarea',
                           'wellness_diario','juega','entrena','tiene',
                           'wellness_pre','rpe','datos_fisicos','conlleva_wp_partido','conlleva_wp_entreno',
                           'conlleva_rpe_partido','conlleva_rpe_entreno','conlleva_df_partido','conlleva_df_entreno']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "edicion" on %I for all to authenticated using (true) with check (true)', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
    execute format('revoke all on %I from anon', t);
  end loop;
end $$;
grant select on carga_ua to authenticated;
revoke all on carga_ua from anon;

-- MENSAJE: el jugador escribe al cuerpo técnico (JUGADOR 1:N MENSAJE)
create table if not exists public.mensaje (
  id bigint generated always as identity primary key,
  jugador_id bigint not null references public.jugador(id) on delete cascade,
  fecha timestamptz not null default now(),
  texto text not null check (length(texto) between 1 and 1000),
  leido boolean not null default false
);
alter table public.mensaje enable row level security;
revoke all on public.mensaje from anon;
grant select, insert, update, delete on public.mensaje to authenticated;
create policy mensaje_autenticados on public.mensaje for all to authenticated using (true) with check (true);
