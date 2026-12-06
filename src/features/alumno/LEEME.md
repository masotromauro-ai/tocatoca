# features/alumno — la pantalla de inicio del alumno

`InicioAlumno.jsx`: dos tarjetas grandes (Práctica guiada y Canciones) y tres enlaces chicos (Mis tareas, Colores, Quintas). Es todo lo que ve un alumno en el lanzamiento básico (Mariano, 6-dic-2026: C7, C15, C21). No decide qué hay: lo dice `shared/roles.js` (`INICIO_ALUMNO`, `CONSULTA_ALUMNO`, `puedeVerTab`), y `App.jsx` esconde el menú y las demás pestañas cuando la vista es de alumno.

Profesor y administrador no pasan por acá: ven la app completa, igual que antes. Desde la etapa 3, bajo «Más herramientas» aparecen las que el administrador le habilitó a ese alumno (`habilitaciones/{uid}`; el profesor las propone y el administrador aprueba: `features/habilitaciones/LEEME.md`).

Cómo se prueba: `node pruebas/alumno.mjs`.
