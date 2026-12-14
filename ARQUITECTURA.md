# BandoMaps — cómo partir App.jsx (propuesta de arquitectura y plan)

Propuesta del 10-nov-2026. **No se cambió ni una línea de código para escribirla**: lo único
nuevo que existe es el mapa de áreas (`areas.json`), la herramienta que lo lee
(`herramientas/areas.mjs`) y su prueba (`pruebas/areas.mjs`). Todo lo demás es plan.

## En una página

- `src/App.jsx` tiene **7.322 líneas y 293 declaraciones** en un solo archivo, unas **165 mil
  unidades de lectura** (tokens): ningún chat gratuito lo abre entero, y cualquier cambio
  puede pisar otra cosa (pasó el 9-nov).
- Propuesta: **carpetas por tema (features) + una base compartida (shared)**, con una sola
  dirección de dependencias, archivos de **hasta 300–400 líneas** y una **ficha LEEME.md por
  carpeta**. Cada área se puede entender, probar y cambiar sola.
- Se hace **moviendo, no reescribiendo**: cada paso mueve código tal cual, con una red de
  seguridad que comprueba que la pantalla y los datos no cambiaron.
- Del total (hasta el 6-nov), **22 de 23 áreas pesan hasta unas 14 mil unidades** (las áreas de la fase 7, del 7-dic, se suman al mapa: tres de ellas —Práctica guiada, Canciones y Ejecución— pesan unas 17 mil, y conviene pedirles un cambio por vez): caben en un chat gratuito con
  lugar para la guía. La única grande es el Entrenador (30 mil), que se parte al final.
- **Lo primero que se vuelve trabajable**: las formas recomendadas (47 líneas de lógica pura).

## Revisión del 10-nov: qué cambió en el plan

Se contrastó con las apps parecidas y con las tendencias de 2026 (detalle y fuentes en
`TENDENCIAS.md`). La base del plan se sostiene: carpetas chicas por tema, lógica separada de la
pantalla y pruebas que vigilan las reglas no dependen de ninguna moda. Cambian tres cosas:

1. **Se suma una fase 7, «la plataforma al día»**, que va **después** de partir el archivo (en
   archivos chicos cada cambio se prueba mejor): React 19 con el React Compiler (saca a mano los
   38 `useMemo` de hoy), la app instalable y que anda sin conexión, y la escucha con AudioWorklet.
2. **Se abre un carril de producto para los alumnos**, en paralelo desde que termina la fase 1, con
   lo que hacen las mejores apps y BandoMaps todavía no: la práctica del día (corta, armada con lo
   que más falla cada uno), nada que dependa sólo del color, el dedo en el botón, ayudas que se
   apagan a medida que se avanza, y láminas del teclado para imprimir.
3. **Se escribe qué NO se adopta** (componentes de servidor, Next.js, microfrontends, un tutor de
   IA para los alumnos), para que nadie lo agregue por moda.

## El problema, medido

| | Hoy |
|---|---|
| `src/App.jsx` | 7.322 líneas · 547 KB · ~165 mil tokens |
| Declaraciones de primer nivel | 293 (todas en el mismo archivo) |
| `EntrenadorTab` | 1.129 líneas · 34 estados · 18 cálculos guardados · 16 efectos |
| `BandoMapsApp` (la raíz) | 565 líneas · 15 estados · **tres herramientas adentro** (Acorde, Progresión y Biblioteca, unas 330 líneas) |
| Archivos de `src/components`, `theory`, `audio` | 36, **ninguno se usa**: son copias viejas de lo que está adentro de App.jsx |

Consecuencias reales: el 9-nov una subida entera de `App.jsx` devolvió las claves de guardado
a su nombre viejo y sacó la medición del avance de los alumnos, sin que ningún aviso saltara.

## Qué tomamos de las arquitecturas de referencia (y qué no)

