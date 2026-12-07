-- =====================================================================
--  QUINTO DATO — BORRA las tablas antiguas del proyecto APP 5C
--  (jugador, partido, juega, wellness_pre de la primera versión)
--  ⚠ Solo ejecutar si esas tablas tienen datos de prueba, no reales.
--  Después ejecutar schema.sql y seed.sql.
-- =====================================================================
drop view  if exists carga_ua;
drop table if exists juega, tiene, wellness_pre, wellness, rpe, datos_fisicos,
                     wellness_diario, jugador, partido, entrenamiento, tarea cascade;
