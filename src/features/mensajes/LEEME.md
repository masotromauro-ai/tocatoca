# features/mensajes — el chat del alumno con su equipo (chat-1, 22-dic-2026)

**Qué es.** La pestaña «💬 Mensajes». El **alumno** tiene UNA conversación, con su profesor y los administradores (se abre desde «Mensajes» en su inicio, con un punto si le escribieron). El **profesor** ve las conversaciones de SUS alumnos y el **administrador** las de todos, con lo no leído marcado, y puede empezar una con «＋ Escribirle a un alumno». Texto (hasta 1000 caracteres), **fotos** (📷, achicadas en el aparato) y **notas de voz** (🎤, hasta 45 s): `adjuntos.js` las prepara, `Adjunto.jsx` las muestra (se bajan al tocarlas). Reglas v21: `chats/{alumno}/adjuntos/{id}`, hasta 300.000 caracteres, creado en el mismo lote que el mensaje.

**Interfaz-1 (22-dic-2026).** La lista del equipo separa Alumnos y Profesores. Un profesor también conversa con la administración: es `chats/{uid del profesor}` con `docente: ""` (las reglas v20 ya lo permitían). El mismo `Hilo.jsx` se ve dentro de la página de cada alumno y de cada profesor. La lista se escucha UNA vez (`useChats` en `App.jsx`).

**Piezas.** `MensajesTab.jsx` (decide qué ve cada rol: el hilo del alumno, la lista del equipo), `Hilo.jsx` (una conversación y su caja de escribir), `useMensajes.js` (`useMsg`, `useHilo`, `useSinLeer`). Las cuentas puras —la forma de cada documento, no leídos, la hora— son `public/cuenta/mensajes.js` y el acceso a la base es `public/cuenta/mensajes-datos.js` (sin SDK: recibe `fb`); `Puerta.jsx` los carga aparte y deja `window.__MSG`. Bancos: `pruebas/mensajes.mjs` (lógica, base de mentira y las reglas), `pruebas/mensajes-pantalla.mjs` (con navegador) y los casos `v20` de `pruebas/reglas.mjs`.

**Reglas (v20, hay que publicar `firestore.rules`).** `chats/{uid del alumno}` (resumen: último mensaje, quién y cuándo, hasta cuándo leyó cada lado) y `chats/{uid}/mensajes/{id}` ({de, deNombre, texto, en}). Participan el alumno, SU profesor (`usuarios/{uid}.docente`) y los administradores. **El agente NO** (conversaciones privadas). Un mensaje no se edita; lo borra un administrador. El profesor lista con `where("docente","==",su uid)`: el campo `docente` del resumen tiene que ser el de la ficha del alumno.

**Intocable.** Que el alumno sepa quién lo ve (el aviso arriba del hilo); que «Ver como» no mande ni escuche nada (`previa`); que un hilo escuche sólo los últimos 50 (`MAX_MENSAJES`: es el cupo) y que mensaje y resumen viajen en UN lote.

**Cupo de adjuntos:** 3 escrituras por mensaje con adjunto y 1 lectura al tocarlo; ~8 MB diarios con 10 personas y ~10 adjuntos por día (el gigabyte gratuito alcanza unos 4 meses; el administrador puede borrar).

**Cupo (Spark: 50.000 lecturas y 20.000 escrituras por día).** Un mensaje: 2 escrituras y ~3 lecturas de reglas; cada lado que mira, 1 lectura por mensaje nuevo; al abrir un hilo, hasta 50. Para 10 personas con 40 mensajes cada una por día: ~800 escrituras y ~3.000 lecturas.

**Programación (soporte-2, reglas v22).** Para el administrador y los profesores, «🛠 Programación» (`Soporte.jsx`): consulta, pedido o «no funciona», con foto opcional. **Solo de ida**: queda «Enviado ✓»; el seguimiento y las respuestas corren en el panel (la ronda lo lista: trabajo `125-bandomaps-soporte`). Cuenta en `public/cuenta/soporte.js`; banco `pruebas/mensajes.mjs`. El alumno no la ve. Protocolo común: `PROTOCOLO-DESARROLLO` § 14 (datos-taller).
