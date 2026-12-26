# El logo (logo-2, 22-dic-2026)

El bandoneón de frente, con el **fuelle abierto en la escala de colores**, y adelante el **pin con la nota**. El color del pin dice de quién es (paleta `NC`): **rojo (La), alumnos**; **verde (Re), profesores**; **azul (Do), administradores**.

- Lo pidió Mauro: «la imagen del fuelle en colores, con una escala de colores, abierto como detrás, y delante el pin… rojo para los alumnos y verde para los profesores, azul para los administradores»; «menos caricaturesco»; «sacarle los botones del frente, que no los tendría». Es un dibujo hecho por código, sin fotos.
- **Dónde va cada color:** la pestaña del navegador, la entrada, el sitio instalado y la APK de alumnos, rojo (ahí todavía no se sabe quién entra); la APK de profesores, verde; el encabezado de la app, según la vista (`App.jsx`, `ICONO` de `shared/roles.js`). No hay APK de administradores.
- `node herramientas/logo/logo.mjs` rehace `public/fuelle-96.png`, `fuelle-profesor-96.png`, `fuelle-admin-96.png`, `fuelle-192.png` (entrada), `fuelle-512.png`, `fuelle-512-maskable.png` (el que recorta el aparato: el dibujo entra entero en el círculo) y `apple-touch-icon.png`.
- **Los dos íconos del teléfono** (iconos-1, 26-dic-2026): `public/icono-alumno-*.png` e `icono-admin-*.png`, el mismo dibujo sobre un fondo entero rojo o azul, para que no se confundan uno al lado del otro. Los usan `public/alumno.html` y `public/administrador.html`. Salen con los demás.
- `node herramientas/logo/logo.mjs <carpeta>` deja además los de las APK; en cada repo de APK: `python3 herramientas/iconos.py <quien>-lleno.png <quien>-adaptable.png`.
- Si el dibujo cambia, **cambia el nombre del archivo** (`fuelle-…`): un aparato con la copia guardada seguiría mostrando el viejo.
- `gestos.html` no lleva el ícono: es copia idéntica de la de `maurogasta-crypto/gestos`.
- El anterior (logo-1, la botonera con el pin, desde una foto) está en la historia de git, en el commit «logo-1».
