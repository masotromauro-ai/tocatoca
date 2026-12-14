# features/bandoneon — la pestaña Bandoneón

| Archivo | Qué es |
|---|---|
| `BandoneonTab.jsx` | la pestaña: el teclado (a todo el ancho), los dos lados, el editor (✏️ Editar, ↑ CSV) y los paneles de acordes; va envuelta en un aviso de error (`AvisoError`: si algo falla al dibujar, muestra el mensaje en vez de dejarla en blanco) |
| `Pantalla.jsx` | cómo se reparte la pantalla de Bandoneón: el teclado arriba a todo el ancho y debajo los paneles, **lado a lado** desde 900 px de ancho (cada uno con su `peso`) y **como pestañas** en tableta vertical y celular (Mariano, 27-nov-2026) |
| `EjecucionTab.jsx` | la pestaña **Ejecución** (Mariano, 22-nov-2026): el instrumento virtual en pantalla completa, «Piano» (teclados horizontales) o «Real» (verticales, uno a cada lado), una mano o ambas, con cada teclado fijable a una medida calibrada en centímetros (para la capa de silicona sobre la pantalla). Sus ajustes van en `CLAVES.ejecucion` (`shared/claves.js`), no escritos a mano |
| `sonidoEjecucion.js` | el sonido de la pestaña Ejecución (Mariano, 23-nov-2026): toca con las mismas muestras que Bandoneón pero pasa por un «fuelle» con **presión** (más presión: más volumen y timbre más abierto; menos: más suave y con la entrada más lenta), que se mueve mientras suena. Sólo USA `shared/audio/audio.js` y `hooks.jsx`, no los modifica. La franja «Fuerte / Suave» de `EjecucionTab.jsx` la maneja |
| `EjecucionPiezas.jsx` | las piezas visuales de Ejecución (Mariano, 26-nov-2026): la tecla (`Tecla`), el disco de alineación (`Disco`), el contorno, los selectores (`Opciones`), la franja de presión del fuelle (`FranjaFuelle`) y el panel «Alinear» (`PanelAlinear`) |
| `ejecucionGeometria.js` | la cuenta de Ejecución, **funciones puras** (Mariano, 26 y 27-nov-2026): dónde cae cada botón (`geometria`, `conMedidas`), cómo se coloca el teclado en la pantalla a tamaño real (`colocar`, siempre centrado respecto de la PANTALLA), el estirado (`estirar`, `extension`) y el ajuste a partir de los toques sobre el teclado físico (`ajusteTeclado`: con 1 toque mueve, con 2 mueve, gira y escala, con 3 o más estira ancho y alto por separado). El giro de la forma «Real» es un cuarto de vuelta (`GIRO`) |
| `disposicionReal.js` | las **posiciones reales de los agujeros** del bandoneón, en milímetros (derecha: 38, izquierda: 33), salidas de los dibujos a lápiz del profesor y emparejadas con cada botón de la app por cercanía (error medio de 0,6 mm a la izquierda y 0,9 mm a la derecha contra fotos del instrumento); `AJUSTE` corrige la medida por mano. **Su cabecera cita un `DISPOSICION-REAL.md` que no está en el repositorio** |
| `PracticaCancionTab.jsx` | la pestaña **Canciones** (experimental, 3-dic-2026, Mauro): una mano a toda la pantalla (o las dos sobre la silicona), la cascada de barras, los tres modos, la velocidad y el ajuste del retraso — desde mandos-1 (10-dic-2026, Mauro: «los accesos ocultos la mayoría del tiempo… configuraciones en una punta y tiempo y reproducción en la otra») sin barras: sólo el teclado y las barras, con las esquinas de `CancionMandos.jsx` |
| `CancionMandos.jsx` | (mandos-1) las esquinas discretas (← y ⚙ arriba a la izquierda, ⏱ y ▶ arriba a la derecha, más tenues mientras se toca), las dos hojas laterales (Configuración; Tiempo y reproducción; se cierran tocando afuera), **`FuelleGrande`** (⟵ Sólo abriendo · Sólo cerrando ⟶ · ⟷ Abrir y cerrar, bien grandes) y el ▶ grande del medio |
| `useCancion.js` | el estado de Canciones, sin dibujar: el reloj en **tiempos** (con `performance.now()`, la misma base que `event.timeStamp`), los modos Ver/Espera/Ritmo, el fuelle, la velocidad y las preferencias (`CLAVES.cancion`) |
| `CancionPiezas.jsx` | `Cascada` (canvas: la barra con el color del botón y el anillo que se cierra; llegada al botón se consume mientras dura la nota), `MenuCanciones`, `ResumenCancion` y `Calibrador` |
| `PracticaGuiadaTab.jsx` | la pestaña **Práctica guiada** (experimental, 3-dic-2026, Mauro): los dos teclados completos con el botón que hay que tocar iluminado y latiendo, el que ya se tocó en verde (acordes), el equivocado en rojo un instante; barra con la serie, el ejercicio, el avance y el cronómetro; mandos **Empezar / Pausa / Seguir / Al principio / Anterior / Siguiente** (espacio y flechas también), menú de series y opciones (mano, fuelle, sentido de las escalas, forma, nombres, «pasar solo al siguiente», «sobre la silicona»). Sale de pausa sola al abrir un menú o perder el foco. ⛶ «pantalla limpia»: el teclado en toda la pantalla y los mandos escondidos hasta tocar una esquina |
| `useGuiada.js` | el estado de la Práctica guiada, sin dibujar: serie y ejercicio, paso, inicio/pausa/fin, tiempo, preferencias (`CLAVES.guiada`) y las tareas del profesor (`clases.json`). `leerEjecucion()` **sólo lee** lo que dejó Ejecución |
| `GuiadaPiezas.jsx` | `TeclaGuiada` (el botón con su grado grande y su nota con octava; el dedo del profesor si lo hay), `MenuSeries` y `Resumen`; los latidos se apagan con «reducir movimiento» |
| `hooks.jsx` | tres bloques de lógica sacados tal cual de la pestaña: sonido (`useSonidoBandoneon`), escucha por micrófono (`useEscuchaBandoneon`) y marcas (`useMarcasBandoneon`) |

