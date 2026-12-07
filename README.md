# Quinto Dato · 5 Coruña FS

App para el **5 Coruña Fútbol Sala** que registra partidos, entrenamientos y tareas, y el seguimiento de cada jugador: **wellness pre**, **RPE**, **datos físicos** (minutos y sprints), **wellness diario** y **carga UA** (RPE × minutos).

Proyecto de la asignatura *Tecnología en la Actividad Física y el Deporte* (CAFyD – INEF A Coruña).

## Estructura

```
index.html               La app completa (HTML + JS). Se publica con GitHub Pages.
supabase/archivar_v1.sql Guarda las tablas antiguas como *_v1 (no borra nada)
supabase/schema.sql      Creación de tablas, relaciones, vista carga_ua y seguridad (RLS)
supabase/seed.sql        Datos de prueba FICTICIOS (opcional)
supabase/migrations/     Cambios posteriores de la base de datos
modelo/modelo-ec.json    Modelo Entidad-Correspondencia en JSON
REGISTRO.md              Qué está hecho y qué falta
```

## Tablas (Supabase)

| Tabla | Viene de | Qué guarda |
|---|---|---|
| `jugador` | entidad | nombre, apellidos, dorsal, posición, edad |
| `partido` | entidad | fecha, hora, lugar, rival, condición, goles a favor / en contra |
| `entrenamiento` | entidad | fecha, hora, lugar, objetivo |
| `tarea` | entidad | nombre, parte, duración, intensidad |
| `juega` | M:N jugador–partido | goles, asistencias, tarjetas |
| `tiene` | M:N entrenamiento–tarea | orden de la tarea |
| `wellness_pre` | 1:N (VALORA + CONLLEVA) | cansancio, dolor muscular, fatiga |
| `rpe` | 1:N (PUNTÚA + CONLLEVA) | esfuerzo percibido 1-10 |
| `datos_fisicos` | 1:N (REGISTRA + CONLLEVA) | minutos, sprints |
| `wellness_diario` | 1:N (RELLENA) | fatiga, sueño, dolor, estrés, ánimo |
| `carga_ua` (vista) | calculada | RPE × minutos por jugador y sesión |

## Seguridad

- Cualquiera con la URL puede **consultar** (los datos son ficticios).
- Para **añadir, editar o borrar** hay que iniciar sesión (usuarios creados en Supabase → Authentication).
- En `index.html` solo va la clave pública `anon`. La clave `service_role` / `secret` **nunca** se sube.
