# Una canción con su pista original — el procedimiento completo

> **8-dic-2026, pedido de Mauro:** elegir canciones con los chicos y que queden en BandoMaps para aprenderlas **con la grabación original sonando detrás** (🎧 Con la grabación), las barras corriendo al ritmo del audio. La primera fue *Jesus Doesn't Want Me for a Sunbeam* (Nirvana, MTV Unplugged 1993). Este archivo es lo que se hizo, en orden, para repetirlo con otra.
> Para cargar SÓLO la partitura (sin grabación), alcanza con `CARGAR-CANCIONES.md`.

**Qué hace falta, resumido:** (1) la **partitura de la melodía** como canción en la base, (2) la **grabación** recortada para que cada compás de la grabación caiga donde cae en la partitura, y (3) las **marcas** (en qué segundo del audio cae cada tiempo). Con eso la app corre las barras con el audio.

## Lo que NUNCA va a un repositorio

La grabación y la partitura de una canción con derechos **viven sólo en la base** (`canciones/{id}` y `canciones/{id}/acompanamiento`), privadas y compartidas con las personas puntuales (los chicos). El repositorio de BandoMaps y su bundle son públicos; la bodega es git y no olvida. **Ni el audio ni la partitura entran a ningún repo.** En la bodega (`bandomaps/grabaciones/<id>/`) queda sólo *cómo se hizo* (las marcas, el plan, el LEEME), sin audio. Las carpetas de trabajo van a una carpeta temporal y se borran.

## Paso 0 — Elegir la canción y conseguir las dos cosas

- **La grabación**: el archivo de audio (cualquier formato que lea `ffmpeg`). Mejor una versión limpia, sin cortes de video.
- **La partitura de la melodía**: un PDF o foto con la voz principal (para el acordeón y el bandoneón se toca la melodía). Si no la hay, mirá el apartado «¿Y si no hay partitura?» más abajo.
- **El tono**: el tono de la grabación y el de la partitura casi nunca coinciden (en Sunbeam el disco está en Mi♭ y la partitura en Sol). Eso se resuelve en el paso 5.

## Paso 1 — La partitura como canción en la base

Se hace como dice `CARGAR-CANCIONES.md` (texto `Re4:1 Fa#4:0.5 R:1…`, ficha, crédito exacto, marcas `[Estrofa_1]` `[Estribillo]` para las tandas). Con el agente: se arma un `cancion.json` (`titulo, autor, credito, tonalidad, tempo, compas, mano, notas [{midi, t, d, dedo?}], partes [{nombre, t}], para, publicada:false, dueno, creada, editada`) y se escribe con `node herramientas/firestore.mjs harmonia escribir canciones <id> <archivo.json>` (desde `datos`; queda copia en `_historial`). Dueño = el agente, `publicada:false`, `para` = los uid de los chicos (los pone la persona que habilita, o el agente a pedido).

Cuidados que costaron un error: **la partitura puede estar escrita dos octavas arriba del canto** (el acordeón la corre solo a lo que le entra); anotá el **tempo de la partitura** y el **compás**; las notas van en **tiempos de negra** (`t`, `d`).

## Paso 2 — Preparar el audio (todo en la computadora, fuera del repo)

Una carpeta temporal, por ejemplo `/tmp/sunbeam/`. Necesitás `ffmpeg` y Python con `librosa`, `soundfile`, `numpy`, `scipy`, `torch` + `demucs` (`pip install demucs`; el modelo `htdemucs` se baja solo; hay que usar el torch de CPU).

```bash
ffmpeg -i original.opus -ac 2 -ar 44100 st.wav                       # la mezcla, estéreo (de acá sale el audio final)
python3 -m demucs --two-stems=vocals -n htdemucs st.wav -o sep        # sep/htdemucs/st/vocals.wav y no_vocals.wav
```

**Por qué separar la voz:** alinear contra la mezcla entera engancha el bajo y la guitarra, no la melodía (se probó: no discrimina). Con la voz sola, sí.

## Paso 3 — La rejilla de medios tiempos de la grabación

```bash
python3 herramientas/grabacion/rejilla.py sep/htdemucs/st/no_vocals.wav 115 rejilla.npy
```
Se usa la pista **sin voz** (el pulso de la banda es claro) y el **tempo aproximado** de la canción (el de la partitura va bien). Sin esa pista de tempo el seguidor suele quedarse en 2/3 o el doble: en Sunbeam daba 76 en vez de 115, por eso el script lleva un «prior». **Mirá el tempo que imprime**: tiene que quedar cerca de lo que le dijiste.

## Paso 4 — Encontrar dónde cae cada parte de la partitura en la grabación

La grabación casi nunca sigue la partitura de punta a punta: tiene solos, estrofas de más, repeticiones distintas. Hay que decidir, tramo por tramo, **qué parte de la grabación es cada parte de la partitura**.

