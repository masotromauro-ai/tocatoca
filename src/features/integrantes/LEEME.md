# La cuenta y sus integrantes

Una **cuenta** es un mail y una contraseña. Un **integrante** es quien toca: un alumno completo, con su profesor (o ninguno), su nivel, sus clases y tareas, sus herramientas, su avance y su conversación. Hasta cinco por cuenta (28-dic-2026, Mauro). En una cuenta de una sola persona, el integrante es la cuenta y nada cambia.

| Qué | Dónde |
|---|---|
| El modelo, la lógica y la base | `public/cuenta/integrantes.js` (banco `pruebas/integrantes.mjs`) |
| Quién puede leer y escribir qué | `firestore.rules` v26: `esMio`, `algunoMio` |
| Qué integrante está usando la app | `src/Puerta.jsx`: `iid` (el id de alumno; todo lo que se guarda va con él) y `window.__INTEGRANTE` |
| Sumar, renombrar, sacar y elegir nivel | `Integrantes.jsx` (botón redondo de la cuenta) |
| ¿Quién toca? y ¿qué instrumento? | `QuienToca.jsx` |
| Lo que queda en el teléfono, separado por persona | `src/shared/integrante.js`: `sufijo()` |

**La regla para no mezclar:** todo lo que es de quien aprende va con el id del integrante; sólo entrar, el mail y las canciones que se cargan son de la cuenta (`uid`). Quien no tiene profesor elige su nivel; con profesor, lo decide él. Qué trae cada nivel lo arma el administrador en Niveles, para todos.