Se partió en `hooks.jsx` sólo para no pasar las 400 líneas: el texto de adentro es el mismo y cada hook recibe lo que necesita del componente (`herramientas/hook.mjs`). El armador de acordes que usa vive en `shared/bandoneon/` (`armador.jsx`, `disposicion.jsx`).

**El toque en el teléfono (22-nov-2026, «las teclas suenan a veces y otras no; si dejás apretado salta el selector de texto»):** cada tecla se suelta también con `touchcancel` (el teléfono corta un toque largo o cuando entra otra app; antes la nota quedaba «sonando» por dentro y esa tecla no volvía a sonar nunca), `startNote` vuelve a tocar una nota que quedó colgada en vez de ignorarla, el sonido se despierta al LEVANTAR el dedo (`desbloquearAudio` de `shared/audio/audio.js`: Chrome no deja despertarlo al apoyarlo, y Bluetooth u otra app lo vuelven a dormir), y el teclado con sus títulos no se selecciona ni abre menú con el toque largo. No se saca ninguna de las cuatro.

**Dónde se toca (22-nov-2026, «el espacio que percibe la tocada es muy pequeño»):** en el teléfono cada botón queda de unos 20 px, así que el toque NO lo atiende cada botón sino el lienzo (`BandCanvas` de `shared/bandoneon/Teclado.jsx`): va al botón **más cercano** al dedo, hasta medio botón más allá de su borde (`ALCANCE`), con varios dedos a la vez. El editor de teclado sigue con el toque en cada botón (ahí se arrastran). No se vuelve a poner el toque en el botón: el círculo solo es muy chico para un dedo.

**El interruptor «Sonido» (22-nov-2026, Mauro: «un switch que active la nota grabada o la modificada») — SACADO el 27-nov-2026 (Mariano):** daba «Cosido» (`public/muestras/`, continuo y nivelado) o «Grabación original» (`public/muestras-originales/` tal cual). Hoy la pestaña toca siempre la grabación cosida: al abrirse, si había quedado guardada la original, vuelve a la cosida (`setFuenteMuestras("cosidas")`). `getFuenteMuestras`/`setFuenteMuestras` siguen en `shared/audio/audio.js`, y `public/muestras-originales/` sigue siendo la fuente de `coser-muestras.py`. Lo que no se sacó: `useSonidoBandoneon` recibe `{ bellows }` (desde el 14-nov le llegaba vacío y 25 de las 142 fichas sonaban con la grabación de otro botón de la misma altura).

## Lo que Mariano hizo del 22 al 28-nov-2026 (revisado el 2-dic-2026)

