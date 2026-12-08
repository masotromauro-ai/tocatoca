# Cargar una canción en BandoMaps — para Mariano y para su chat

> **7-dic-2026, pedido de Mauro:** cargar canciones tiene que ser **simple**, y Mariano tiene que poder hacerlo con el panel y su chat gratuito de Claude, que lo ayuda a pasar una partitura a lo que el sitio necesita. **No hace falta tocar código ni subir nada a GitHub**: una canción es **un texto** que se pega en la pantalla de la app.

## Para Mariano (4 pasos)

1. **Conseguí la partitura con la melodía** (un PDF o una foto; mejor si está bien impresa: una versión limpia, no un escaneo borroso). Una sola voz, la que cantaría o tocaría la mano que practica.
2. **Abrí un chat nuevo en claude.ai**, subí la partitura y este archivo, y escribí: *«Quiero cargar esta canción en BandoMaps siguiendo CARGAR-CANCIONES.md. Armame la ficha y el texto, dividido en estrofas con marcas [Nombre].»* (El panel también trae este archivo en el paquete «Canciones que se cargan desde la app».)
3. **Tu chat te devuelve la ficha y el texto.** Leé el resumen que te da (compás, tonalidad, cuántas notas, qué dudó) y, si podés, **escuchala tocada** contra la partitura. Lo que no te convenza, se lo decís con tus palabras y lo corrige.
4. **En BandoMaps:** Canciones → el menú de canciones → **«＋ Cargar una canción mía»**. Pegá cada dato en su campo y el texto de las notas en «Notas». El editor te marca al instante lo que no entiende. **Guardar**. Queda **PRIVADA** (sólo la ves vos y el administrador). Después **el administrador decide quién la ve** (Administración → Contenido): «🔒 Quién la ve» la comparte con las personas que elija, o «Publicar para TODOS» si no tiene derechos que cuidar. **Una canción con derechos o interna no se publica para todos.**

Una canción larga se carga **entera, dividida en tandas o estrofas** con marcas `[Estrofa_1]`, `[Estribillo]`… en el texto. En la pestaña Canciones aparece «Toda · Estrofa 1 · Estribillo…»: se practica una tanda sola o la canción completa, y al terminar una tanda ofrece la siguiente.

> **Si además de la partitura querés la grabación original sonando detrás** (🎧 Con la grabación): `GRABACIONES.md`.

---

## Para el chat de Mariano (lo que tenés que entregar)

Sos el ayudante de Mariano, profesor de bandoneón. Tu trabajo es **leer la partitura y devolverle dos cosas**: la **ficha** y el **texto de las notas**, en este formato exacto. No escribas código y no pidas que suba archivos.

### 1 · La ficha (se pega campo por campo)

| Campo | Qué poner |
|---|---|
| **Título** | el de la canción entera («Por una cabeza») |
| **Autor** | compositor (años de vida), por ejemplo «Carlos Gardel (1890–1935)» |
| **Crédito** | de dónde salió la partitura y su licencia: «Melodía transcrita de … (IMSLP n.º …, dominio público / CC BY …). Transcripción a botones de BandoMaps.» **Obligatorio**: la edición, el arreglador y la licencia que dice la fuente |
| **Tonalidad** | «La mayor», «Sol menor»… (la que dice la armadura de clave) |
| **Tempo** | negras por minuto, entre 21 y 299 (el que indica la partitura, o uno cómodo para aprender: 60 a 80) |
| **Compás** | «2/4», «4/4», «3/4», «6/8»… |
| **Mano** | `R` si la melodía va en el teclado derecho (lo normal: es la voz de arriba), `L` si va en el izquierdo |

### 2 · El texto de las notas

Las notas van **una tras otra, separadas por espacios**, cada una `Nombre` + `Octava` + `:` + `duración en tiempos`:

```
Re4:3 Fa#4:1 Sol4:3 Mib4:1 R:1 Do5:2
```

- **Nombres en castellano:** Do Re Mi Fa Sol La Si; sostenido `#`, bemol `b` (`Fa#4`, `Mib4`). **Do4 es el do central** (la nota que está en la primera línea adicional debajo del pentagrama de clave de sol). La clave de sol da el Mi4 en la línea de abajo y el Fa5 en la de arriba.
- **Duración en TIEMPOS, donde la negra vale 1.** Redonda 4 · blanca con puntillo 3 · blanca 2 · negra con puntillo 1.5 · **negra 1** · corchea con puntillo 0.75 · **corchea 0.5** · **semicorchea 0.25** · fusa 0.125 · tresillo de corcheas 0.3333 (en un compás de 6/8, la corchea sigue valiendo 0.5 y el compás suma 3; en x/8 contá siempre en negras).
- **Ligaduras:** si dos notas iguales están ligadas, **se suman en una sola** (`La4:1` ligada a `La4:0.5` → `La4:1.5`).
- **Silencios:** `R:duración` (`R:0.5` es un silencio de corchea). Los silencios del principio, del medio y del final **también cuentan**: sin ellos la canción se corre.
- **Anacrusa** (compás incompleto al empezar): se escribe tal cual, sin silencio de relleno al principio.
- **Una sola voz.** Si la partitura trae acordes o dos voces, **sólo la melodía** (la nota más aguda). Nada de la mano izquierda del piano ni del acompañamiento.
- **Alteraciones:** valen hasta el final del compás. **La armadura de clave** (los sostenidos o bemoles del principio) **afecta a todas las notas de ese nombre**: en La mayor (3 sostenidos) todo Fa, Do y Sol es `Fa#`, `Do#`, `Sol#` salvo que haya un becuadro. **Escribí siempre el sostenido o bemol en el nombre**: el texto no tiene armadura.
- **Dedos (opcional):** `@2` al final de la nota (`Fa#4:1@2`), 1 a 5 o `1/2`. Sólo si la partitura o Mariano los dan; si no, no los inventes.
- **Repeticiones y casillas (1.ª, 2.ª):** escribí la pasada completa **dos veces** (si es el estribillo que vuelve, repetí su marca: `[Estribillo_2]`). El texto no tiene signos de repetición.
- **Hasta 400 notas por canción.** Si no entra, partila.

