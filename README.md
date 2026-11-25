# APP-5C

App para el **5 Coruña Fútbol Sala** que registra los datos de los jugadores (partidos, goles, asistencias, tarjetas) y su **wellness** antes y después de entrenos y partidos (cansancio, dolor muscular, fatiga, sueño).

Proyecto de la asignatura *Tecnología en la actividad física y en el deporte* (CAFyD – INEF A Coruña).

## Estructura

```
supabase/schema.sql   Tablas, relaciones y seguridad (RLS) de la base de datos
.env.example          Plantilla de variables de entorno (copiar a .env)
```

## Base de datos (Supabase)

| Tabla      | Qué guarda                                              |
|------------|---------------------------------------------------------|
| `jugador`  | Datos de cada jugador                                   |
| `partido`  | Fecha, rival, condición (local/visitante) y resultado   |
| `juega`    | Estadísticas de cada jugador en cada partido (N:M)      |
| `wellness` | Cuestionario pre/post de cada jugador (1–5)             |

### Puesta en marcha

1. Crear un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pegar el contenido de `supabase/schema.sql` y ejecutarlo.
3. Copiar `.env.example` a `.env` y rellenar la URL y la clave `anon` del proyecto (*Project Settings → API*).

> ⚠️ Nunca subir el archivo `.env` ni la clave `service_role` al repositorio.
