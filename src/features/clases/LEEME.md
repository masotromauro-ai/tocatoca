# features/clases — Clases y tareas, y Mis tareas

| Archivo | Qué es |
|---|---|
| `OrganizadorTab.jsx` | «Clases y tareas», la pantalla del equipo: una tarjeta por clase con su nombre, para quién es y sus ejercicios; se guarda sola |
| `FormEjercicio.jsx` | el formulario de un ejercicio (escala, acorde, canción o consigna escrita) |
| `MisTareasTab.jsx` | «Mis tareas», la pantalla del alumno; `abrirEjercicio` lo comparte con «Probar» |
| `org.jsx` | opciones del formulario, el camino de una escala, los rótulos y las clases viejas del aparato |

**La base** (23-dic-2026): `clases/{id}` y `progreso/{uid}.hechas`, por `public/cuenta/clases-datos.js` (`window.__CLA`, que arma `Puerta.jsx`) y `shared/tareas/useClases.js`. Reemplazó a `clases.json`, que se bajaba y se subía a mano. En «Ver como» no se escribe nada.

**Abrir ESE ejercicio**: la serie de una clase es `tarea-<claseId>` y cada ejercicio `tarea-<claseId>-<n>` (la posición en la clase); `App.jsx` lo convierte en un pedido con `nonce` para `useGuiada` / `useCancion`, y al terminar se marca hecho.

Cómo se prueba: `node pruebas/clases.mjs` (la lógica), `node pruebas/alumno.mjs` (las dos pantallas) y `pruebas/reglas.mjs` (las consultas contra las reglas).