- **[Bulletproof React](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md)**:
  carpetas por *feature* más una base compartida. Dos reglas que se hacen cumplir: **un feature
  no importa de otro**, y las dependencias van **en un solo sentido** (shared → features → app).
  Cada feature usa sólo las subcarpetas que necesita. Su propio
  [AGENTS.md](https://github.com/alan2207/bulletproof-react/blob/master/AGENTS.md) es el modelo de
  nuestras fichas `LEEME.md`: un renglón por carpeta, qué es y qué reglas tiene.
- **Feature-Sliced Design**: nos quedamos con la idea de fondo —capas con dependencia en una
  sola dirección, vigiladas por una herramienta y no por la memoria de alguien— y **dejamos sus
  siete capas**: para una persona y su asistente son más indirección de la que se necesita.
  (Hay equipos que migraron de FSD a Bulletproof justamente por ese exceso.)
- **Núcleo funcional, cáscara con efectos** (la misma que ya usa el resto del ecosistema: la
  lógica pura va en archivos `.js` sin pantalla ni red, con su prueba de `node`; la pantalla
  los llama).
- **Una ficha por carpeta para el asistente**: el archivo corto que dice qué hay y qué no se
  toca. Es lo que permite pedir un cambio chico sin darle el proyecto entero.

**No hacemos:** pasar a TypeScript, meter un manejador de estado global, ni reescribir la
lógica. Esta propuesta cambia *dónde* vive el código, no *qué* hace.

## La estructura propuesta

```
src/
  main.jsx · Puerta.jsx           (ya existen; no se tocan)
  App.jsx                         ← sólo el esquema: pestañas y estado compartido (≤ 250 líneas)
  shared/                         ← lo que usan varias pestañas; NO importa de features
    teoria/    notas.js · color.js · escalas.js · acordes.js · progresiones.js · cifrado.js
    audio/     audio.js · mic.js
    ui/        tema.js · (piezas de teoría: Piano, FnCard, Circulo…)
    bandoneon/ tablas.js · layouts.js · almacen.js · csv.js · camino.js · voicings.js
               BandBtn.jsx · BandCanvas.jsx · BandEditor.jsx · modales
  features/                       ← una carpeta por pestaña; NO importan unas de otras
    codigo/        ElCodigoTab · rueda · práctica · capitulos.js (el texto del manual, solo datos)
    teoria/        las seis lecciones
    bandoneon/     la pestaña Bandoneón
    entrenador/    useEntrenador.js + un panel por modo (forma, notas, camino, colores, acordes,
                   escalas, líneas, construir, armonizar)
    herramientas/  acorde/ · progresion/ · biblioteca/ · quintas/ · modos/ · colores/
    clases/        Organizador · Mis tareas · ingresos · registro de lo que se practica
```

Cada carpeta lleva un `LEEME.md` de **hasta 40 líneas**: qué hace, qué archivos tiene, qué otras
carpetas usa, qué **no** se toca y cómo se prueba. Cada feature se publica con un `index.js`;
sólo `App.jsx` los importa. Cuando una pestaña necesita ir a otra (por ejemplo «Practicar» abre
el Entrenador), lo pide por una función que le pasa `App.jsx`, no importando al otro feature.

## Seis reglas (las vigila una prueba, no la buena voluntad)

1. **Un archivo, un tema, hasta 300 líneas** (400 como máximo duro; los archivos de datos
   —como el manual— pueden pasar y lo declaran con `// @datos`).
2. **Dependencias en un solo sentido**: `shared` no importa de `features`; un feature no importa
   de otro; sólo `App.jsx` conoce a todos.
3. **La lógica pura no sabe de pantalla**: nada de React, `window` ni `localStorage` en
   `shared/teoria`, `shared/audio` (lo que no sea el motor de sonido) ni `voicings.js`. Cada
   archivo así tiene su prueba de `node`.
4. **Lo que se guarda en el teléfono tiene un solo dueño**: las claves `bandomaps_*` se
   declaran en un archivo y nadie escribe una a mano en otro lado.
5. **Lo intocable está nombrado** en la ficha de cada carpeta (la medición `medir()`,
   `window.__tab`, `__ALUMNO`, `__USUARIO`, las claves de guardado, `Puerta.jsx`, `public/cuenta/`).
6. **Una subida nunca es el archivo entero de un área grande**: se entregan archivos completos
   *de un módulo chico*. (Es la respuesta al problema del 9-nov; depende de la decisión V8.)

La prueba que las vigila (`pruebas/arquitectura.mjs`, sin npm) se escribe en la fase 0 y empieza a
exigir desde que existe la primera carpeta nueva.

## Cómo se parte sin romper nada

**Mover, no reescribir.** En cada paso se corta un tramo de `App.jsx`, se lo pega tal cual en su
archivo nuevo, se agregan los `import`/`export` y nada más. Tres controles automáticos:

- **`pruebas/mover.mjs`** *(a construir)*: compara el conjunto de renglones de código antes y
  después, ignorando `import`/`export`. Si un renglón cambió o desapareció, falla: es la prueba de
  que sólo se movió.
- **`pruebas/humo.mjs`** *(a construir)*: abre la app en un navegador, entra a cada pestaña,
  guarda el HTML que dibuja y lo compara con el de antes del paso. Falla si aparece un error en la
  consola o si cambia lo que se ve. Corre en el chat de Claude; Mariano no instala nada.
- **Los bancos de siempre** (`codigo`, `gestos`, `medir`, `puerta`, `registro`, `usuarios`) y
  `vite build`.

Una fase se publica **sólo si los tres pasan**. Cada fase es una subida chica y se puede deshacer
sola.

## El plan, fase por fase

Los tamaños salen de `areas.json` (se pueden recalcular con `node pruebas/areas.mjs`).

| Fase | Qué se mueve | Líneas | Queda | Riesgo | Lo que se gana |
|---|---|---:|---|---|---|
| **0** | **Nada del código** ✔ *hecha el 14-nov.* Se escribieron `humo`, `mover`, `arquitectura`; se decidió V8–V11; se borraron los 36 archivos viejos | 0 | la red de seguridad | ninguno | Se puede empezar a mover sin miedo |
| **1** ✔ *hecha el 14-nov* | Lo puro, sin pantalla: notas y color, estilos, sonido, teoría de acordes, biblioteca (datos), tablas del teclado, **formas recomendadas** (el texto del manual pasó a la fase 3, ver abajo) | 733 | `shared/teoria`, `shared/audio`, `shared/ui/tema`, `shared/bandoneon/{tablas,voicings}.js` | bajo | **Las formas recomendadas se vuelven un archivo de ~50 líneas con su prueba**: se pueden rehacer con el criterio del profesor sin abrir el resto |
| **2** | Piezas compartidas con pantalla: dibujo y editor del teclado, guardado del teclado, piezas visuales de teoría, ayudas del Entrenador, cifrado y micrófono | 1.955 | `shared/bandoneon/*`, `shared/ui/teoria/*` | medio | Un cambio en el teclado se prueba en un lugar |
| **3** | Pestañas chicas: El Código (con su manual), Teoría, Quintas, Modos, Colores, Clases y registro | 1.882 | `features/codigo`, `teoria`, `herramientas/{quintas,modos,colores}`, `clases` | medio (clases: alto, toca datos de alumnos) | Cada pestaña es una carpeta que un chat gratuito abre entera |
| **4** | La raíz y el armador de acordes: las tres herramientas de adentro de `BandoMapsApp` pasan a su carpeta; `App.jsx` queda como esquema | 866 | `App.jsx` ≤ 250 líneas, `features/herramientas/{acorde,progresion,biblioteca}` | alto (es el centro) | Se ve de un vistazo qué pestañas hay y qué estado comparten |
| **5** | Pestaña Bandoneón | 491 | `features/bandoneon/` (4 archivos) | alto | Se toca la escucha física sin mover el mapa |
| **6** ✔ *hecha el 16-nov* | **Entrenador**: un hook `useEntrenador` con el estado y **un panel por modo** | 1.129 | `features/entrenador/` (~10 archivos) | alto | El archivo más grande del proyecto deja de existir; las formas recomendadas se enchufan en un panel |
| **7** ✔ *hecha el 17-nov* | **La plataforma al día**: React 19 + React Compiler; app instalable que anda sin conexión (como el panel); escucha con AudioWorklet; caché persistente de la base | — | `vite.config.js`, `public/manifest`, `sw.js`, `shared/audio/mic.js` | medio | Menos código a mano, se practica sin señal, la escucha no se traba |

**Unas 19 subidas chicas** en total (0: 2 · 1: 2 · 2: 2 · 3: 3 · 4: 2 · 5: 1 · 6: 4 · 7: 3). Se puede
frenar entre fases sin perder nada: después de la fase 1 el proyecto ya anda mejor que hoy.

**Por qué este orden:** primero lo que no tiene pantalla (no hay nada que romper a la vista),
después lo que usan varias pestañas, después cada pestaña sola, y al final el Entrenador, que
depende de todo lo anterior y es el más enredado (34 estados que se reparten entre modos).

## El carril de producto: lo que los alumnos notan

Corre en paralelo a las fases 2 a 7, de a una mejora por vez y siempre en una carpeta nueva y
chica (así nunca vuelve a crecer un archivo gigante). En orden de valor para el alumno:

| | Qué | De dónde sale | Necesita |
|---|---|---|---|
| A | **La práctica del día**: 5 a 10 minutos con lo que más le falla a cada uno, que se repite espaciado | Las apps de mayor uso y el aprendizaje en sesiones cortas; los datos ya se miden desde el 8-nov | fase 1 + la pestaña «Alumnos» |
| B | **Nunca sólo color**: nombre de la nota o una marca en cada botón, y un modo que lo garantice | Accesibilidad: hay quien no distingue bien algunos colores | fase 1 (`shared/ui/tema.js`) |
| C | **El dedo en el botón** y **ayudas que se apagan** con el avance | Apps de acordeón de botones (dedos, nombres que se ocultan) | fase 2 (teclado) |
| D | **Formas recomendadas** del profesor, con «ver todas las notas» aparte | El pedido de Mariano | fase 1 + respuestas V6, V7, V11 |
| E | **Láminas del teclado para imprimir** | Herramientas web de bandoneón | fase 2 |
| F | **Metas del docente** en vez de puntos («3 prácticas con 80 %»), con una racha suave y medida | El juego liviano ayuda a volver; no hay pruebas serias de que las rachas enseñen | tareas con meta (plan de BandoMaps) |
| G | **Escucha que corrige al tocar**, probada con un bandoneón real | Yousician y Skoove escuchan y corrigen | fase 7 (AudioWorklet) |

Lo que decide el orden real es el profesor: está como pregunta en su panel.

## Qué gana el desarrollo: potencia por áreas

- **Trabajo en paralelo sin pisarse**: Mariano puede afinar *El Código* mientras otro cambio
  toca *Quintas*; ninguna subida lleva más que su carpeta.
- **Cada área es una conversación completa con un asistente**: la ficha + los archivos de la
  carpeta suman entre 1 y 14 mil unidades. Entra en el cupo gratuito con lugar para pensar y
  contestar. Hoy no entra.
- **Contenido separado de lógica**: el texto del manual (`capitulos.js`) y la biblioteca de
  progresiones son datos; se corrigen sin tocar código que suena o dibuja.
- **Cada cambio de lógica trae su prueba**: la teoría, el sonido y las formas se prueban con
  `node`, sin abrir un navegador.
- **Menos riesgo para los alumnos**: una subida chica cambia poco; si algo falla, se deshace esa.

## Trabajar con poco cupo: una intervención enfocada

Mientras `App.jsx` siga entero (fase 0 a 6), cada área se baja como un **paquete**: la guía
general + la ficha del área + el código de esa área recortado del archivo. Desde el panel de
Mariano: *Trabajar con tu propio chat → Paquete de un área*. Cuando una área ya sea carpeta, el
paquete trae sus archivos reales; lo que ve Mariano no cambia.

La regla de la intervención: **un área, hasta tres archivos, hasta 400 líneas tocadas**, y se
devuelve **código completo de lo que cambió** (la función o el archivo entero, nunca «…» ni
fragmentos sueltos) más cómo probarlo. Lo analiza Claude contra el resto del proyecto antes de
publicar, porque un cambio chico puede chocar con otra área.

## Decisiones que necesito (están en el panel de Mariano)

## Decisiones tomadas (14-nov-2026)

- **V8** — Mariano: «sigo subiendo el archivo, pero siempre bajándolo de GitHub antes de editar». Entonces
  cada subida suya se compara con `node herramientas/mover.mjs` y `node pruebas/humo.mjs` antes de publicarse.
- **V9** — Mariano: «sí, el plan completo, una fase por vez (con tu OK en cada una)». **Mauro aprobó el plan
  y la fase 0 el 14-nov**; cada fase siguiente espera su OK.
- **V10** — sí: se borraron los 36 archivos viejos sin uso (`src/components`, `theory`, `audio`). La prueba de
  humo dio igual antes y después.
- **V11** — las formas recomendadas van en la base de datos de BandoMaps, con una pantalla para editarlas
  (Mariano). Es de la fase 1 en adelante y toca reglas de Firestore: se planea aparte.

## Fase 0: hecha (14-nov-2026)

No se tocó una línea de `App.jsx`. Entraron la red de seguridad y la limpieza:

| Pieza | Qué hace | Cómo se corre |
|---|---|---|
| `herramientas/mover.mjs` + `pruebas/mover.mjs` | compara los renglones de código de antes y después, ignorando `import`/`export`: prueba que sólo se movió | `node herramientas/mover.mjs --base <rama> src/App.jsx <archivos nuevos…>` |
| `pruebas/humo.mjs` + `pruebas/humo/` | compila, abre la app en un navegador (con una cuenta de mentira), entra a cada una de las 12 pestañas (11 hasta la pestaña Ejecución de Mariano, 22-nov-2026). Regla 6 (23-nov): un `XxxTab.jsx` exporta `XxxTab` y compara el HTML con la foto guardada; falla con cualquier error de consola | `node pruebas/humo.mjs` (`--guardar` sólo al empezar una fase con la app sana) |
| `herramientas/arquitectura.mjs` + `pruebas/arquitectura.mjs` | las seis reglas de arriba sobre `src/shared` y `src/features` (se exigen solas cuando existen) y los intocables hoy | `node pruebas/arquitectura.mjs` |

La prueba de humo usa Playwright del entorno del chat; no agrega nada a `package.json`.
**Antes de publicar una fase, las tres pasan, más los bancos de siempre.**

## Fase 1: hecha (14-nov-2026)

Mauro aprobó el plan y la fase 0; la fase 1 se hizo el mismo día. **`App.jsx` pasó de 7.322 a 6.586 líneas** y
nacieron diez archivos (`src/shared/teoria/{notas,color,escalas,acordes,progresiones}.js`, `shared/ui/tema.js`,
`shared/audio/audio.js`, `shared/bandoneon/{tablas,voicings}.js`, `features/herramientas/biblioteca/datos.js`),
cada carpeta con su `LEEME.md`. Se hizo con `herramientas/partir.mjs`, que **mueve** las declaraciones de `App.jsx`
(sólo agrega `export` donde otro archivo lo usa y los `import`), con el plan en `herramientas/fase-1.plan.json`.

Comprobado: `herramientas/mover.mjs` dice «sólo se movió: 6.772 renglones, ninguno cambió»; la prueba de humo
da **igual en las 11 pestañas** y sin errores; los bancos de siempre dan verde; y `pruebas/teoria.mjs` (9 casos)
prueba por primera vez la teoría y las formas recomendadas sin pantalla.

Dos cambios respecto del plan, y por qué:

- **El texto del manual (`CAPITULOS`) no se movió.** No es sólo texto: usa componentes de la pestaña El Código
  (`TiraCromatica`, `RuedaCromatica`, `MixFigure`…) que salen en la fase 3. Va con ella.
- **`itemsMano` (8 líneas) pasó de las ayudas del Entrenador a `shared/bandoneon/tablas.js`**: las formas
  recomendadas lo necesitan y `shared` no puede mirar hacia arriba. Es lo único que se movió fuera de su área.

**Lo que se gana ya:** las formas recomendadas son un archivo de 55 líneas (`shared/bandoneon/voicings.js`) con
su prueba; se pueden rehacer con el criterio del profesor (marcato y lleno, sin la 5ª) sin abrir el resto.
**La fase 2 está hecha** (ver abajo).

## Fase 2: hecha (14-nov-2026)

Mauro la aprobó en el panel (`harmonia:B3`). **`App.jsx` pasó de 6.586 a 4.571 líneas** y nacieron 23 archivos con
las piezas compartidas con pantalla:

- `shared/ui/teoria/` (`notas.jsx`, `Piano.jsx`, `Funciones.jsx`, `Circulo.jsx`), `shared/ui/controles.jsx`, `shared/ui/Popover.jsx`;
- `shared/bandoneon/` (`layouts.js`, `almacen.js`, `csv.js`, `Botones.jsx`, `Teclado.jsx`, `Modales.jsx`, `Editor.jsx`, `acordes-base.js`, `camino.js`);
- `shared/teoria/` (`cifrado.js`, `etiquetas.js`), `shared/audio/mic.js`, `shared/almacen/preferencias.js`, `shared/claves.js`;
- `features/entrenador/ayudas/` (`lienzo.jsx`, `controles.jsx`, `formas.jsx`).

Se hizo con `herramientas/partir.mjs` (plan en `herramientas/fase-2.plan.json`). Para esta fase aprendió a poner solo los
`import` de React, de `pitchfinder` y de lo que ya salió en la fase 1 (y arregló que un `...nombre` no se contaba como uso).

Comprobado: `mover.mjs` dice que sólo cambian **3 renglones, a propósito** (los que leen o guardan el estilo de cifrado: la
clave `bandomaps_…` pasó a `shared/claves.js`, regla 4); la prueba de humo da **igual en las 11 pestañas y sin errores**; los
bancos de siempre dan verde; y **`pruebas/indefinidos.mjs` es nueva**: busca en todo `src/` nombres usados sin importar. La
hizo falta porque el humo atrapó un `hexToRgb` que faltaba, y un import que falta no rompe al compilar sino al tocar esa pantalla.

Tres decisiones de orden: el estilo de cifrado se guarda en `shared/almacen/preferencias.js` (no en `teoria/`, que es pura);
las piezas del Entrenador que sólo usa el Entrenador van a su feature y las que usan varias pestañas a `shared`; y
`areas.json` marca las cinco áreas como movidas y corrige los límites de las que siguen en `App.jsx`.

**La fase 3 está hecha** (ver abajo).

## Fase 3: hecha (14-nov-2026)

Mauro la aprobó en el chat el mismo día. **`App.jsx` pasó de 4.571 a 2.467 líneas** y salieron las pestañas
El Código, Quintas, Modos, Colores, Teoría, Organizador y Mis tareas, con sus piezas (24 archivos):

- `features/codigo/` (`ElCodigoTab.jsx`, `capitulos.jsx`, `entrena.jsx`), `features/clases/` (`OrganizadorTab.jsx`,
  `MisTareasTab.jsx`, `org.jsx`; `PanelIngresos.jsx` salió el 14-dic-2026), `features/teoria/` (`TeoriaTab.jsx`, `lecciones.jsx`, `piezas.jsx`),
  `features/herramientas/{quintas,modos,colores}/`;
- lo que usan varias pestañas pasó a `shared/`: `ui/codigo/` (figuras y rueda de la paleta), `ui/ayudas.jsx` (selectores y
  desplegables, que se movió desde `features/entrenador/ayudas/` porque Teoría también los usa), `teoria/{romanos,color-hsl,quintas}.js`,
  `almacen/romanos.js`, `bandoneon/acorde.js`, `audio/tocar.js` y **`medicion.js`** (`medir()` y `medirLote()`, intocables).

Comprobado igual que antes: `mover.mjs` marca **sólo 7 renglones cambiados, a propósito** (las claves `bandomaps_…` pasaron a
`shared/claves.js`, con el mismo texto); humo **igual en las 11 pestañas**; arquitectura, nombres sin definir y los demás bancos
en verde. Dos cosas que la fase enseñó: un `.js` que lleva JSX tiene que llamarse `.jsx` (`capitulos` y `org`), y `pruebas/medir.mjs`
ahora mira todo `src/` y no sólo `App.jsx`, porque los ejercicios ya no viven ahí.

Un feature no importa de otro: lo que dos pestañas compartían subió a `shared/` (Modos y Colores son del mismo feature `herramientas`).

**Las fases 4 y 5 están hechas** (ver abajo).

## Fases 4 y 5: hechas (14-nov-2026)

Mauro las pidió juntas. **`App.jsx` pasó de 2.467 a 1.390 líneas**; lo que queda es `BandoMapsApp` (538 líneas: el estado, el menú
y las pestañas puestas en pantalla) y `EntrenadorTab`, que es la fase 6.

- **Fase 4:** el armador de acordes y su disposición a `shared/bandoneon/` (`armador.jsx`, `disposicion.jsx`: los usan Acorde y
  Bandoneón), el aviso inicial a `features/aviso/`, y las pestañas **Acorde, Progresión y Biblioteca** a `features/herramientas/`.
  Esas tres vivían como bloques adentro de la raíz: salieron con **`herramientas/vista.mjs`**, que las vuelve componentes sin
  tocar su texto. **El estado se quedó en la raíz y les llega como props**, porque si se mudara con ellas se reiniciaría al cambiar
  de pestaña (lo que el alumno escribió se perdería, y el humo no lo vería).
- **Fase 5:** la pestaña Bandoneón a `features/bandoneon/BandoneonTab.jsx`. Era un componente de 489 líneas y la regla 1 pide
  ≤ 400, así que tres bloques de lógica (sonido, escucha por micrófono y marcas) salieron a `hooks.jsx` con
  **`herramientas/hook.mjs`**: el texto de adentro es el mismo y cada hook recibe lo que necesita del componente.

Comprobado: `mover.mjs` marca sólo lo que cambió a propósito (4 renglones de claves a `shared/claves.js` y los encabezados,
`return` y llamadas de los tres hooks y las tres pestañas); humo **igual en las 11 pestañas**; arquitectura, nombres sin definir
y los demás bancos en verde. **La prueba de humo ahora también toca**: después de las fotos aprieta hasta 40 botones de ocho
pestañas (260 en total, con el sonido y el micrófono de Bandoneón) y falla si algo se rompe al usarlo.

## Fase 6: hecha (16-nov-2026, con el OK de Mauro en el chat)

**`App.jsx` pasó de 1.390 a 263 líneas**: queda el esquema (`BandoMapsApp`, los imports y nada más del Entrenador). En cuatro subidas:
1. Lo que el Entrenador compartía con otros features subió a `shared/` (`HojaDeColor`, `inpS`, `nomDedo`; regla 2).
2. El estado y la lógica salieron a **siete hooks** con `hook.mjs` (`hooks.jsx`, `acordes.jsx`, `camino.jsx`); la clave
   `bandomaps_mis_acordes` pasó a `shared/claves.js` (regla 4). Lección: `hook.mjs` escribía los `import` relativos a la
   carpeta del destino, y la subida quedó unos minutos sin compilar en `main` — el humo lo avisó, pero su código de salida
   quedó detrás de un pipe. Desde entonces el humo se corre mirando el exit de verdad.
3. **Un panel por modo** con `vista.mjs` (`paneles/`: escalas, camino, arpegio, voz, construir y líneas) y las piezas
   compartidas de pantalla a `piezas.jsx`; el estado les llega como props, como en la fase 4.
4. `EntrenadorTab` (369 líneas, ≤ 400) a `features/entrenador/` con `partir.mjs`; `areas.json` pasó el área a `archivos`
   y la prueba de áreas ahora exige que lo ÚNICO con tramos en `App.jsx` sea la raíz.

Comprobado en cada subida: `mover.mjs` marca sólo lo agregado a propósito (hooks, llamadas y props); humo **igual en las
11 pestañas**; arquitectura, nombres sin definir y los demás bancos en verde.

## Fase 7: hecha (17-nov-2026, Mauro: «sí, dale con la fase 7»)

**La plataforma al día**, en tres subidas:
1. **React 19 con el React Compiler** (`vite.config.js`): memoriza solo lo que se hacía a mano con `useMemo`/`useCallback`
   (256 piezas en la compilación). El humo dio las 11 pestañas iguales; sólo cambió el orden de dos atributos de un
   `<input>` (React 19 los escribe distinto) y se rehízo esa foto.
2. **Instalable y sin conexión**: `public/manifest.webmanifest` con los íconos (la rueda de la paleta `NC`) y
   `public/sw.js` (`bandomaps-sw-1`): las páginas con red primero, `/assets/` y el SDK de Firebase de la copia, y lo de la
   primera visita guardado (al instalarse y con la lista que le pasa la app). La base no pasa por el service worker:
   `public/cuenta/firebase.js` (`cuenta-init-2`) usa la **caché persistente de Firestore**. Probado en un navegador:
   con la red cortada, la app vuelve a abrir. Banco `pruebas/plataforma.mjs` (10).
3. **La escucha en un AudioWorklet** (`shared/audio/mic.js`, `features/bandoneon/hooks.jsx`): el espectro y la estimación
   corren en el hilo del audio y ya no esperan a que la pantalla dibuje. El espectro es EL MISMO del AnalyserNode
   (Blackman, |X|/N y el suavizado de la especificación): comparado en Chromium, 0,0000 dB de diferencia. El código del
   worklet se arma con las mismas funciones (una copia). Sin AudioWorklet, sigue el camino de antes. Probado con la app
   compilada y un micrófono falso que toca Re–Fa♯–La: «Re4 · Fa♯4 · La4 → Re mayor» por los dos caminos. Banco
   `pruebas/escucha.mjs` (8).

**El plan de arquitectura está completo.** Lo que sigue es el carril de producto (arriba), en el orden que decida el profesor.

## Estado al 2-dic-2026: qué encontró la ronda después de las subidas de Mariano

Desde la fase 7 (17-nov) Mariano subió 109 commits; entre el 26 y el 28-nov, nueve, que nadie había comprobado (el último arreglo mío es del 24-nov,
`2a54ea1`, y con él `arquitectura.mjs` y `muestras.mjs` estaban **en verde**). Con `main` en `81ff6c8`:

| Banco | Resultado | Qué dice |
|---|---|---|
| `humo.mjs` | la app compila y abre las **12 pestañas sin errores** | 2 pestañas «cambiaron lo que dibuja»: Bandoneón (la barra de arriba, más compacta) y Ejecución (`zIndex` 2147483000, pantalla completa): son los cambios de Mariano; la foto se rehizo |
| `arquitectura.mjs` | **11 de 12 en verde** | `src/` ya no cumple lo exigido: regla 4 (`EjecucionTab.jsx` escribe `"bandomaps_ejecucion"` a mano) y regla 2 (seis imports cruzados en `features/bandoneon/disposicion.jsx`, copia suelta de la de `shared/bandoneon/`) |
| `muestras.mjs` | **94 problemas** | las muestras del 28-nov no pasaron por `coser-muestras.py` (ver `MUESTRAS.md`, al final) |
| `gestos`, `codigo`, `medir`, `puerta`, `registro`, `usuarios`, `areas`, `mover`, `teoria`, `plataforma`, `escucha`, `indefinidos` | verdes | |

Nada de esto rompe la app. La causa es una sola, y la misma del 23-nov: archivos **completos y viejos** subidos encima de lo nuevo (la regla 4 se
arregló el 23 y el 24-nov y se pisó tres veces) y archivos subidos a la carpeta equivocada. Lo coherente con este plan es: pasar `calcAnchos` ampliada
a `shared/bandoneon/disposicion.jsx` y borrar la copia, volver a importar `CLAVES.ejecucion`, y decidir qué se hace con las muestras. Son decisiones de
Mariano y de Mauro: la ronda **no revierte ni corrige sola** (`ronda/trabajos/130-bandomaps-commits.md`). Tamaños de hoy: `BandoneonTab.jsx` 373
líneas y `EjecucionTab.jsx` 365 (pasan las 300 que avisan; ninguno llega a las 400 que fallan); `App.jsx` 268.

**Actualización del 3-dic-2026 (Mauro: «hacé las modificaciones mecánicas, las evidentes»).** Se hicieron las dos: `calcAnchos` ampliada pasó a
`shared/bandoneon/disposicion.jsx` y se borró la copia de `features/bandoneon/`, y `EjecucionTab.jsx` volvió a importar `CLAVES.ejecucion`.
**`arquitectura.mjs` pasa 12 de 12.** Sigue en rojo `muestras.mjs` (94 problemas), que es una decisión de Mariano y de Mauro (`MUESTRAS.md`, al final).
El plan para que todo quede coherente y no vuelva a pasar: `PLAN-DE-COHERENCIA.md`.

