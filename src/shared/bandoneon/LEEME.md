# shared/bandoneon — el teclado y las formas

| Archivo | Qué es |
|---|---|
| `tablas.js` | botones del bandoneón (izquierda y derecha, abre y cierra, octavas) e `itemsMano` (la altura real de cada botón) |
| `voicings.js` | formas recomendadas: patrones por función de cada nota aplicados a los botones reales |
| `marcato.js` | el marcato de la izquierda por la regla del profesor (`marcatoPorRegla`, `ZONAS_MARCATO`); lo usa `voicings.js`. Aparte desde el 22-nov-2026 |
| `layouts.js` | posiciones por defecto, tamaños y ajuste a la grilla de los botones |
| `almacen.js` | cómo se guarda el teclado de cada uno en el teléfono |
| `csv.js` | importar y exportar el teclado (CSV y CSS) |
| `Botones.jsx` | `BBtn` y `BGrid`: el botón base y la grilla |
| `Teclado.jsx` | el dibujo del teclado: botón, mapa de alturas y lienzo |
| `Modales.jsx` | guardar y cargar teclados |
| `Editor.jsx` | el editor para mover botones |
| `acordes-base.js` | las piezas con que se arma un acorde en el teclado |
| `guiada.js` | los ejercicios de la Práctica guiada como **pasos** (un paso = lo que se ilumina de una vez): `ejercicioEscala`, `ejercicioGrados`, `PATRONES`, y la máquina `tocar`/`luces`/`estadoInicial` que decide cuándo se avanza. Lógica pura, sin pantalla |
| `dosmanos.js` | dosmanos-1: una canción con `izq` (la mano izquierda): `prepararDos` elige UN fuelle para las dos manos y el botón de cada nota; `voltearFuelle` (el toque en el cartel) y `golpes` (el metrónomo). Banco `pruebas/dosmanos.mjs` |
| `cancion.js` | las canciones como **notas en el tiempo** (negra = 1): `validar`, `preparar` (botón y fuelle de cada nota por el camino que menos mueve la mano), `fuelleEn`, `ejercicioDeCancion` (modo Espera, con el motor de `guiada.js`), la cuenta del modo Ritmo (`ritmoToque`, `ritmoAvanza`, `ritmoResumen`), `velocidadSiguiente` y `retrasoMedido` |
| `canciones.js` | las canciones de la pestaña Canciones, cada una con su crédito (la primera: La Cumparsita, borrador a corregir por el profesor) |
| `guiada-series.js` | el catálogo de series de la Práctica guiada (`catalogo`: escalas, grados, arpegios, acordes —con el círculo de quintas en menor, `quin-m`—, líneas) y las tareas del profesor (`seriesDeTareas`, desde `clases/` (la base)) |
| `lineas.js` | las líneas del teclado (`lineasDe`, `LIN_*`): las usan el Entrenador (`ayudas/formas.jsx` las reexporta) y la Práctica guiada |
| `estudio.js` | **«Escala y acordes»** (estudio-1, 22-dic-2026, Mariano): los acordes de cada escala (`acordesDeEscala`), el estudio paso a paso con la escala en una mano y los acordes en la otra (`estudio`; formas «nota» y «vuelta»), cuánto dura cada paso (`duraciones`: el compás siempre cierra), qué se enciende (`encendidos`) y su versión para la Práctica guiada (`ejercicioEstudio`). Las pentatónicas van sólo como escala, sin acordes (`soloEscala`; Mariano, 22-dic). Banco `pruebas/estudio.mjs` |
| `melodia.js` | las melodías al azar del «Estudio diario» (melodia-1, 26-dic-2026, Mariano): ocho compases con ritmo, acorde por compás y cierre en la tónica (`melodia`), y sus notas de paso (`conPaso`) |
| `recorrido.js` | por dónde va la escala del «Estudio diario» (estudio-4, 25-dic-2026, Mariano): todo el teclado o una octava (`tramoDe`), ida y vuelta de tónica a tónica pasando por todas (`ordenar`), abriendo y después cerrando o cambiando cada cuatro notas (`recorrido`), y las melodías a saltos (`saltar`). También `ejercicioTodo`, de la Práctica guiada |
| `camino.js` | caminos de notas, escalas y arpegios sobre el teclado, y armado de voces |

Usa: `shared/teoria/notas.js`; `voicings.js` usa `tablas.js` y `marcato.js`; `marcato.js` no usa nada.

**Decisiones del profesor (9-nov):** dos formas por acorde (marcato y lleno), se puede omitir la 5ª, una regla por tipo de acorde repetida en las doce tonalidades. Ajustar `PATRONES_VOZ`, `elegirVoicing` y `voicingsDe`, no reescribir.

Bandoneón **bisonoro**: cada botón da una nota al abrir y otra al cerrar; 33 botones a la izquierda, 38 a la derecha. **No es isomórfico**: la forma no se transporta a otra tonalidad.

Cómo se prueba: `node pruebas/humo.mjs`.

`acorde.js`: `calcAcorde`, de las piezas elegidas en el armador a las notas con su escritura correcta. `sugerirVoicing`: la forma recomendada; a la izquierda, con séptima, como en la partitura del profesor (voicing-2: 64 acordes en `pruebas/voicing-sugerido.mjs`; el ø7 va con quinta ♭ y séptima, sin la tercera).

`armador.jsx` y `disposicion.jsx`: el armador de acordes (`ArmadorAcordes`, `useAcorde`, `armarVoicing`) y dónde cae cada acorde en cada mano (`DisponibilidadAcorde`, `useDisposicion`, `calcAnchos`). Los usan la pestaña Acorde y la pestaña Bandoneón. `calcAnchos(wrapWidth, L, R, ambas, lado, isMobile, opts)`: con `opts = {llenar:true, alto:px}` y los teclados apilados, cada uno usa todo el ancho que entre y todo el alto de pantalla que haya (nunca queda más chico que sin `opts`); la usa la pestaña Bandoneón (3-dic-2026: antes la ampliación vivía en una copia suelta y no llegaba a la app).
