# Registro del proyecto · Checklist de la exposición

URL de la app: https://alexandreferreira-bot.github.io/APP-5C/
Repositorio: https://github.com/AlexandreFerreira-bot/APP-5C
Supabase: proyecto "APP 5C"

## Lo que pide el profesor
- [ ] Inscribirse en Gestión Académica y poner la URL de la app en la ficha del grupo
- [x] La app funciona en una URL pública (GitHub Pages)
- [x] Código de la app en `index.html` del repositorio de GitHub
- [x] Diagrama de tablas en Supabase (Database → Schema Visualizer)
- [~] Modelo E-C en JSON (`modelo/modelo-ec.json`): hecho, falta adaptarlo al formato del "Editor E-R"
- [ ] Ensayar el cambio en directo con IA (pedir cambio → se edita index.html → se sube → web actualizada en ~1 min)

## Hecho
- [x] Esquema de base de datos según Modelo1 + jornadas (1-26) + clasificación
- [x] Datos reales cargados en Supabase: 18 jugadores, 17 partidos (J1-J18), 21 entrenos, 15 tareas, clasificación a J8 (sin DNI)
- [x] Tablas de la primera versión conservadas como *_v1
- [x] Solo se ve con sesión iniciada (datos de menores)
- [x] App: Planificar, Liga y clasificación (editable), Partidos y entrenos, Registrar sesión, Wellness diario, Jugadores
- [x] `seed.sql` del repositorio solo tiene datos ficticios (los reales no se suben a GitHub)

## Pendiente
- [ ] Crear el usuario entrenador en Supabase (Authentication → Users)
- [ ] Rellenar resultados de J9-J13 y actualizar la clasificación (está a J8)
- [ ] Meter RPE y minutos de las últimas sesiones (la gráfica de carga UA solo tiene J8)
- [ ] Actualizar el modelo E-C (Canva/Modelo1): JORNADA en PARTIDO, entidad CLASIFICACIÓN, tarjetas amarillas/rojas, ORDEN en TIENE
- [ ] Pasar el formato del "Editor E-R" para adaptar el JSON
- [ ] Decidir si el profesor necesita cuenta propia para abrir la app
- [ ] Repartir con los compañeros quién explica cada parte