**Ejecución (22 al 27-nov, la pestaña nueva).** Dos formas: «Piano» (teclados horizontales) y «Real» (verticales, el izquierdo a la izquierda y el derecho a la derecha, un cuarto de vuelta). Una mano o «Ambas». **«Tamaño real»**: cada botón mide lo que mide el agujero del instrumento (`AGUJERO_MM` 10,6 mm; se agranda `EXTRA_MM` = 2 mm de zona de toque y se dibuja 1 mm menos), con la pantalla calibrada con una regla (`pxcm`, píxeles por centímetro; un cálculo según el aparato antes de calibrar). **«Alinear»**: se pone el teclado físico de silicona sobre la pantalla y un disco blanco con cruz roja en cada agujero (los de las esquinas, con aro amarillo) muestra si el dibujo coincide; los toques sobre los discos calculan el corrimiento, el giro y el estirado (`ajusteTeclado`), y arrastrar un dedo por la zona libre mueve el teclado como un panel táctil. Los ajustes se guardan **por forma, mano y pantalla** (`real-der-fs`, `piano-izq-nf`…: «fs» con pantalla completa, «nf» sin ella) en `localStorage` bajo `CLAVES.ejecucion`. Con la pantalla bloqueada no hay zoom ni desplazamiento, y al salir se suelta todo.

**Bandoneón (27 y 28-nov).** El teclado pasa a ocupar **todo el ancho** (`maxScale` 3,6 → 4,4; la barra de arriba, más compacta) y los paneles van debajo (`Pantalla.jsx`). Se **sacaron**: el interruptor «Sonido» (arriba), el panel «Mapa de alturas» (`MapaAlturas` sigue en `shared/bandoneon/Teclado.jsx` pero nadie lo usa) y la tarjeta «Mi teclado» —queda `✏️ Editar` y `↑ CSV`; **ya no hay botón «⟳ Valores por defecto»** (`clearBtns` sigue en `shared/bandoneon/almacen.js`, sin quien la llame)—. «Marcar» pasa fuera de la barra, junto a las notas; el fuelle se elige con «◀ ▶ Abre» y «▶ ◀ Cierra».

**Las muestras (28-nov).** Se cambiaron 73 archivos de `public/muestras/` (70 reemplazados y 3 nuevos) y las 142 fichas del índice (más largas, de 1,5 a unos 2,8 s, con otro tramo de bucle y un campo nuevo `grabacion`) sin pasar por `pruebas/coser-muestras.py`; ver `MUESTRAS.md`.

## Estado conocido (revisado el 2-dic-2026; lo mecánico se arregló el 3-dic)

La app **compila y abre las 12 pestañas sin errores**. Lo que sigue pendiente se decide entre Mariano y Mauro (nada se revierte solo):

1. ~~`calcAnchos` con opciones no aplicaba~~ **— resuelto el 3-dic-2026.** La ampliación de Mariano (`calcAnchos(…, {llenar, alto})`) estaba en una copia suelta de `disposicion.jsx` en esta carpeta, que nadie importaba: `BandoneonTab.jsx` la pedía y la versión que se usa la ignoraba. Se pasó a `shared/bandoneon/disposicion.jsx` y se borró la copia. **Efecto visible:** en «Apilados», en tableta y compu, los teclados llenan el ancho (botones más grandes); en celular y en «Lado a lado» queda igual.
2. ~~Regla 4 otra vez~~ **— resuelto el 3-dic-2026:** `EjecucionTab.jsx` vuelve a usar `CLAVES.ejecucion`. Volverá a pisarse si se sube una copia vieja del archivo (ver `GUIA-PARA-TU-CHAT.md`).
3. **Las muestras no pasan el banco** (94 problemas): ver `MUESTRAS.md`.
4. **El panel «Mapa de alturas» y el botón «Valores por defecto» se sacaron** y no hay constancia en el repositorio ni en el panel de que se hayan pedido: si fue a propósito, queda dicho acá; si no, hay que devolverlos.

Cómo se prueba: `node pruebas/humo.mjs` (pestaña Bandoneón) y, para el sonido y el micrófono, abrirla y tocar un botón.

## Canciones (3-dic-2026, pedido de Mauro: barras que caen sobre el botón, con el delay al mínimo)

- **Cómo se ve:** la barra nace arriba, con el color del botón que toca, baja por su columna y llega al borde del botón cuando hay que apretarlo; el botón se
  ilumina y en los últimos 0,6 s se cierra un anillo. Se anticipa 2,2 segundos (`LEAD_SEG`). El dibujo es un canvas que no pasa por React.
- **Delay al mínimo:** el toque entra por `pointerdown` con `event.timeStamp` (la hora en que el dedo tocó el vidrio, no la del manejador), el sonido arranca
  en el mismo manejador y el tiempo de la canción corre sobre `performance.now()`. Lo que queda (pantalla, Bluetooth, buffer de audio) se mide con
  **Ajustar el retraso** y se descuenta del toque; los auriculares Bluetooth agregan 150–300 ms y no se pueden evitar desde la aplicación.
