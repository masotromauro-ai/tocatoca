# features/estadisticas — el avance de los alumnos (etapa 4)

Etapa 4 de `PROPUESTA-ALUMNO-ADMIN.md` (7-dic-2026). El **administrador** ve el tablero de todos los alumnos (Administración → Estadísticas) y el **profesor**, sólo el de los suyos (la lista y la página de cada alumno en «Mis alumnos»). **No hay colección ni regla nuevas:** se LEE lo que cada alumno ya guarda por día en `progreso/{uid}/dias/{AAAA-MM-DD}` (`medir.js`); lo leen él, su docente (`usuarios/{uid}.docente`) y los administradores (reglas v2). Nada se escribe y los derivados (minutos, racha, precisión) no se guardan: se calculan al mirar.

| Archivo | Qué es |
|---|---|
| `EstadisticasTab.jsx` | el tablero: cuántos practicaron esta semana, minutos, aciertos, los que llevan una semana sin practicar, lo más usado y la lista de alumnos (ordenable; el administrador puede filtrar por profesor) |
| `AvanceAlumno.jsx` | el avance de uno: minutos y días, aciertos, minutos por semana (8 semanas), qué herramientas usa, cómo le va con cada nota y los ejercicios con más errores |
| `AcordeonAlumno.jsx` | (8-dic-2026) el bloque «Acordeón» del avance de uno, si lo usa: minutos de hoy contra su meta, días que llegó en la semana, nivel y ejercicios dominados, «su canción». Una lectura de `progreso/{uid}` (`leer.perfil`, regla `veAvance`) y la cuenta `resumen` de `shared/acordeon/acordeon.js` (la misma que ve el alumno) |
| `estUi.jsx` | piezas visuales (número con rótulo, barras, columnas por semana) |

**Dónde vive la cuenta:** `public/cuenta/estadisticas.js` (pura, sin SDK: `resumir`, `resumirGrupo`, `ordenar`, `crearLector`; banco `pruebas/estadisticas.mjs`). `Puerta.jsx` la deja en `window.__EST` y `shared/useAvance.js` la usa. Un día cuenta como práctica con al menos 0,1 minutos o una respuesta; **entrar sin practicar no suma un día**; la racha sigue viva hasta el final del día de hoy; «sin practicar hace una semana o más» incluye a quien nunca practicó.

**Uso de la base:** cada vez que se abre el tablero o se toca «Actualizar» se lee, por alumno, un documento por día de práctica de los últimos 56 días (filtro por id de documento): **hasta 56 lecturas por alumno**, unas 560 para 10 alumnos, contra 50.000 lecturas por día del plan gratuito.

Desde interfaz-1 la entrada del equipo también usa estos datos; `shared/useAvance.js` los guarda 5 minutos en memoria para no volver a leerlos al ir y venir.

**Lo que NO está:** gráficos por ejercicio a lo largo del tiempo, comparar alumnos entre sí, exportar a planilla, avisos automáticos de quien lleva días sin practicar (eso lo podría hacer la ronda) y el contenido publicado (etapa 5).
