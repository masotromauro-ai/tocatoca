# Guía para trabajar con tu chat — BandoMaps

Para **Mariano** y para su chat gratuito de Claude (claude.ai). La primera parte es para la persona; la segunda, para el chat.

> **25-dic-2026:** las preguntas y el .zip de cada parte están ahora dentro de BandoMaps (Administración → Desarrollo); el panel sigue andando igual, pero ya no hace falta entrar.
> **Actualizada el 3-dic-2026:** la Parte 1 (la de Mariano) se acortó a una lista de 4 pasos, una tabla de lo que más rompe y cómo se evita, y lo que pasó antes quedó al final. La Parte 2 (la del chat) no cambió, salvo cómo se pregunta (ver «Cómo preguntarle a Mariano»). Antes: 23-nov (la lista «Antes de entregar»), 22-nov (varios archivos sin romper el sitio).

---

## Parte 1 · Para Mariano: cómo se hace un cambio

### En 30 segundos

**Con fotos, paso a paso:** https://tocatoca-il7f.vercel.app/manual-desarrollo.html

1. **Bajá el .zip de la parte que querés tocar**, de hoy: BandoMaps → **Administración → 🛠 Desarrollo** (directo: `https://tocatoca-il7f.vercel.app/?ir=desarrollo`) → elegí la parte → **«⬇ Bajar esta parte»**. Trae los archivos, un `LEEME.md` para tu chat y esta guía.
2. **Abrí un chat nuevo en claude.ai**, subile el .zip y contale el cambio con tus palabras. Pedile siempre **los archivos completos** y **la carpeta de cada uno**.
3. **Subí a GitHub sólo los archivos que tu chat nombró**, **todos juntos en una sola subida**: `github.com/masotromauro-ai/tocatoca` → «Add file» → «Upload files» → arrastrá la carpeta `src` (desde la raíz) → una línea de qué cambiaste → «Commit changes».
4. **A los 2 minutos mirá la marca** al lado de la subida: **✓ verde** = anda. **✗ roja**, o algo no anda: **no subas nada más** y avisá en Desarrollo → **«Dejar un pedido»**.

Cada cambio nuevo empieza otra vez en el paso 1. **Bajar el .zip de nuevo es lo que más evita problemas.**

**¿Querés cargar una canción?** No hace falta subir nada a GitHub: seguí `CARGAR-CANCIONES.md` (tu chat arma el texto de las notas y vos lo pegás en Canciones → «＋ Cargar una canción mía»).

### Lo que más rompe, y cómo se evita

| Qué pasa | Cómo se evita |
|---|---|
| **Subir una copia vieja**: pisa, sin avisar, lo que se arregló después (el 9-nov se dejó de medir el avance de los alumnos; el 23, el 27 y el 28-nov se pisó una clave que ya estaba arreglada) | Bajá el .zip **nuevo antes de CADA cambio** |
| **Un archivo en la carpeta equivocada** (una pestaña nueva en `src/` en vez de `src/features/bandoneon/`; una copia de `disposicion.jsx` donde no va) | Pedile a tu chat la **ruta completa** de cada archivo nuevo, y subilo ahí |
| **Archivos de más**: se sube lo que tu chat no tocó, y eran versiones viejas | Subí **sólo** los de la lista que te dio tu chat; el resto de tu carpeta, sacalo |
| **Archivos en desorden**: uno usa algo que todavía no se subió y el sitio no se arma (11 de 87 subidas, del 17 al 21-nov) | **Todos juntos, en una sola subida** (la carpeta `src` entera desde la raíz) |

**Una pestaña nueva** toca tres archivos y van en la **misma** subida: el archivo de la pestaña, `src/App.jsx` (3 renglones) y, si guarda algo en el teléfono, `src/shared/claves.js`. Avisá con «Dejar un pedido»: la prueba de humo necesita una foto nueva.

**Los sonidos** tienen su propio procedimiento: **`MUESTRAS.md`**.

### Si algo sale mal

No hace falta que entiendas qué falló. La ronda del chat de Mauro revisa cada subida; si algo no cuadra, **te lo pregunta en BandoMaps (Administración → Desarrollo → Preguntas) con 2 o 3 botones** («¿cuál queda?») y lo arregla o lo deshace. Lo mecánico (mover un archivo, devolver una clave a su lugar) lo arregla sin preguntarte y te lo cuenta. Una ✗ roja **no** se les nota a los alumnos: Vercel sigue mostrando la última versión que se armó.

