# BandoMaps 🎵

**Diccionario armónico · Improvisación contextual · Sistema de color tonal**

Aplicación web musical interactiva construida en React + Vite + Tailwind CSS.

## En castellano y en inglés

El idioma se elige en la cuenta (arriba a la derecha) o al entrar; también con `?lang=en` en la dirección. Cómo se traduce: `public/idioma/idioma.js`.

## Funcionalidades

- **Acorde** — Analiza cualquier acorde, muestra sus notas con color tonal, funciones armónicas y escala sugerida
- **Progresión** — Detecta la tonalidad probable de una progresión y asigna grados romanos
- **Quintas** — Círculo de quintas interactivo con todas las tonalidades
- **Colores** — Sistema cromático tonal: cada nota tiene un color único
- **Gestos** — Instrumento que se toca con las manos frente a la cámara.
  Página aparte: [`/gestos.html`](public/gestos.html) ·
  documentación en [`GESTOS.md`](GESTOS.md)
- **El Código** — El sistema de colores con la física revisada y todos los
  números calculados en pantalla. Desarrollo **paralelo**: no toca la app
  compilada. Página aparte: [`/codigo.html`](public/codigo.html) ·
  documentación en [`EL-CODIGO.md`](EL-CODIGO.md)
- **Bandoneón** — El teclado bisonoro (71 botones, abriendo y cerrando) con el
  sonido real del bandoneón del profesor: cada botón suena con su grabación
  (`public/muestras/`), continua mientras se sostiene y al mismo volumen que
  las demás. En el teléfono, el toque va al botón más cercano al dedo. El
  teclado ocupa todo el ancho y los paneles (armar acorde, escuchar, notas)
  van debajo, lado a lado en pantalla ancha. Para corregir o cargar una nota:
  [`MUESTRAS.md`](MUESTRAS.md)
- **Ejecución** — El bandoneón virtual en pantalla completa, para tocar (Mariano, desde el 22-nov-2026). Dos formas: «Piano»
  (teclados horizontales) y «Real» (verticales, uno a cada lado, con la posición MEDIDA de cada agujero del instrumento); una mano o
  ambas; «Tamaño real» (cada botón mide lo que en el instrumento, con la pantalla calibrada con regla); «Alinear» (acomoda el teclado
  dibujado debajo del teclado físico de silicona puesto sobre el vidrio) y la presión del fuelle. Detalle: [`src/features/bandoneon/LEEME.md`](src/features/bandoneon/LEEME.md)
- **Canciones** *(experimental, 3-dic-2026, pedido de Mauro)* — Una melodía **cae sobre el bandoneón como en las aplicaciones de piano**: cada nota es
  una barra del **color del botón** que hay que tocar; baja por la columna del botón y, cuando llega, el botón se ilumina (y se cierra un anillo en el
  último tramo): ahí se aprieta. Tres modos: **Ver** (la toca sola, para escucharla), **Espera** (se frena en cada nota hasta que la persona la toque) y
  **Ritmo** (sigue andando y cuenta *a tiempo / casi / perdida*; si salió bien, la próxima vuelta sube la velocidad). Hay cuenta previa de dos tiempos,
  velocidad de 25 a 125 % y **«Ajustar el retraso»**: se toca al compás de una luz y se descuenta lo que tarda la pantalla (el toque se juzga con la hora
  del dedo, no la del dibujo). El botón y el fuelle de cada nota los elige el programa (el camino que menos mueve la mano y menos cambia de fuelle); el
  profesor puede fijarlos nota por nota. Primera canción: **La Cumparsita, primera parte** (compases 1 a 15, Sol menor), **borrador leído a mano de la
  partitura de Tony Wilkinson (violín y piano, 2010, CC BY 3.0, IMSLP n.º 83914): el profesor tiene que escucharlo y corregirlo**. Detalle y límites:
  [`src/features/bandoneon/LEEME.md`](src/features/bandoneon/LEEME.md)
