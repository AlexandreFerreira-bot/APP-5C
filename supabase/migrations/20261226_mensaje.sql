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