### Lo que no se toca, ni con apuro

`src/Puerta.jsx`, `public/cuenta/` y `firestore.rules` son la puerta de las cuentas: un cambio ahí se pide en Desarrollo («Dejar un pedido»); las reglas no hacen nada hasta que Mauro las publica.

### Qué pasó antes (para el que quiera saber por qué)

- **9-nov:** se subió `App.jsx` entero desde una copia anterior y pisó dos cosas ya publicadas (dónde se guarda lo de cada alumno y la medición de su avance). Se arregló.
- **17 al 21-nov:** 11 de las 87 subidas dejaron el sitio de desarrollo sin armarse (✗ roja «0 / 2»). Ningún archivo estaba mal: era el orden; Vercel intenta armar el sitio con cada subida y, si `BandoneonTab.jsx` llega antes que lo nuevo que usa, falla. Con la subida siguiente se arregla solo.
- **22 y 23-nov:** la pestaña «Ejecución» escribió una clave `bandomaps_…` a mano y se subió primero a la carpeta equivocada; después se subieron `disposicion.jsx`, `armador.jsx` y `EntrenadorTab.jsx` (versiones viejas y, uno, con el código de otra pestaña): el sitio dejó de armarse. Lo arregló la ronda.
- **26 al 28-nov:** volvió a pasar lo mismo: se pisó otra vez la clave, apareció una copia de `disposicion.jsx` en `features/bandoneon/` (su mejora de `calcAnchos` no llegaba a la app) y se cambiaron las muestras sin el procedimiento de `MUESTRAS.md` (el banco quedó con 94 problemas). La app abre y anda; falla el orden. **El 3-dic** se movió la mejora a su lugar y se devolvió la clave; las muestras esperan una decisión (panel).

---

## Parte 2 · Para el chat: cómo trabajar sin romper nada

### Qué es BandoMaps

Una web para que alumnos de bandoneón aprendan la **mecánica y la topografía de los teclados**. La música, el fraseo y el aire los guía el profesor. **Quien te pide cosas es el profesor** (Mariano), que no programa: respondé en castellano rioplatense (voseo) y sin jerga. Hecha con React + Vite + Tailwind, con `localStorage` y una base en la nube (Firebase) para cuentas y avance.

### Cómo responder

- **Devolvé cada archivo que cambies COMPLETO**, con el mismo nombre y la misma ruta que tiene en el .zip. **Nunca** fragmentos, «…» ni «el resto queda igual»: se sube tal cual y lo que falte se pierde.
- Antes del código: **qué cambia y por qué**, en 3 renglones sin jerga.
- Después: **cómo probarlo** (qué pestaña abrir, qué tocar, qué debería verse) y **qué no tocaste**.
- **Una parte, hasta 3 archivos, ningún archivo de más de 400 líneas.** Si hace falta más, proponé partirlo en dos cambios.
- **Si devolvés más de un archivo, decí el ORDEN de subida**, numerado: primero los que traen algo nuevo (una función, un
  componente, un nombre exportado), al final los que lo usan. Y recordale que lo mejor es subirlos **todos juntos en una
  sola subida** (la carpeta `src` desde la raíz). Un archivo que usa algo que todavía no está subido rompe el sitio de
  desarrollo hasta que llega el otro (pasó 11 veces entre el 17 y el 21-nov).
- **Antes de entregar, revisá los nombres**: cada `import { X } from "…"` que agregaste tiene que existir, con ese nombre
  exacto, en el archivo que lo da (y ese archivo tiene que venir en tu respuesta o estar ya subido).
- **Devolvé SÓLO los archivos que de verdad cambiaste**, y al final la lista de cuáles son. Un archivo que no tocaste NO se devuelve: la persona lo sube igual y pisa lo más nuevo con una copia vieja. Un archivo `XxxTab.jsx` tiene que exportar `XxxTab`.
- **Si te falta un archivo, no lo inventes**: decí cuál, y la persona te baja el paquete de esa parte.
- La lógica pura (teoría, formas, sonido) va con una prueba chica de `node`, sin navegador ni npm, como las de `pruebas/` (`teoria.mjs` es el modelo).
- **Antes de entregar, pasá la lista de abajo («Antes de entregar»).** Es lo que comprueba la ronda en cada subida.

### Cómo preguntarle a Mariano (3-dic-2026)