- **Práctica guiada** *(experimental, 3-dic-2026, pedido de Mauro para chicos)* — El bandoneón completo en pantalla, con los botones que hay que
  tocar **iluminados de a uno** (de a varios en un acorde): se espera a que la persona toque el pedido y recién ahí aparece el que sigue; un botón
  equivocado no avanza y se cuenta. Tiene **Empezar, Pausa/Seguir, Al principio, Anterior y Siguiente** (también espacio y flechas) y un resumen al
  terminar cada ejercicio. Pone en esta modalidad **todos los ejercicios del sitio**: escalas (mayores, menores naturales/armónicas/melódicas,
  cromática, de una y de dos octavas, subiendo, bajando o ida y vuelta, en las doce tonalidades que la mano alcanza), **grados** (seis patrones
  sobre cada escala: tónica y cada grado, terceras, cuartas, quintas, tríada, de a tres), arpegios, acordes con las dos manos, las líneas del teclado
  y las **tareas del profesor** (de la base, `clases/`, con su camino y sus dedos). Se puede ver **una sola mano a pantalla completa** (botón «Una mano») o las dos. Con «Sobre la silicona» usa el teclado tal como se alineó en Ejecución.
  Detalle: [`src/features/bandoneon/LEEME.md`](src/features/bandoneon/LEEME.md)
- **Práctica** — Los tres ejercicios del capítulo 0 del manual, más el nivel 2
  del capítulo 9: los doce colores hasta que salgan sin pensar, con sonido y
  con repetición de lo que cuesta. Página aparte:
  [`/practica.html`](public/practica.html)

## Sistema de colores tonales

Los doce semitonos, cada uno con su color. La fuente es la constante `NC` de
`src/App.jsx`; esta tabla es una copia y por lo tanto es la que puede mentir.
**Ante una diferencia, manda el archivo** — ya pasó: hasta el 15-sep-2026 acá
figuraban siete hexes que no eran los del código, ninguno de los siete.

| Nota | Color     | Hex     |     | Nota | Color        | Hex     |
|------|-----------|---------|-----|------|--------------|---------|
| C    | Azul      | #002e93 |     | F#   | Beige        | #ecd9a3 |
| C#   | Celeste   | #23879f |     | G    | Amarillo     | #f1b302 |
| D    | Verde     | #357a25 |     | G#   | Naranja      | #dc7212 |
| D#   | Oliva     | #91a51e |     | A    | Rojo         | #cd2821 |
| E    | Marrón    | #845523 |     | A#   | Rosa         | #da4571 |
| F    | Dorado    | #b8823c |     | B    | Violeta      | #672e87 |

## Instalación local

```bash
npm install
npm run dev
```

## Pruebas

Cada banco se corre con `node` a secas, sin dependencias (la lista completa, en `CLAUDE.md`). Los de esta parte:

