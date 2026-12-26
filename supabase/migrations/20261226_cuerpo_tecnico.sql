-- Cuerpo técnico del Infantil A (Área entrenador): solo lo ve y edita el entrenador
create table if not exists public.cuerpo_tecnico (
  id bigint generated always as identity primary key,
  nombre text not null,
  apellidos text,
  cargo text not null,              -- primer entrenador, segundo entrenador, preparador físico, delegado…
  titulacion text,                  -- cursos y titulaciones
  formacion text,                   -- estudios
  experiencia text,                 -- equipos y temporadas
  telefono text,
  email text,
  fecha_nacimiento date,
  foto text,                        -- ruta en el almacén privado "fotos"
  notas text,
  orden smallint default 0
);
alter table public.cuerpo_tecnico enable row level security;
revoke all on public.cuerpo_tecnico from anon;
grant select, insert, update, delete on public.cuerpo_tecnico to authenticated;
create policy entrenador_todo on public.cuerpo_tecnico for all to authenticated using (es_entrenador()) with check (es_entrenador());
