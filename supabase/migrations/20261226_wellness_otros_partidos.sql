-- Wellness pre y RPE de los "otros partidos" (cadetes, selección coruñesa, selección gallega): los rellena el jugador
create table if not exists public.wellness_otro (
  id bigint generated always as identity primary key,
  otra_convocatoria_id bigint not null unique references public.otra_convocatoria(id) on delete cascade,
  jugador_id bigint not null references public.jugador(id) on delete cascade,
  cansancio smallint check (cansancio between 1 and 10),
  dolor_muscular smallint check (dolor_muscular between 1 and 5),
  fatiga smallint check (fatiga between 1 and 5),
  esfuerzo_percibido smallint check (esfuerzo_percibido between 1 and 10)
);
alter table public.wellness_otro enable row level security;
revoke all on public.wellness_otro from anon;
grant select, insert, update, delete on public.wellness_otro to authenticated;
create policy entrenador_todo on public.wellness_otro for all to authenticated using (es_entrenador()) with check (es_entrenador());
create policy lectura_cuentas on public.wellness_otro for select to authenticated using (true);
create policy jugador_lo_suyo on public.wellness_otro for all to authenticated
  using (jugador_id = mi_jugador())
  with check (jugador_id = mi_jugador() and exists (select 1 from public.otra_convocatoria o where o.id = otra_convocatoria_id and o.jugador_id = mi_jugador()));