| Banco | Qué cubre | Casos |
|---|---|---|
| `pruebas/gestos.mjs` | la teoría musical del instrumento de gestos | 8 |
| `pruebas/codigo.mjs` | el motor de color, la teoría y los ejercicios de «El Código», más los módulos que viven adentro de los `.html` | 60 |
| `pruebas/muestras.mjs` | las 142 fichas de las muestras del bandoneón: que cada botón tenga la suya y su grabación original, y que al sostener la nota no haya tic, corte ni cambio de color, y todas al mismo volumen | — |
| `pruebas/humo.mjs` | abre la app en un navegador, entra a las 14 pestañas y compara con su foto | 14 |
| `pruebas/cancion.mjs` | Canciones sin pantalla: la partitura es válida y los compases suman, cada nota cae en un botón que suena su altura, pocos cambios de fuelle, la ortografía (Mib, Sib, Fa#, Do#), Espera, las ventanas de Ritmo (a tiempo 150 ms, casi 300 ms), la velocidad que sube y la calibración | 15 |
| `pruebas/guiada.mjs` | la Práctica guiada sin pantalla: que cada ejercicio de cada serie sea tocable, que un botón equivocado no avance, los acordes en cualquier orden, la escala de ida y vuelta, los grados y las tareas del profesor | 19 |
| `pruebas/arquitectura.mjs` | las seis reglas de la casa (400 líneas, carpetas que no se cruzan, lógica pura, claves en `shared/claves.js`, `LEEME.md`, nombre de cada pestaña) y que `src/` las cumpla hoy | 11 |

El de «El Código» compara contra **valores publicados** —los cents de la serie de
armónicos, la curva de sRGB, el rango del espectro visible— y no contra lo que
devuelve el propio código: lo que ahí se explica es teoría musical para alguien
que no la sabe, y un número mal puesto enseña algo falso sin que se note.

## Deploy en Vercel

Este proyecto está configurado para deploy automático desde GitHub en Vercel.
**Qué cuenta de Vercel lo publica, cómo averiguarlo y cómo dejarlo anotado
está en [`DESPLIEGUE.md`](DESPLIEGUE.md)** — el repositorio no lo dice, y no
puede decirlo: Vercel no escribe nada acá.

El despliegue tiene dos partes:

| Qué | Dónde | Cómo llega al aire |
|---|---|---|
| La aplicación de armonía | `src/` | compilada por Vite |
| El instrumento de gestos | `public/gestos.html`, `public/gestos/` | copiado tal cual, sin compilar |
| El Código | `public/codigo.html`, `public/codigo/` | copiado tal cual, sin compilar |
| La práctica | `public/practica.html` | copiado tal cual, sin compilar |

**No hay variables de entorno que cargar.** Las hubo, para el puente a Tuya
que el instrumento tenía hasta el 2026-09-09; se retiraron con él, junto con
`api/tuya.js` y el `.env.example`. Hoy no hay función de servidor que las lea,
así que no hay nada que cargar en la consola de Vercel ni nada que redesplegar
por ese motivo.


# Laboratorio de armonía funcional

Aplicación educativa avanzada de armonía, piano y bandoneón desarrollada con React/Vite.

## Objetivo

Crear un laboratorio armónico interactivo capaz de enseñar:

- armonía funcional
- relaciones acorde/escala
- tensiones
- modos
- conducción de voces
- voicings
- color modal
- improvisación
- análisis funcional

La app está orientada especialmente a:
- tango
- jazz
- música moderna
- piano
- bandoneón

---

# Filosofía del Proyecto

Este proyecto NO funciona como un simple diccionario de acordes.

La prioridad es:
- comprensión musical real
- lógica tonal
- voice leading
- resolución de tensiones
- pensamiento armónico funcional

Toda estructura musical debe derivarse desde:
- intervalos
- grados
- contexto tonal
- función armónica

---

# Características Principales

## Armonía
- análisis funcional
- modos griegos
- tensiones disponibles
- avoid notes
- dominantes secundarios
- intercambio modal
- sustituciones

## Escalas
- mayor
- menor natural
- menor armónica
- menor melódica
- modos
- alteradas
- disminuidas

## Instrumentos
- piano interactivo
- sistema visual de bandoneón
- digitaciones
- visualización armónica

## Audio
- muestras reales del bandoneón, cosidas para sostenerse sin cortes y niveladas al mismo volumen percibido ([`MUESTRAS.md`](MUESTRAS.md))
- síntesis estilo bandoneón (donde no hay muestra)
- microdesafinación
- chorus leve
- audio interactivo

---

# Roadmap

## Próximas funciones

- voicings automáticos
- conducción de voces inteligente
- rootless voicings
- drop 2
- voicings tango
- voicings jazz
- digitación automática
- reconocimiento por micrófono
- MIDI
- exportación MusicXML
- generación de progresiones
- análisis armónico avanzado

---

# Arquitectura

src/
components/
theory/
audio/
data/
hooks/
utils/

Separación estricta entre:
- UI
- teoría musical
- parser armónico
- audio
- lógica funcional

---

# Reglas Armónicas

## Nomenclatura
- C = triada mayor
- Cmaj7 o C△7 = séptima mayor

NO usar:
C△

para triadas mayores simples.

## Jónico
Tensiones:
9, 13

Avoid:
11

La #11 pertenece al Lidio.

---

# Objetivo a Largo Plazo

Construir una plataforma profesional de exploración armónica para:
- estudiantes
- arregladores
- improvisadores
- compositores
- pianistas
- bandoneonistas

Combinando:
- teoría
- visualización
- audio
- interacción
- análisis funcional

*Versión MVP · Mayo 2026*

## Derechos

© 2026 Mauro y Mariano. **Todos los derechos reservados.** Que el código se pueda leer no autoriza a copiarlo ni a reutilizarlo. Detalle y material de terceros: [LICENSE](LICENSE).