1. **Escuchá y marcá a mano** las secciones de la grabación (con la forma del tema: intro, estrofa, estribillo, solo…) y anotá en qué medio tiempo de la rejilla empieza cada una (`segundo del audio ↔ índice de la rejilla`: `python3 -c "import numpy as np;print(np.searchsorted(np.load('rejilla.npy'), 67.4))"`).
2. **Verificá con el puntaje**, que compara las notas de la partitura con las que canta la voz (ignorando la octava):
```bash
python3 herramientas/grabacion/puntuar.py cancion.json sep/htdemucs/st/vocals.wav rejilla.npy 4 \
    0:64:122  64:96:250  192:224:762  192:224:634
#   b0:b1:h0 = los tiempos b0 a b1 de la partitura caen desde el medio tiempo h0 de la rejilla.
#   El 4 es cuántos semitonos más abajo está la voz de la grabación respecto de la partitura.
```
Es **comparativo**: el tramo bueno saca bastante más que uno equivocado (en Sunbeam 0.4 a 0.9 el bueno, menos de 0.2 el malo). Probá el candidato y los vecinos; si dudás entre dos arranques, el que más puntúa.
3. **El corrimiento de tono** se busca igual: probá `0…11` semitonos hasta que el puntaje suba (con el signo correcto, la grabación suele estar un semitono, una tercera o una cuarta debajo si la banda afinó medio tono abajo o cambió de tono). Una prueba más a mano: en un tramo corto, cuál tonalidad da la cantante.
4. Los tramos que la partitura tiene **y la grabación no** (o al revés) se resuelven **reusando un tramo parecido de la grabación** (en Sunbeam, el estribillo 3 y el final salen del estribillo final del disco, porque la partitura los repite más veces) o **salteando** lo que sólo está en la grabación (el solo, la tercera estrofa). Mejor **un par de repeticiones de más** que un corte feo: la práctica es de la melodía, no del disco.

## Paso 5 — Cortar, armar las marcas, subir de tono, codificar

El plan es un `plan.json` con los segmentos `[b0, b1, h0]` (los tiempos de la partitura de `b0` a `b1`, desde el medio tiempo `h0`; `b0` puede ser negativo: la **cuenta de entrada**, la app antepone 2 tiempos), y una `cola` en segundos:

```json
{ "segmentos": [[-8, 192, 106], [192, 224, 762], [224, 263, 794]], "cola": 2.5 }
```
```bash
python3 herramientas/grabacion/cortar.py st.wav rejilla.npy plan.json .      # corte.wav + marcas.json
# subir al tono de la partitura (aquí +4 semitonos = ×1.259921), conservando la voz:
ffmpeg -y -i corte.wav -af "rubberband=pitch=1.259921:formant=preserved,aresample=44100" -ac 1 -c:a aac -b:a 48k -movflags +faststart acomp.m4a
```
- **Cortá siempre en el inicio de una frase** (el 1 de un compás): `cortar.py` ya hace un fundido de 30 ms en cada unión.
- **Cuánto pesa:** una canción de 2:30 a 48 kb/s mono son ~0,9 MB. La base tiene tope de 1 MiB por documento, así que el audio se parte en trozos de ≤ 650.000 caracteres (base64) — `subir.mjs` lo hace solo. **Sin Cloud Storage** (pide facturación). Si pasa de ~4 minutos, bajá a 32 kb/s o recortá más.
- **¿Subir el tono?** Sí, aunque la voz suene más aguda: lo que se toca (la partitura, los bajos del acordeón) está en el tono de la partitura, y si no coincide el que aprende toca «mal» frente al audio. **Decírselo a los chicos**: no es el disco, es el disco subido de tono. Con +4 y `formant=preserved` suena natural; más de ±5 empieza a sonar a otra persona.
- **Comprobá el tono resultante** (chroma medio sobre `acomp.m4a`: tiene que dar la tonalidad de la partitura) y **escuchá** los empalmes.

## Paso 6 — Subir a la base

Antes: **reglas v15 (o posteriores) publicadas** en `tocatoca-621a5` (`canciones/{id}/acompanamiento`); si no, la base rechaza. Después, desde `datos` (con el repo `datos` al lado, o `DATOS=/ruta`):

```bash
node herramientas/grabacion/subir.mjs <carpeta con acomp.m4a y marcas.json> <id-de-la-cancion> 4 "MTV Unplugged (1993), recortada … y subida 4 semitonos." 
node herramientas/grabacion/subir.mjs … --aplicar          # la primera vez sin --aplicar sólo comprueba
```
Quién puede: el agente, el administrador o el dueño de la canción. En la app, apenas se abre esa canción aparece **«🎧 Con la grabación»** (Canciones del bandoneón y cascada del Acordeón; la lectura del audio son 2–3 documentos y sólo cuando se toca el botón).

## Paso 7 — Dejar la constancia (sin el audio)