- **Modos:** *Ver* (suena sola), *Espera* (el reloj se clava en la nota pendiente: usa el mismo motor que la Práctica guiada) y *Ritmo* (a tiempo ≤ 150 ms,
  casi ≤ 300 ms, perdida; un botón equivocado cuando hay una nota esperando suma un error; un toque suelto no cuenta). Tres estrellas con 95 %, dos con 80 %,
  una con 50 %. Si salió con 90 % o más sube 10 puntos de velocidad; con menos de 60 % baja 10.
- **Qué botón y qué fuelle:** `preparar` (de `shared/bandoneon/cancion.js`) prueba cada botón que suena esa altura con cada fuelle y elige el camino de
  menor movimiento de la mano más el costo de cambiar de fuelle (poco si hay una pausa de un tiempo, mucho si no). El profesor puede fijar `boton` y `fuelle`
  nota por nota. El fuelle de la nota que viene se muestra siempre arriba.
- **La Cumparsita (primera parte):** compases 1 a 15, Sol menor, 2/4, mano derecha, leída a mano del violín de la versión de Tony Wilkinson (CC BY 3.0, IMSLP n.º 83914).
  **Es un borrador:** el compás 8 termina en silencio, falta el acorde final del 16 y no está la segunda parte (compás 17 en adelante, a acordes). Hay que
  escucharla con el profesor antes de dar por buena la melodía. La licencia pide citar al autor de la versión (ya está en la pantalla de Opciones); IMSLP avisa que
  la obra original puede seguir protegida en Estados Unidos.
- **Silicona:** igual que la Práctica guiada, **sin probar con la capa real encima**.
- Prueba: `node pruebas/cancion.mjs` (15 casos) y `node pruebas/humo.mjs` (la pestaña abre sin errores).

## Práctica guiada (3-dic-2026, pedido de Mauro: «una pestaña de práctica experimental para que le proponga a un niño…»)

Qué hace: elegís una serie (escalas, grados, arpegios, acordes, líneas del teclado o las tareas del profesor), tocás **▶ Empezar** y el primer botón se
ilumina con su grado (1, 2, 3… 8) y su nota. Cuando se toca **ese** botón se ilumina el siguiente; un botón equivocado no avanza (se pinta rojo un instante
y se cuenta). Al terminar el ejercicio sale un resumen (pasos, tiempo, errores) y se pasa al siguiente. **«Grados» se entendió como patrones de grados sobre
cada escala** (`PATRONES` de `guiada.js`: tónica y cada grado, saltos de tercera, cuarta y quinta, tríada y de a tres); si Mauro quería otra cosa, se agrega ahí.
- **Qué vale como acierto:** los botones que suenan igual en esa mano (como en «Practicar» del Entrenador). En las líneas del teclado, sólo el exacto. En un acorde
  se tocan los botones iluminados en cualquier orden.
- **Las dos manos o una sola (3-dic-2026, Mauro: «pantalla completa de cada mano para practicar en cada mano»):** el botón «◫ Las dos / ◧ Una mano» de la barra (y
  `prefs.una`, que se recuerda) muestra sólo la mano que practica el ejercicio, a pantalla completa. La forma se elige sola para que los botones queden lo más grandes
  posible (horizontal en pantalla ancha, vertical en pantalla alta: con una mano, el botón pasa de unos 40 px a unos 80 en una tableta horizontal). Un ejercicio de las
  dos manos (acordes) muestra las dos aunque esté en «una mano», y **sobre la silicona se ven siempre las dos** (el lugar de cada teclado se alineó con las dos puestas).
- **Pantalla limpia (7-dic-2026, Mauro: «al ejercicio sólo le interesa el botón y su iluminación»):** el botón ⛶ de la barra deja el teclado en TODA la
  pantalla (margen de 4 px en vez de 12) y, si el navegador deja, prende también su pantalla completa (en el iPhone no deja: la limpia anda igual). Las barras de
  arriba y de abajo pasan a flotar encima y **se esconden mientras el ejercicio anda**; se ven solas en pausa, antes de empezar, al final o con un menú abierto.
  **Un toque en una esquina, fuera de los botones** (cuatro marquitas apenas visibles) las asoma 5 s; tocar el teclado las vuelve a esconder. Una esquina nunca
  tapa un botón: el toque lo recibe la escena sólo si no cayó en uno. ⤢ (o salir de la pantalla completa del navegador) vuelve a como estaba. Banco: `alumno.mjs`.
