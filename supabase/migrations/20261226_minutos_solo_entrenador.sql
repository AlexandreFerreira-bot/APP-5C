-- Los minutos y sprints (datos físicos) los mete solo el entrenador; los jugadores solo los ven
drop policy if exists jugador_lo_suyo on public.datos_fisicos;
drop policy if exists jugador_lo_suyo on public.conlleva_df_entreno;
drop policy if exists jugador_lo_suyo on public.conlleva_df_partido;
