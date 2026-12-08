# features/acordeon — la pestaña Acordeón (experimental, 7-dic-2026)

| Archivo | Qué es |
|---|---|
| `AcordeonTab.jsx` | la pestaña: tres modos (**Ejercicios** por niveles con «Para hoy», **Canciones** —las mismas del sitio y de la base, corridas de octava; con ☆/★ se elige «mi canción»—, **Libre**), el modelo del instrumento y «Con nombres / Sólo colores». Recibe `previa` (Ver como: no guarda nada) |
| `Seguimiento.jsx` | (acordeon-2, 8-dic) sólo dibuja lo de arriba: **Práctica de hoy** (minutos contra la META, que se elige: 10, 15, 20 o 30; y los 7 días), **Ejercicios** (nivel y cuántos con ★★★) y **Mi canción** (la mejor vuelta, la última, las vueltas y una barra por día) |
| `useAvanceAcordeon.js` | (acordeon-2) el avance (meta, ejercicios, canción) en la **cuenta**: `progreso/{uid}.acordeon` por `window.__PROG` de `Puerta.jsx` (lo ve quien acompaña y no se pierde al cambiar de aparato); en `localStorage` (`CLAVES.acordeon`) quedan las preferencias del aparato y una copia por si no hay conexión, que se junta con la de la cuenta (`juntar`). Los minutos salen de `progreso/{uid}/dias` (`min.acordeon`, lo que ya mide la app), cada 2 minutos |
| `Instrumento.jsx` | sólo dibuja: `Teclado` (blancas y negras con el color de su nota; la que hay que tocar se ilumina con el dedo encima) y `Bajos` (botones redondos; el bajo de Do con borde punteado, como el botón con relieve del instrumento) |

Reglas:
- **Se habilita como cualquier herramienta** (`acordeon` en `HABILITABLES` de `shared/roles.js`, en `CATALOGO` de `public/cuenta/habilitaciones.js` y en `hExtrasOk` de `firestore.rules`, v11): el alumno la ve sólo si se la habilitan; profesor y administrador, siempre (está en el menú «Estudio»).
- **La meta es de tiempo con el instrumento virtual** (Mauro, 8-dic-2026): cuentan los minutos con esta pestaña abierta y algo tocado (la misma regla de `medir`: un minuto con actividad en los últimos 2). Quien acompaña lo ve en Estadísticas → el alumno → «Acordeón» (`features/estadisticas/AcordeonAlumno.jsx`, la misma cuenta: `resumen`).
- **Por partes** (acordeon-3, 8-dic): una canción con `[Estrofa_1]`… muestra un botón por parte (en Canciones y en «Mi canción»); al terminar una, «Siguiente: …». Como en la pestaña Canciones.
- **Desde la pestaña Canciones** (acordeon-4, 8-dic): «🪗 Acordeón» (sólo si quien practica puede ver esta pestaña) abre acá la misma canción y, si había una elegida, la misma parte, lista para tocar (`pedido` con `nonce`, desde `App.jsx`); «⟵ Volver al bandoneón» regresa a Canciones.
- **«Mi canción» se sigue sólo con vueltas ENTERAS** (como las tareas del bandoneón): cada una anota qué tan limpia salió (`precision`: pasos sobre toques).
- La medición usa los ids `acordeon-<ejercicio>` y `acordeon-cancion`; Estadísticas los muestra con el resto.
- Qué hay que tocar y si estuvo bien **no se decide acá**: lo dice `shared/acordeon/acordeon.js`.
- Toda animación nueva respeta `prefers-reduced-motion`.

**El toque largo** (8-dic-2026): la pantalla usa `shared/ui/toqueLimpio.js`; las teclas y los bajos llevan `data-tecla` y cada mano `data-escena`, así un dedo sostenido no selecciona texto ni abre menús en el iPad ni en Android.
