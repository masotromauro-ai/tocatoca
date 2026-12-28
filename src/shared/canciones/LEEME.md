# shared/canciones — canciones y dedos que se cargan a mano (etapa 5)

Etapa 5 de `PROPUESTA-ALUMNO-ADMIN.md` (7-dic-2026). Las canciones que vienen en el código (`shared/bandoneon/canciones.js`, sólo de licencia abierta) se completan con las que están en la base (`canciones/{id}`): las que **publica el administrador**, las que **compartió con esa persona** y, para cada una, **las suyas**.

**Privadas por defecto (v7, 7-dic-2026, Mauro):** una canción puede tener derechos o ser interna, así que **vive sólo en la base y nace privada** (`publicada:false`, `para:[]`): la ven su dueño y el administrador. El administrador la **comparte con personas puntuales** (`para`: uid, hasta 30; «🔒 Quién la ve» en Contenido) o la **publica para todos**; una compartida no se publica. Nadie publica al guardar. Una canción nueva **no se agrega a `canciones.js`**: el repositorio y el sitio son públicos. Además, el administrador deja **los dedos** de cada ejercicio de la Práctica guiada (`contenido/digitaciones`).

| Archivo | Qué es |
|---|---|
| `texto.js` | **lógica pura**: una canción escrita como texto (`Re4:3 Fa#4:1@2 R:1`) ↔ sus notas; el formulario del editor ↔ la canción (`cancionDeFormulario`, que usa `validar` de `cancion.js`); los dedos de un ejercicio como texto (`leerDedos`, `conDigitacion`) |
| `useCanciones.js` | la lista que ve cada persona: las del sitio + las de la base (válidas) que le tocan; lee por `window.__CONT.api` |
| `texto.js` (partes) | `[Estrofa_1]` en el texto marca dónde empieza una tanda: `textoANotas` devuelve `partes` y `notasATexto(notas, partes)` las vuelve a escribir (ida y vuelta). La lógica de recortar una parte está en `shared/bandoneon/cancion.js` (`partesDe`, `tramo`) |
| `archivoPartitura.js`, `partitura.js`, `AbrirPartitura.jsx` | (partitura-1, 28-dic-2026) abrir una MusicXML: el archivo → el texto XML → los campos del editor → la pantalla. Se bajan sólo al usarlas. Banco: `pruebas/partitura.mjs` |
| `tocable.js` | qué notas de una canción no se pueden tocar en el teclado, y la canción sin ellas |
| `EditorCancion.jsx` | el formulario (título, tempo, compás, mano, notas como texto, vista previa de errores); no guarda: devuelve la canción con `onGuardar` |

**Dónde está el acceso a la base:** `public/cuenta/contenido-datos.js` (sin SDK; `Puerta.jsx` lo deja en `window.__CONT`). Reglas: `firestore.rules` v7 (**hay que publicarlas**): un alumno sube y edita las suyas pero **nunca las publica ni las comparte** (editar una ya publicada la deja sin publicar); sólo el administrador publica, corrige las de todos y escribe las digitaciones.

**Intocable:** `preparar` (`bandoneon/cancion.js`) sigue eligiendo botón y fuelle; el dedo sólo viaja con la nota. La forma de una nota es `{t, d, midi, nom?, dedo?}`; si cambia, cambian `validar`, las reglas (`cancionOk`) y `texto.js`.

Cómo se prueba: `node pruebas/contenido.mjs` (texto, datos con una base de mentira, dedos y tareas), `pruebas/reglas.mjs` (casos «v5», emulador) y `node pruebas/alumno.mjs` (las pantallas).

**🎧 Con la grabación (acomp-1, 8-dic-2026, reglas v15):** `useAcompanamiento(dbId)` pregunta UNA vez por canción de la base si tiene grabación (`canciones/{id}/acompanamiento/meta`, por `acompanamiento()` de `contenido-datos.js`) y trae el audio (`audioAcompanamiento()`, 2 lecturas) sólo cuando se pide oírlo. Lo usan la pestaña Canciones del bandoneón y la cascada del Acordeón. La grabación llega ya recortada y alineada; la app no corta nada.
