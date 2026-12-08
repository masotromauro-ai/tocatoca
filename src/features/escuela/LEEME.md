# features/escuela — 🎓 Mi clase: la clase va a la escuela de los chicos (8-dic-2026)

Mauro, 8-dic-2026: «un registro de la clase tomada, del tiempo de lo que trabajó, que se guarde como evolución dentro de la escuela para dejar registro sellado del proceso… que se suscriba a una propuesta de aprendizaje musical —experimentación libre, entrenamiento, etcétera— que vaya junto con una ficha para los padres».

| Archivo | Qué es |
|---|---|
| `EscuelaTab.jsx` | la pestaña: lo practicado en esta clase (minutos por herramienta, ejercicios, canciones), **qué fue** (Entrenamiento, Canción, Experimentación libre, Clase con el profe; la sugerida lleva ✦), **¿cómo te fue?** (😕 🙂 😄), un comentario y **«🎓 Terminé la clase»**. La primera vez pide entrar con la cuenta de la ESCUELA (en el aparato de los chicos, la de la casa); con esa sesión compartida, arriba está **¿Quién tomó la clase?** con los chicos. Recibe `previa` (Ver como: no guarda nada) |

Dónde está cada cosa:
- **La clase en curso** la junta `src/Puerta.jsx` con la misma medición de siempre (`window.__CLASE`: `leer`, `cancion`, `reiniciar`): empieza al abrir la app o al guardar la anterior. Las canciones entran con `anotarCancion` (Canciones y Acordeón).
- **La cuenta** es `src/shared/clase.js` (pura; banco `pruebas/clase.mjs`): `resumenClase` arma lo que se manda con la forma que pide la escuela (`docMusica` de su `educacion.js` y su regla v13).
- **La escuela se toca en UN lugar**: `public/cuenta/escuela.js` abre su contrato (`conector-1.js` de `maurogasta-crypto/roli`, lo de `OFRECE.musica`) con el SDK de BandoMaps, en una app de Firebase aparte (la sesión de la escuela no pisa la de BandoMaps). La pantalla no nombra el SDK ni el contrato.

Reglas:
- **Se habilita como cualquier herramienta** (`escuela` en `HABILITABLES`, `CATALOGO` y `hExtrasOk` de `firestore.rules` v14): ningún nombre de persona entra al código.
- **Una sola sesión para los dos** (escuela-2, 8-dic-2026, Mauro: «es una sola sesión y cada uno elige quién es»): con la cuenta de la **casa** de la escuela, `miChico()` del contrato (conector-1.9) da los chicos, viene elegido el que se llama como la cuenta de BandoMaps (`chicoPorNombre` de `shared/clase.js`) y `registrarClase` lleva su `kidId`. Con la cuenta de un chico (rol «nino») es sólo él. La clase queda como un `trabajo` de tipo `musica` (área «Música y arte»), ligado a la ficha de la propuesta —o a la de hoy, si hay una de música programada—. Allá se sella esa noche con las demás evidencias y los padres la ven en Revisión, el Registro y el Informe.
- **Nada de la escuela se guarda en el navegador** (sólo la sesión que guarda Firebase): el banco lo revisa.
- Si cambia la forma de la clase en la escuela (`docMusica`, `MUSICA.modalidades`, `OFRECE.musica`), cambia acá en la misma tanda: el banco las compara si `roli` está al lado.
