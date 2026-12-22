# El logo (logo-1, 22-dic-2026)

La botonera del bandoneón es el mapa y el pin marca una nota: el color del pin y del botón es el de la nota que ese botón da **abriendo** (paleta `NC`). **Rojo, La (R20)**: el sitio y la APK de alumnos. **Verde, Re (R15)**: la APK de profesores.

- `teclado-nat.jpg` y `teclado-col.jpg` (nácar y pintado) salen de una foto propia de Mauro de un bandoneón de la casa: la madera y el lugar de cada botón son los de la foto; los botones están redibujados.
- `node herramientas/logo/logo.mjs` rehace `public/pin-96.png` (pestaña y encabezado), `pin-192.png` (entrada), `pin-512.png`, `pin-512-maskable.png` (el que recorta el aparato: el pin entra entero en el círculo) y `apple-touch-icon.png`.
- `node herramientas/logo/logo.mjs <carpeta>` deja además los de las APK; en cada repo de APK: `python3 herramientas/iconos.py <quien>-lleno.png <quien>-adaptable.png`.
- Si el dibujo cambia, **cambia el nombre del archivo** (`pin-…`): un aparato con la copia guardada seguiría mostrando el viejo.
- `gestos.html` no lleva el ícono: es copia idéntica de la de `maurogasta-crypto/gestos`.
