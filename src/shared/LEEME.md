# shared/ — lo que usan varias pestañas

Base compartida de BandoMaps. **No importa nada de `features/` ni de `App.jsx`** (lo vigila `pruebas/arquitectura.mjs`).

| Carpeta | Qué tiene |
|---|---|
| `teoria/` | notas, color, escalas, acordes, progresiones. Lógica pura |
| `audio/` | el motor de sonido (único que puede usar `window`); `latencia.js` mide cuánto tarda el micrófono en este aparato (latencia-1) |
| `ui/` | estilos compartidos |
| `bandoneon/` | tablas del teclado y formas recomendadas |

Reglas: un archivo, un tema, hasta 300 líneas; la lógica pura no usa React, `window`, `document` ni `localStorage`; las claves de guardado `bandomaps_*` no se escriben acá (van a `shared/claves.js` cuando exista).

**Intocable** (no está en esta carpeta, pero no hay que sacarlo de `App.jsx`): `medir()`, `medirLote()`, `window.__tab`, `__ALUMNO`, `__USUARIO`, `Puerta.jsx`, `public/cuenta/`.

Historia: salió de `src/App.jsx` en la fase 1 (14-nov-2026), moviendo sin reescribir. Plan: `ARQUITECTURA.md`.

`medicion.js` (`@motor`): **INTOCABLE.** `medir()` y `medirLote()` avisan a `src/Puerta.jsx` qué se practicó; sacarlas no da error, sólo deja de medirse. `claves.js`: el único lugar donde se escriben las claves `bandomaps_…`. `propuestas.js` (propuestas-1, 8-dic-2026): qué conviene proponerle a un alumno, para su profesor («Mis alumnos» → Propuestas). (`clase.js`, la clase que iba a la escuela de los chicos, se sacó el 11-dic-2026.) `roles.js` también lleva `EN_DESARROLLO` (pestanas-1).

**Interfaz-1 (22-dic-2026).** `catalogo.js`: nombre, ícono y grupo de cada pestaña (una sola lista para el menú y Explorar). `roles.js`: qué ve cada vista, sus salas y por dónde entra. `ui/tema.js`: letra, colores y color de cada rol; una pantalla nueva los toma de ahí. `ui/Idioma.jsx`: el selector Español | English.
- `explicaciones.js` — qué es y cómo se empieza cada sección, en dos frases; la muestra `ui/Explica.jsx` (la «i» al lado de los botones).
