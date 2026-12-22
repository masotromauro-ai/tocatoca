# features/mensajes — el chat del alumno con su equipo (chat-1, 22-dic-2026)

**Qué es.** La pestaña «💬 Mensajes». El **alumno** tiene UNA conversación, con su profesor y los administradores (se abre desde «Mensajes» en su inicio, con un punto si le escribieron). El **profesor** ve las conversaciones de SUS alumnos y el **administrador** las de todos, con lo no leído marcado, y puede empezar una con «＋ Escribirle a un alumno». **Sólo texto** (hasta 1000 caracteres); imágenes y sonidos vienen en otra etapa, con sus propias reglas y su cuenta de cupo.

**Piezas.** `MensajesTab.jsx` (decide qué ve cada rol: el hilo del alumno, la lista del equipo), `Hilo.jsx` (una conversación y su caja de escribir), `useMensajes.js` (`useMsg`, `useHilo`, `useSinLeer`). Las cuentas puras —la forma de cada documento, no leídos, la hora— son `public/cuenta/mensajes.js` y el acceso a la base es `public/cuenta/mensajes-datos.js` (sin SDK: recibe `fb`); `Puerta.jsx` los carga aparte y deja `window.__MSG`. Bancos: `pruebas/mensajes.mjs` (lógica, base de mentira y las reglas), `pruebas/mensajes-pantalla.mjs` (con navegador) y los casos `v20` de `pruebas/reglas.mjs`.

**Reglas (v20, hay que publicar `firestore.rules`).** `chats/{uid del alumno}` (resumen: último mensaje, quién y cuándo, hasta cuándo leyó cada lado) y `chats/{uid}/mensajes/{id}` ({de, deNombre, texto, en}). Participan el alumno, SU profesor (`usuarios/{uid}.docente`) y los administradores. **El agente NO** (conversaciones privadas). Un mensaje no se edita; lo borra un administrador. El profesor lista con `where("docente","==",su uid)`: el campo `docente` del resumen tiene que ser el de la ficha del alumno.

**Intocable.** Que el alumno sepa quién lo ve (el aviso arriba del hilo); que «Ver como» no mande ni escuche nada (`previa`); que un hilo escuche sólo los últimos 50 (`MAX_MENSAJES`: es el cupo) y que mensaje y resumen viajen en UN lote.

**Cupo (Spark: 50.000 lecturas y 20.000 escrituras por día).** Un mensaje: 2 escrituras y ~3 lecturas de reglas; cada lado que mira, 1 lectura por mensaje nuevo; al abrir un hilo, hasta 50. Para 10 personas con 40 mensajes cada una por día: ~800 escrituras y ~3.000 lecturas.