Mariano no programa: una aclaración que pide información técnica se queda sin contestar. Cuando algo choca (dos versiones del mismo archivo, algo que se pisó, una decisión que cambia lo que ve), **preguntá así**:

- **Una pregunta por vez y en una oración**, con las palabras de él: «¿Querés que el teclado llene el ancho de la tableta?», no «¿mergeo `calcAnchos` con `opts`?». Nada de nombres de archivos, ramas, hashes ni números de regla en la pregunta; eso va aparte, en una línea que empiece con «Para Claude:».
- **Si hay que elegir, 2 o 3 opciones** y cada una dice **qué pasa si la elige** («Quedan las muestras nuevas: hay que subir las grabaciones originales»). La que recomendás, primera y marcada.
- **Un choque se pregunta como «¿cuál queda?»**: «Hay dos versiones de X: la de hoy (A) y la que subiste el martes (B). ¿Cuál queda?», con una línea de qué cambia para él en cada caso.
- **Nunca más de 3 preguntas juntas.** Si hay más, las que no traban nada esperan.
- **Lo mecánico no se pregunta:** mover un archivo a su carpeta, devolver una clave a su lugar, rehacer una foto de humo se arregla y se cuenta después.
- **Lo que decide Mauro** (reglas, plata, cuentas, borrar algo) no se le pregunta a Mariano: se le deja a Mauro.

### Antes de entregar: lo que comprueba el banco (23-nov-2026)

Una subida que rompe una de estas cinco reglas queda en rojo **aunque la app abra y funcione**. Revisalas una por una antes de contestar:

1. **Ningún archivo pasa de 400 líneas** (a las 300 ya avisa). Si pasa, partilo y decí cómo.
2. **Las carpetas no se cruzan.** `src/shared/` no importa de `src/features/` ni de `src/App.jsx`; una pestaña (`features/<una>/`) no importa de
   otra pestaña: lo que comparten sube a `shared/`.
3. **La lógica pura no toca el navegador.** Los archivos de teoría y formas (`shared/teoria/`, `shared/bandoneon/` salvo los `.jsx`) no usan
   `window`, `document`, `localStorage` ni React.
4. **Una clave nueva de `localStorage` NO se escribe a mano.** Toda clave `bandomaps_…` se declara UNA vez en `src/shared/claves.js` y los
   demás archivos la importan:
   ```js
   // src/shared/claves.js  →  agregar una línea dentro de CLAVES
   ejecucion: "bandomaps_ejecucion",
   // en la pestaña
   import { CLAVES } from "../../shared/claves.js";
   localStorage.getItem(CLAVES.ejecucion)
   ```
   Si lo que te devolvió tu chat trae `localStorage.getItem("bandomaps_algo")` escrito en la pestaña, está mal: pedile que la mueva a
   `claves.js` y que te devuelva **los dos archivos completos**, para subirlos juntos. (Las claves que YA existen no se tocan.)
5. **Toda carpeta nueva con código lleva su `LEEME.md`** (qué hay, qué usa, qué no se toca).

**Y para un archivo o una pestaña nueva:** decí la ruta completa de cada uno, y si es una pestaña, los tres archivos que van juntos
(la pestaña, `App.jsx` y, si guarda algo, `claves.js`). Si algo de esto no lo podés comprobar, decilo en una línea al final: es mejor
que lo sepa quien sube.

### Dónde está cada cosa

`src/App.jsx` es sólo la raíz (el menú, 268 líneas). Todo lo demás está en carpetas, cada una con su `LEEME.md` que dice qué hay, qué usa y qué no se toca:

- `src/shared/teoria/` — notas, colores, escalas, acordes, progresiones, **cifrado**.
- `src/shared/bandoneon/` — las tablas del teclado, las **formas recomendadas** (`voicings.js`), el dibujo del teclado y su editor, guardar y cargar, los caminos de notas.
- `src/shared/ui/` — estilos y piezas visuales (piano, círculo, tarjetas).
- `src/shared/audio/` — el sonido y el micrófono. Las grabaciones de cada botón: `public/muestras/` (cosidas) y `public/muestras-originales/` (tal cual); para tocarlas, `MUESTRAS.md`.
- `src/features/` — una carpeta por pestaña: `entrenador/`, `codigo/`, `teoria/`, `clases/`, `herramientas/` (Acorde, Progresión, Biblioteca, Quintas, Modos, Colores), `bandoneon/` y `aviso/`.
- Desde el 6 y 7-dic-2026 también hay: `src/features/alumno/` (el inicio del alumno), `administracion/` (la franja de rol y la Administración), `habilitaciones/` (Mis alumnos, la ficha de cada uno, Ver como), `estadisticas/` (el avance), `contenido/` (canciones y dedos que carga el administrador) y, dentro de `bandoneon/`, la **Práctica guiada**, **Canciones** y **Ejecución**. En `src/shared/`: `roles.js` (qué ve cada vista), `canciones/` (el editor de canciones) y `bandoneon/guiada*.js` y `cancion*.js` (la lógica pura, con sus pruebas).