- **Con las dos manos a la vez**, la que no practica el ejercicio queda más apagada. El fuelle (abre/cierra) cambia qué nota da cada botón y, por eso, qué botones se
  iluminan; una escala que la mano no puede tocar entera con ese fuelle no aparece.
- **Sobre la silicona:** si en Ejecución se alineó «Ambas» a tamaño real, la opción usa ese tamaño y ese lugar; si no hay nada alineado, avisa. **No probado todavía con la
  capa de silicona real sobre un aparato:** con silicona encima, el vidrio capacitivo puede no registrar el toque sobre el botón; hay que probarlo con el molde.
- **Experimental:** sus ajustes (`CLAVES.guiada`) y la forma de los ejercicios pueden cambiar. No guarda nada en la nube ni el progreso de cada alumno (eso sigue en `progreso/` y en «Mis tareas»).
- Prueba: `node pruebas/guiada.mjs` (19 casos, sin pantalla) y `node pruebas/humo.mjs` (la pestaña abre y se toca sin errores).

**Etapas 5 y 6 (7-dic-2026):** la Práctica guiada muestra el dedo de cada botón (`PanelDedos` en `GuiadaPiezas.jsx`; el administrador los carga con «✎ Dedos» → `contenido/digitaciones`; el dedo que puso el profesor en una tarea manda) y Canciones lleva el dedo por nota (`@2` en el texto) y la lista junta las del código con las de la base (`shared/canciones/`); «Mis canciones» abre `EditorCancion`. Ambas aceptan un `pedido` de «Mis tareas» (ver `features/clases/LEEME.md`).

**🎧 Con la grabación** (acomp-1, 8-dic-2026): en Canciones, si la canción de la base tiene grabación, el botón la pone detrás; `useCancion(lista, pedido, conGrab)` toma el reloj del audio (`shared/audio/acompanamiento.js`): las barras corren con la música, en Espera la música espera el toque y en Escuchar no suena el bandoneón. Una parte arranca en su lugar (`desde` de `tramo`).
| `FuellePiezas.jsx` · `PanelAfinacion.jsx` · `useEscuchaCancion.js` · `useCalibracion.js` | fuelle-2 / escucha-1 / afinacion-1 (10-dic-2026): el cartel grande ABRIENDO/CERRANDO y el editor del fuelle; la escucha del micrófono como entrada de Canciones y la calibración del bandoneón (ajustar o ignorar la desafinación). Lógica pura en `shared/bandoneon/afinacion.js`. |

**escucha-2 (10-dic-2026, Mauro: «disminuir el delay de la captación del micrófono… lo que más podría potenciar el sitio»).** El AudioWorklet calcula además un cuadro CORTO (4096 muestras, cada ~11 ms, sin suavizar) que manda con `{rapido:true}`; `escucha.js` lo confirma con 2 cuadros seguidos (`RAPIDA_NECESITO`) y `useEscuchaCancion.js` acepta por ahí SÓLO la nota que se esperaba (`LATENCIA_RAPIDA_MS` 65); los errores siguen saliendo del cuadro largo (`LATENCIA_MS` 390), que no vuelve a contar lo ya tomado (`YA_TOMADA_MS`). Con las muestras grabadas de la derecha: mediana ~63 ms (antes ~394), 0 aciertos falsos (`pruebas/escucha.mjs`). Falta probarlo con un bandoneón real.

**latencia-1 (14-dic-2026, Mauro: «¿es posible aumentar de forma significativa la velocidad de reacción de la escucha del micrófono… en una APK nativa de Android?»).** Antes de decidir, se MIDE en cada aparato: Canciones → ⚙ → «📏 Medir el retraso del micrófono» (`MedirMicrofono.jsx`; la cuenta y el procesador en `shared/audio/latencia.js`, banco `pruebas/latencia.mjs`). Suenan 6 pitidos y 4 notas reales del bandoneón por el parlante; el worklet anota, en el reloj del audio (`currentFrame`), la primera muestra que oye (ida y vuelta = salida + entrada) y cuándo el MISMO cuadro corto de la escucha reconoce la nota. La entrada sale de restar la salida que informa el navegador (`outputLatency`; si no la informa, el total queda como tope). «Descontarlo en Ritmo» guarda la entrada en el aparato (`microMs` de `CLAVES.cancion`) y `useEscuchaCancion` la suma a lo que descuenta. «Copiar el resultado» da un texto sin datos de la persona para comparar aparatos. Con la muestra de La 4 en el banco: se reconoce ~49 ms después de oírse.
