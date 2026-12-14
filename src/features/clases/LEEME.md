# features/clases — el Organizador y Mis tareas

| Archivo | Qué es |
|---|---|
| `OrganizadorTab.jsx` | la pestaña del docente: clases, alumnos y ejercicios |
| `MisTareasTab.jsx` | la pestaña del alumno: lo que tiene para hacer y lo que ya hizo |
| `org.jsx` | guardado del Organizador y rótulos de los ejercicios |

Las claves de guardado salen de `shared/claves.js`. **Intocable:** que `medir()` / `medirLote()` (en `shared/medicion.js`) sigan llamándose desde cada ejercicio. Si algo de acá cambia lo que se ve, la prueba de humo lo marca.

Cómo se prueba: `node pruebas/humo.mjs`.

**Etapa 6 (7-dic-2026):** «Practicar» de «Mis tareas» (`MisTareasTab.jsx`) abre el ejercicio exacto: `onPracticarGuiada({serie, ejId, fuelle, tareaId})` / `onPracticarCancion({cancion, modo, tareaId})`, que `App.jsx` convierte en un pedido con `nonce` para `useGuiada` / `useCancion`. La serie de una tarea es `tarea-<claseId>` y cada ejercicio `tarea-<claseId>-<n>`; al terminar se marca hecha (`marcarHecha`).

**restos-1 (14-dic-2026):** se sacó el panel «Ingresos de los alumnos» (`PanelIngresos.jsx`) y `registrar()`, que avisaban a una planilla por Apps Script con la sesión vieja (`window.__TOKEN`, que desde Firebase ya no existe): no hacían nada. Lo que practica cada alumno se ve en Mis alumnos → Avance. Las tareas siguen viajando en `clases.json` hasta que pasen a la base (`clases/`).