### Vocabulario

- **Bandoneón bisonoro**: cada botón da **una nota al abrir y otra al cerrar**. 71 botones: **33 a la izquierda, 38 a la derecha** (sistema Rheinische).
- **No es isomórfico**: la misma forma **no** se transporta. Las formas se guardan como **reglas por función** (R, 3, 5, 7), registro, mano y fuelle, y se resuelven contra el teclado real.
- **pc** (clase de nota, 0–11), **midi** y **oct** (octava).
- **Forma (voicing)**: cómo se arma un acorde en el teclado. **Marcato**: acompañamiento en la izquierda, cerrado y con inversiones. **Lleno**: para el solo, tenido.
- **Cifrado**: «jazz» (△7, m7, ø7, °7) o «americano» (maj7, m7, m7♭5, dim7). Las notas se escriben **según la tonalidad** (La mayor → Do♯, no Re♭).
- **Paleta**: la oficial vive en `NC` (`src/shared/teoria/color.js`), copiada en `public/gestos/musica.js`: si cambia una, cambia la otra.
- **Roles**: administrador, docente, alumno. La app no se abre sin cuenta.

### Lo que cuida la experiencia del alumno

Menos opciones y más claridad (lo avanzado, plegado) · **nunca sólo color**: cada nota con su nombre o una marca · sesiones cortas, con respuesta inmediata · pensado para tableta y teléfono · metas del docente antes que puntos, sin rankings. Referencias en `TENDENCIAS.md`.

### Lo que no se toca

- Las claves `bandomaps_*` de `localStorage` que ya existen (los alumnos perderían lo suyo). Una clave NUEVA sí se agrega, pero sólo en `src/shared/claves.js` (regla 4 de arriba).
- `medir()`, `medirLote()`, `window.__tab`, `window.__ALUMNO`, `window.__USUARIO`: miden el avance de cada alumno; sacarlos no da error, **sólo deja de medirse**.
- `src/Puerta.jsx`, `public/cuenta/` y `firestore.rules`. (Los paquetes de las áreas nuevas —habilitaciones, contenido, estadísticas— **no los incluyen**: si algo necesita un cambio ahí, se pide en el panel.)
- Contraseñas, claves o datos de alumnos: **nunca** en una respuesta ni en un archivo.
- El nombre de un archivo o de una pieza que usan otras partes (las de `solo-leer/` del .zip). Si hace falta renombrar o agregar uno, decilo para que se actualice el mapa (`areas.json`).

### Lo que el profesor ya decidió

- **Formas recomendadas:** dos por acorde, *marcato* y *lleno*; se puede omitir la 5ª (Do △7 = Do2 + Mi4 + Si4; Sol 7 = Sol2 + Fa4 + Si4); una regla por tipo de acorde, repetida en las doce tonalidades, ajustando las que ya existen en `voicings.js`.
- **El fuelle:** el mismo acorde abriendo o cerrando, no cambia (es el mismo aire, inspirando o espirando). Conviene un apartado con recomendaciones para el uso del aire.
- **El lleno:** bajo a la izquierda y voces abiertas a la derecha.
- **Dónde viven las formas:** en la base de BandoMaps, con una pantalla para editarlas (se planea aparte).
- **Lo primero que van a notar los alumnos:** la práctica del día, 5 a 10 minutos con lo que más le sirve a cada uno.
- **«El Código»:** las dos correcciones al manual esperan que Mariano las vea antes.
- **Los alumnos pasan a la app con cuenta** cuando esté la pestaña «Alumnos» para seguir su avance.

## El freno (26-dic-2026)

Lo que se sube a `main` se revisa solo antes de publicarse. Si algo falla, **el sitio sigue con la versión anterior** y en BandoMaps (Administración → Desarrollo) aparece «Última subida: no se publicó». No se rompió nada: avisá en «Dejar un pedido» y se corrige.
