# entrada — quien todavía no es alumno

**Qué es.** Lo que ve quien llega por un link (26-dic-2026, Mauro). `Presentacion.jsx`: la portada, con «Probar ahora» y «Entrar». `Visita.jsx`: la tarjeta del inicio («Pedir ser alumno», o «Recibimos tu pedido» y la charla) y el botón redondo de la cuenta mientras se prueba.

**Reglas.** En qué paso está cada persona lo decide `public/cuenta/puerta.js` (`fase`, `recorre`; banco `pruebas/puerta.mjs`) y lo cablea `src/Puerta.jsx`, que deja `window.__VISITA`. **Probar no usa la base**: la cuenta provisoria es `CLAVES.visita` ({nivel}), en el aparato. Quien pidió ser alumno y espera sigue probando y conversa sólo por texto con los administradores (reglas v23). Nada de lo de una cuenta (tareas, mensajes) se le ofrece a quien no la tiene (`accesosDe` de `shared/roles.js`).

**La foto de la portada** (`public/entrada/practica.jpg`) es una captura de la app: si la Práctica guiada cambia de aspecto, se rehace con `node pruebas/visita.mjs --portada`.
