-- =====================================================================
--  Esquema para Supabase — App 5 Coruña FS
--  Pegar entero en: Supabase > SQL Editor > New query > Run
-- =====================================================================

-- ---------------------------------------------------------------
-- 1. JUGADOR
-- ---------------------------------------------------------------
create table jugador (
  id               bigint generated always as identity primary key,
  nombre           text not null,
  apellidos        text not null,
  dorsal           smallint check (dorsal between 1 and 99),
  posicion         text check (posicion in ('portero','cierre','ala','pivot','universal')),
  fecha_nacimiento date,               -- mejor que guardar EDAD (se calcula sola)
  creado_en        timestamptz default now()
);

-- ---------------------------------------------------------------
-- 2. PARTIDO
-- ---------------------------------------------------------------
create table partido (
  id               bigint generated always as identity primary key,
  fecha            date not null,
  hora             time,
  lugar            text,
  rival            text not null,
  condicion        text check (condicion in ('local','visitante')),
  goles_a_favor    smallint default 0 check (goles_a_favor >= 0),
  goles_en_contra  smallint default 0 check (goles_en_contra >= 0),
  creado_en        timestamptz default now()
);

-- ---------------------------------------------------------------
-- 3. JUEGA  (relación N:M Jugador <-> Partido, con sus atributos)
--    Fecha y hora NO se repiten aquí: ya están en partido.
-- ---------------------------------------------------------------
create table juega (
  jugador_id       bigint not null references jugador(id) on delete cascade,
  partido_id       bigint not null references partido(id) on delete cascade,
  goles            smallint default 0 check (goles >= 0),
  asistencias      smallint default 0 check (asistencias >= 0),
  tarjetas_amarillas smallint default 0 check (tarjetas_amarillas between 0 and 2),
  tarjetas_rojas   smallint default 0 check (tarjetas_rojas between 0 and 1),
  primary key (jugador_id, partido_id)   -- un jugador, una fila por partido
);

-- ---------------------------------------------------------------
-- 4. WELLNESS  (relación 1:N Jugador -> Wellness = "Valora")
--    Sirve para pre y post, en partido o en entreno.
-- ---------------------------------------------------------------
create table wellness (
  id               bigint generated always as identity primary key,
  jugador_id       bigint not null references jugador(id) on delete cascade,
  partido_id       bigint references partido(id) on delete set null, -- null = entreno
  fecha            date not null default current_date,
  hora             time default localtime,
  momento          text not null check (momento in ('pre','post')),
  cansancio        smallint check (cansancio between 1 and 5),
  dolor_muscular   smallint check (dolor_muscular between 1 and 5),
  fatiga           smallint check (fatiga between 1 and 5),
  sueno            smallint check (sueno between 1 and 5),
  creado_en        timestamptz default now()
);

create index on wellness (jugador_id, fecha);
create index on juega (partido_id);

-- ---------------------------------------------------------------
-- 5. SEGURIDAD (RLS) — solo usuarios con sesión iniciada
--    Son datos de jugadores (muchos menores): nunca dejarlos públicos.
-- ---------------------------------------------------------------
alter table jugador  enable row level security;
alter table partido  enable row level security;
alter table juega    enable row level security;
alter table wellness enable row level security;

create policy "staff_todo" on jugador  for all to authenticated using (true) with check (true);
create policy "staff_todo" on partido  for all to authenticated using (true) with check (true);
create policy "staff_todo" on juega    for all to authenticated using (true) with check (true);
create policy "staff_todo" on wellness for all to authenticated using (true) with check (true);

-- ---------------------------------------------------------------
-- 6. DATOS DE PRUEBA (borrar si no los quieres)
-- ---------------------------------------------------------------
insert into jugador (nombre, apellidos, dorsal, posicion) values
  ('Hugo','Pérez',7,'ala'), ('Leo','García',1,'portero');

insert into partido (fecha, hora, lugar, rival, condicion, goles_a_favor, goles_en_contra)
values ('2026-11-29','10:00','Novo Mesoiro','Rival FS','local',4,2);

insert into juega (jugador_id, partido_id, goles, asistencias) values (1,1,2,1);

insert into wellness (jugador_id, partido_id, momento, cansancio, dolor_muscular, fatiga, sueno)
values (1,1,'pre',2,1,2,4);

-- Consulta útil: goles y asistencias totales por jugador
-- select j.nombre, j.apellidos, sum(g.goles) goles, sum(g.asistencias) asist, count(*) partidos
-- from jugador j join juega g on g.jugador_id = j.id
-- group by j.id order by goles desc;
