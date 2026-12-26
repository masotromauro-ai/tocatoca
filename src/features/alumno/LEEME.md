# features/alumno — el inicio y Explorar (interfaz-1, 22-dic-2026)

`InicioAlumno.jsx`: el inicio, uno para todos los roles. Un botón grande, **Practicar**, que abre la Práctica guiada ya andando donde se había dejado (`practicar` → `arrancar` de `useGuiada`); al lado Canciones y Explorar; abajo los accesos chicos (Mensajes, Mis tareas, Calibrar).

`Explorar.jsx`: todo lo demás que esa persona puede abrir, por grupos (entender la música, acordes, mi instrumento). Al alumno le dice además qué herramientas no tiene todavía y le deja pedirlas por mensaje.

No deciden qué hay: lo dicen `shared/roles.js` (`INICIO_ALUMNO`, `ACCESOS_ALUMNO`, `CONSULTA_ALUMNO`, `puedeVerTab`) y `shared/catalogo.js` (nombre, ícono y grupo de cada pestaña).

Cómo se prueba: `node pruebas/alumno.mjs`.
- 26-dic-2026: cada botón lleva al lado su «i» (`shared/ui/Explica.jsx`).
