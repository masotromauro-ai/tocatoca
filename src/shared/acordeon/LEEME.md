# shared/acordeon — la cuenta del acordeón a piano (experimental, 7-dic-2026)

| Archivo | Qué es |
|---|---|
| `acordeon.js` | **lógica pura** (sin React ni DOM; banco `pruebas/acordeon.mjs`): los modelos (`MODELOS`: teclas desde qué nota y cuántos bajos), el teclado (`teclado`), la grilla de bajos Stradella (`bajos`: columnas por quintas con Do en el medio; filas bajo, mayor, menor, séptima, disminuido según el modelo), los ejercicios por niveles (`catalogo`, `ejerciciosPara`), cómo se juzga un toque (`juzgar`), el avance (`anotarVuelta`, `nivelAbierto`, `siguiente`) y cómo entra una canción en el teclado (`cancionEnAcordeon`). Desde acordeon-2 (8-dic): la meta (`METAS`, `META_INICIAL`), lo guardado en la cuenta (`normalizar`, `juntar`), «mi canción» (`elegirCancion`, `anotarCancion`, `precision`), los minutos por día (`minutosPorDia`) y el resumen para quien acompaña (`resumen`). Desde acordeon-3: las partes de una canción (`partesEnAcordeon`, con `partesDe` de `shared/bandoneon/cancion.js`: la octava se elige sobre la canción entera). Desde acordeon-6 (8-dic): **la cascada** — `geometriaTeclado` (dónde está cada tecla, en % del ancho: la usan el dibujo y las barras), `prepAcordeon` (una canción o una parte con la forma que piden los motores de Canciones del bandoneón: notas `{id: "R:<midi>", oks, t, d, col, sub, dedo}`) y `prepEjercicio` (un ejercicio de la derecha, una negra por paso a 60; null si usa los bajos) |

Reglas:
- **Es la transposición de las herramientas del bandoneón** (Mauro, 7-dic-2026): mismos colores (`NC`), mismas canciones (`useCanciones`), misma medición (`medir`). No copia nada de `shared/bandoneon/`: lo usa.
- **Un ejercicio que el instrumento no tiene no se inventa**: `ejerciciosPara` prueba la octava escrita, ±12 y +24, y si no entra lo saltea.
- **Un toque equivocado no avanza.** La derecha pide la tecla exacta; la izquierda, el botón exacto (un bajo no vale por su acorde).
- **Se abre según la evolución**: un nivel se abre cuando cada ejercicio del anterior tuvo una vuelta limpia (≤ 1 error); `DOMINADO` (3 vueltas limpias) lo saca de «Para hoy».
- **El modelo por defecto es el instrumento real** (8-dic-2026, por la foto que mandó Mauro): `17-8-do`, 17 teclas de Do4 a Mi5 (10 blancas, 7 negras) y 8 bajos (Fa Do Sol Re: bajo y acorde mayor). Los bajos se dedujeron de la foto: si el instrumento dice otra cosa, se corrige en `MODELOS` y el banco tiene que seguir pasando. Los otros modelos siguen para elegir.
- **Ningún nombre de persona** en el código (el banco lo revisa): la herramienta se habilita en la base, a quien la usa.
