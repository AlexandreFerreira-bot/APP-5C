-- =====================================================================
--  QUINTO DATO — GUARDA las tablas de la primera versión (no borra nada)
--  Les cambia el nombre añadiendo "_v1" para que las nuevas puedan
--  crearse con su nombre. Los datos antiguos siguen ahí, intactos.
--  Después ejecutar schema.sql y seed.sql.
-- =====================================================================
alter table if exists juega         rename to juega_v1;
alter table if exists wellness_pre  rename to wellness_pre_v1;
alter table if exists jugador       rename to jugador_v1;
alter table if exists partido       rename to partido_v1;
