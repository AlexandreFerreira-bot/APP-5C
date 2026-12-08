# Registro del proyecto · Checklist de la exposición

App: https://alexandreferreira-bot.github.io/APP-5C/ · Repositorio: https://github.com/AlexandreFerreira-bot/APP-5C · Supabase: proyecto "APP 5C"

## Lo que pide el profesor
- [ ] Inscribirse en Gestión Académica y poner la URL de la app en la ficha del grupo
- [x] La app funciona en una URL pública (GitHub Pages)
- [x] Código de la app en GitHub (`index.html`)
- [x] Diagrama de tablas en Supabase (Database → Schema Visualizer): 9 tablas, iguales al modelo
- [x] Modelo E-R en JSON del Editor E-R (`modelo/modelo-er.json`), sin avisos de revisión
- [ ] Abrir el JSON en el Editor E-R, colocar el dibujo a gusto y exportarlo para entregarlo
- [ ] Ensayar el cambio en directo con IA (pedir cambio → se edita index.html → se sube → web actualizada en ~1 min)

## Hecho
- [x] Modelo limpio: 6 entidades (Jugador, Equipo, Partido, Entrenamiento, Tarea, Wellness_diario) y 5 correspondencias (Se_enfrenta, Juega, Entrena, Tiene, Rellena)
- [x] Base de datos migrada sin perder datos (lo antiguo, en el esquema `archivo`)
- [x] Datos reales en Supabase (sin DNI), solo visibles con sesión iniciada
- [x] App: Planificar, Liga (6 partidos por jornada, descanso y clasificación automática), Partidos y entrenos, Wellness pre, RPE, Datos físicos y Goles y tarjetas por separado (casilla Jugó), Wellness diario, Jugadores (editable, PJ real, T. amarillas/rojas), Modelo E-R
- [x] Diseño rojo y blanco del 5 Coruña FS
- [x] Instalable en el móvil (Añadir a pantalla de inicio)
- [x] Quitadas las asistencias
- [x] Datos SIMULADOS (8/12): minutos, sprints, RPE y wellness pre de J1-J13, 26 entrenos con asistencia y datos, wellness diario del 7/9 al 8/12. Copia previa en el esquema archivo (*_antes_simulacion)
- [x] Usuario entrenador creado

## Pendiente
- [ ] Meter los 6 partidos de cada jornada desde la J9 (y nuestros resultados J9-J13)
- [ ] Meter RPE y minutos de las últimas sesiones (la gráfica de carga UA solo tiene J8)
- [ ] Decidir si el profesor necesita cuenta propia para abrir la app
- [ ] Repartir con los compañeros quién explica cada parte