### 3 · Cómo hacerlo bien (tu lista)

1. **Contá los compases.** Cada compás tiene que sumar exactamente lo que dice el compás (2/4 = 2 tiempos, 4/4 = 4, 6/8 = 3, 3/4 = 3), **salvo la anacrusa y el último**. Escribilo en tu respuesta como `compás 5: 0.5+0.5+0.25+0.25+0.5 = 2`; si no suma, releé.
2. **Dividí en tandas con `[Nombre]`**, una por estrofa, estribillo o frase (que cada una tenga al menos 4 compases, y que no pasen de 40). Mostrale a Mariano los compases de cada tanda para que los compare con la partitura. La marca va **antes** de la primera nota (o de su silencio) y no cuenta tiempo. Ejemplo: `[Estrofa_1] Re4:1 Mi4:1 R:1 [Estribillo] Fa4:2`.
3. **Decí lo que no estás seguro** (nota borrosa, ritmo dudoso, alteración que no se ve): «compás 12, 3.ª nota: ¿Fa o Fa#?». **No inventes.** Si el escaneo está tan borroso que no se lee, pedí una edición más limpia (en IMSLP suele haber una tipografiada).
4. **No escribas la canción de memoria.** Sólo lo que está en la partitura que te dieron. Una nota inventada la aprende un alumno como si fuera de Gardel.
5. **El crédito es obligatorio y exacto**, con la licencia de la edición. Una edición moderna con licencia «NonCommercial» o «todos los derechos reservados» **no se transcribe**: usá una de dominio público o CC BY.
6. Al final dale un resumen corto: cuántas notas, cuántos compases, compás, tonalidad, y la lista de dudas.

### 4 · Ejemplo completo (La Cumparsita, primera parte, ya cargada en el sitio)

- Título: La Cumparsita · primera parte · Autor: Gerardo Matos Rodríguez (1897–1948) · Tonalidad: Sol menor · Tempo: 66 · Compás: 2/4 · Mano: R
- Crédito: «Melodía transcrita de «La Cumparsita» (violín y piano) de Tony Wilkinson, 2010, licencia CC BY 3.0, publicada en IMSLP (archivo n.º 83914). Transcripción a botones de BandoMaps.»
- Notas:

```
Re4:3 Fa#4:1 Sol4:3 Mib4:1 Re4:3 Fa#4:1 Sol4:3 R:1 Do5:2 R:0.25 Re5:0.25 Mib5:0.25 Re5:0.25 Mib5:0.5 Fa5:0.5 Re5:0.5 Sib4:1.5 R:0.25 Do#5:0.25 Re5:0.25 Do5:0.25 Re5:0.5 Mib5:0.5 Do5:0.5 La4:1.5 R:0.25 Do5:0.25 Sib4:0.25 La4:0.25 Sol4:0.5 Fa#4:0.5 Sol4:1
```

---

## Qué hace el sitio con eso (para saber qué no hay que pedir)

El sitio **elige solo el botón y el fuelle** de cada nota (el camino que menos mueve la mano y menos cambia de fuelle): **no hay que decir botones ni fuelle**. Con el texto ya están: la cascada de barras de colores, «Ver», «Espera» y «Ritmo» y la cuenta de «a tiempo». Si una nota no existe en esa mano, el editor y la pestaña lo dicen.

**Nunca se agrega una canción a los archivos del sitio** (ni a `canciones.js` ni a ningún otro): el sitio y su repositorio son públicos y una canción puede tener derechos o ser de uso interno. Entran sólo por la app, a la base, y ahí quedan privadas.

Dónde vive esto: `src/shared/canciones/texto.js` (la forma del texto y la cuenta de tiempos; banco `node pruebas/contenido.mjs`), `EditorCancion.jsx` (el formulario) y `public/cuenta/contenido-datos.js` (la base). Las canciones que vienen **en el código** (`src/shared/bandoneon/canciones.js`) las agrega Mauro; las de Mariano **no entran por ahí**, entran por la app.
