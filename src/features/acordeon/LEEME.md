# features/acordeon — la pestaña Acordeón (experimental, 7-dic-2026)

| Archivo | Qué es |
|---|---|
| `AcordeonTab.jsx` | la pestaña: tres modos (**Ejercicios** por niveles con «Para hoy», **Canciones** —las mismas del sitio y de la base, corridas de octava—, **Libre**), el modelo del instrumento y «Con nombres / Sólo colores». Preferencias y vueltas hechas en `localStorage` bajo `CLAVES.acordeon` (no hay datos de personas: el avance que ve el profesor va por `medir`, como el resto) |
| `Instrumento.jsx` | sólo dibuja: `Teclado` (blancas y negras con el color de su nota; la que hay que tocar se ilumina con el dedo encima) y `Bajos` (botones redondos; el bajo de Do con borde punteado, como el botón con relieve del instrumento) |

Reglas:
- **Se habilita como cualquier herramienta** (`acordeon` en `HABILITABLES` de `shared/roles.js`, en `CATALOGO` de `public/cuenta/habilitaciones.js` y en `hExtrasOk` de `firestore.rules`, v11): el alumno la ve sólo si se la habilitan; profesor y administrador, siempre (está en el menú «Estudio»).
- La medición usa los ids `acordeon-<ejercicio>` y `acordeon-cancion`; Estadísticas los muestra con el resto.
- Qué hay que tocar y si estuvo bien **no se decide acá**: lo dice `shared/acordeon/acordeon.js`.
- Toda animación nueva respeta `prefers-reduced-motion`.