A la bodega: `bandomaps/grabaciones/<id>/` con `LEEME.md` (qué grabación, qué tramos, qué tono, qué se salteó, las decisiones), `marcas.json` y `plan.json`. Nunca el audio ni la partitura. Después se borra la carpeta temporal.

---

## ¿Hay algo gratuito para sacar la notación de una canción?

**Sí, pero con límites que conviene saber.** Lo que la app necesita es la **melodía de una sola voz** (nota, duración, silencios). Lo gratuito que existe y qué tan lejos llega:

| Opción | Qué da | Gratis | Qué hay que hacer a mano |
|---|---|---|---|
| **Una partitura ya hecha** (IMSLP, o la de la propia banda si está autorizada) | La notación correcta | Sí (dominio público / CC BY); las ediciones modernas suelen ser de pago | Pasarla al texto de la app (paso 1; el chat de Claude lo hace leyendo el PDF) |
| **Demucs** (separar la voz) | La voz sola, sin la banda | Sí, código abierto — **probado acá** | Es el primer paso de cualquier transcripción de una canción con banda |
| **pyin** (en `librosa`) sobre la voz separada | La altura de la voz a lo largo del tiempo (una sola voz) | Sí — **probado acá**: es lo que se usó para alinear | De la curva de alturas a notas con duración hay que **segmentar y limpiar** (vibrato, glissandos, notas conversadas) |
| **Basic Pitch** (Spotify) | **Archivo MIDI** (notas con inicio y duración) desde un audio, también varias voces a la vez | Sí, código abierto; hay una [demo en el navegador](https://basicpitch.spotify.com/) que no sube el audio — **no probado acá** (no se instaló en esta máquina) | Es MIDI, no partitura: abrirlo en un editor, **dejar sólo la voz principal**, corregir el ritmo (cuantizar) y pasarlo a texto |
| **MuseScore Studio** (gratis) | Abrir el MIDI, limpiarlo, ver la partitura, exportar MusicXML | Sí | Es el lugar para **corregir a oído** lo que sacó la máquina |
| **Klangio, Songscription** | Audio → partitura en el navegador | Free tier muy limitado (las fuentes que encontré no coinciden en qué da: previsualizaciones de ~20–30 s o sin descarga) y las notas de comparación vienen de las propias empresas | Comprobar el free tier actual en su sitio antes de contar con eso |

**Lo honesto:** ninguna herramienta gratuita da una partitura **lista** a partir de una grabación con banda. El camino que hoy funciona es: **separar la voz (Demucs) → sacar las notas (Basic Pitch o pyin) → limpiar a oído (MuseScore) → pasar al texto de la app → que el profesor o Mauro la escuche contra la grabación** (la propia app sirve: con 🎧 Con la grabación se oye enseguida si la melodía cae donde tiene que caer). Para una canción que ya tiene partitura publicada, es más rápido y más fiable usar **esa partitura**. Y recordá el criterio de `CARGAR-CANCIONES.md`: una nota inventada la aprende un chico como si fuera del autor — por eso la transcripción automática **se revisa siempre**.

Fuentes consultadas (todas son blogs o notas de las propias empresas, salvo indicación): [comparativa de software gratuito 2026](https://www.songscription.ai/blog/best-free-music-transcription-software-2026), [Songscription vs Basic Pitch](https://www.songscription.ai/blog/songscription-vs-basic-pitch), [audio a MIDI](https://futureproofmusicschool.com/blog/best-audio-to-midi-converters), [Klangio](https://dataconomy.com/tools/klangio/). Los precios y límites cambian: mirar el sitio de cada herramienta.

## ¿Y si no hay partitura?

Mismo camino que arriba hasta tener un MIDI de la voz principal; después se arma el texto de las notas desde ahí (`Do4:1 …`) — **un MIDI se convierte casi directo** (cada nota: nombre + octava + duración en negras) — y se corrige escuchando. Para una canción larga conviene **dividirla en tandas** `[Estrofa_1]`. Cuántas notas entran: 400 por canción.

## Lista corta para la próxima

1. Partitura (o MIDI revisado) → canción en la base, privada, con `para` = los chicos (paso 1).
2. Audio → `st.wav` → Demucs (paso 2).
3. `rejilla.py` → mirar que el tempo sea el esperado (paso 3).
4. Mapear tramos con `puntuar.py` + escuchar; decidir qué se reusa y qué se saltea (paso 4).
5. `plan.json` → `cortar.py` → `ffmpeg rubberband` (tono) → `acomp.m4a` (paso 5).
6. **Reglas v15 publicadas** → `subir.mjs … --aplicar` (paso 6).
7. Constancia a la bodega **sin audio**; borrar lo temporal (paso 7).
8. Probar en el aparato de los chicos: botón 🎧, Escuchar, Ritmo y Espera; decirles que el audio está subido de tono.
