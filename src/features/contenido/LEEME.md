# features/contenido — Administración → Contenido (etapa 5)

Etapa 5 de `PROPUESTA-ALUMNO-ADMIN.md` (7-dic-2026). Sólo el **administrador**. Tres cosas: las canciones que subieron los alumnos **para revisar y publicar** (o corregir, o borrar), las que carga el propio administrador (quedan publicadas) y las **digitaciones** cargadas (se cargan desde la Práctica guiada, botón «✎ Dedos»; acá se ven y se pueden quitar). Las canciones que trae el código no se editan acá.

| Archivo | Qué es |
|---|---|
| `ContenidoTab.jsx` | la pantalla; usa el editor y la lista de `shared/canciones/` y la base por `window.__CONT.api` |

Datos y reglas: `canciones/{id}` y `contenido/digitaciones` (`firestore.rules` v5: **hay que publicarlas**). Uso de Firestore: una consulta por todas las canciones al abrir y una lectura de las digitaciones; para 10 personas, unas decenas de lecturas por sesión.

Cómo se prueba: `node pruebas/alumno.mjs` y `node pruebas/contenido.mjs`.
