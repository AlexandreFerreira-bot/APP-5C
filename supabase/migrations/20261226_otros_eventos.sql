-- Otros partidos y entrenamientos (cadetes, selección coruñesa, selección gallega) con resultado y clasificación.
-- otra_convocatoria pasa a ser la participación de cada jugador en un evento (estaba vacía al cambiarla).
create table if not exists public.otro_evento (
  id bigint generated always as identity primary key,
  equipo text not null check (equipo in ('cadete','seleccion_coruna','seleccion_gallega')),
  tipo text not null default 'partido' check (tipo in ('partido','entrenamiento')),
  fecha date not null,
  hora time,
  lugar text,
  competicion text,
  rival text,
  goles_favor smallint check (goles_favor >= 0),
  goles_contra smallint check (goles_contra >= 0),
  notas text
);
alter table public.otra_convocatoria drop column if exists tipo, drop column if exists fecha, drop column if exists evento;
alter table public.otra_convocatoria add column if not exists evento_id bigint not null references public.otro_evento(id) on delete cascade;
alter table public.otra_convocatoria add constraint otra_convocatoria_unica unique (evento_id, jugador_id);

create table if not exists public.otra_clasificacion (
  id bigint generated always as identity primary key,
  equipo text not null check (equipo in ('cadete','seleccion_coruna','seleccion_gallega')),
  competicion text not null,
  posicion smallint,
  nombre_equipo text not null,
  es_nuestro boolean not null default false,
  pj smallint, pg smallint, pe smallint, pp smallint, gf smallint, gc smallint, pts smallint
);

do $$ declare t text; begin
  foreach t in array array['otro_evento','otra_clasificacion'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy entrenador_todo on public.%I for all to authenticated using (es_entrenador()) with check (es_entrenador())', t);
    execute format('create policy lectura_cuentas on public.%I for select to authenticated using (true)', t);
  end loop; end $$;
