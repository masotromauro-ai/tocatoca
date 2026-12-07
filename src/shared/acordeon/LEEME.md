# shared/acordeon — la cuenta del acordeón a piano (experimental, 7-dic-2026)

| Archivo | Qué es |
|---|---|
| `acordeon.js` | **lógica pura** (sin React ni DOM; banco `pruebas/acordeon.mjs`): los modelos (`MODELOS`: teclas desde qué nota y cuántos bajos), el teclado (`teclado`), la grilla de bajos Stradella (`bajos`: columnas por quintas con Do en el medio; filas bajo, mayor, menor, séptima, disminuido según el modelo), los ejercicios por niveles (`catalogo`, `ejerciciosPara`), cómo se juzga un toque (`juzgar`), el avance (`anotarVuelta`, `nivelAbierto`, `siguiente`) y cómo entra una canción en el teclado (`cancionEnAcordeon`) |

Reglas:
- **Es la transposición de las herramientas del bandoneón** (Mauro, 7-dic-2026): mismos colores (`NC`), mismas canciones (`useCanciones`), misma medición (`medir`). No copia nada de `shared/bandoneon/`: lo usa.
- **Un ejercicio que el instrumento no tiene no se inventa**: `ejerciciosPara` prueba la octava escrita, ±12 y +24, y si no entra lo saltea.
- **Un toque equivocado no avanza.** La derecha pide la tecla exacta; la izquierda, el botón exacto (un bajo no vale por su acorde).
- **Se abre según la evolución**: un nivel se abre cuando cada ejercicio del anterior tuvo una vuelta limpia (≤ 1 error); `DOMINADO` (3 vueltas limpias) lo saca de «Para hoy».
- **El modelo real del instrumento no se conoce todavía**: `MODELO_INICIAL` es «25 teclas · 12 bajos» (el más común entre los chicos); si es otro, se agrega o corrige en `MODELOS` y el banco tiene que seguir pasando.
- **Ningún nombre de persona** en el código (el banco lo revisa): la herramienta se habilita en la base, a quien la usa.
