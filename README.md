# Quinto Dato · 5 Coruña FS

App para el **5 Coruña Fútbol Sala**: liga (26 jornadas y clasificación), partidos, entrenamientos y tareas, y el seguimiento de cada jugador: **wellness pre**, **RPE**, **minutos y sprints**, **wellness diario** y **carga UA** (RPE × minutos).

Proyecto de *Tecnología en la Actividad Física y el Deporte* (CAFyD – INEF A Coruña).

- **App:** https://alexandreferreira-bot.github.io/APP-5C/ (solo con usuario: los datos son de menores)
- **Modelo E-R:** `modelo/modelo-er.json`, hecho con el Editor E-R (6 entidades, 5 correspondencias, sin avisos)

## Cómo está todo conectado

```
Editor E-R ──JSON──▶ GitHub (modelo/modelo-er.json) ──▶ Supabase (mismas tablas) ◀── App (index.html en GitHub Pages)
      ▲                                                                                   │
      └──────────────── Claude edita el modelo, la base de datos y el código ◀─────────────┘
```

## Estructura

```
index.html                    La app completa (HTML + JS)
modelo/modelo-er.json         Modelo E-R en el formato del Editor E-R
modelo/revisar.js             Comprueba el JSON con las reglas de revisión del editor
supabase/schema.sql           Paso a tablas del modelo (para un proyecto vacío)
supabase/seed.sql             Datos de prueba FICTICIOS
supabase/migrations/          Cambios aplicados a la base de datos real
REGISTRO.md                   Checklist: hecho y pendiente
```

## Del modelo a las tablas

| Modelo E-R | Tipo | Tabla en Supabase |
|---|---|---|
| JUGADOR, EQUIPO, PARTIDO, PARTIDO_LIGA, ENTRENAMIENTO, TAREA, WELLNESS_DIARIO | entidades | una tabla cada una |
| SE_ENFRENTA (Equipo 1:N Partido) | 1:N obligatoria | `equipo_id` en `partido` |
| RELLENA (Jugador 1:N Wellness_diario) | 1:N obligatoria | `jugador_id` en `wellness_diario` |
| JUEGA (Jugador N:M Partido) | N:M | `juega`: goles, tarjetas amarillas y rojas, wellness pre, RPE, minutos, sprints |
| ENTRENA (Jugador N:M Entrenamiento) | N:M | `entrena`: wellness pre, RPE, minutos, sprints |
| TIENE (Entrenamiento N:M Tarea) | N:M | `tiene`: orden |
| JUEGA_EN_CASA / JUEGA_FUERA (Equipo 1:N Partido_liga) | 1:N obligatoria | `partido_liga`: los partidos de los demás equipos |
| carga UA | dato derivado | vista `carga_ua` |

## Seguridad

- Sin iniciar sesión no se ve ningún dato. Usuarios en Supabase → Authentication.
- En `index.html` solo va la clave pública (publishable). La clave secreta nunca se sube.
- Los datos reales solo están en Supabase; en GitHub solo hay datos ficticios.
