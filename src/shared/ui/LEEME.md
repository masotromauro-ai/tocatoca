# shared/ui — estilos compartidos

`tema.js`: tipografía y estilos de botones (`UI_FONT`, `uiPill`, `uiPlay`, `uiMarcar`, `uiVista`, `uiTool`, `uiGhost`, `uiLabel`). Sólo datos de estilo.

También: `controles.jsx` (panel de notas marcadas y grupos), `Popover.jsx` (ventana chica anclada a una tecla) y `teoria/` (piezas visuales de teoría, con su propia ficha).

Para el alumno: **nada puede depender sólo del color** (cada nota lleva también su nombre o una marca). Cuando se haga el modo que lo garantiza, va acá.

Cómo se prueba: `node pruebas/humo.mjs` (si un estilo cambia, la foto de las pestañas cambia a propósito y se rehace con `--guardar`).

`ayudas.jsx`: secciones, selectores de acorde, desplegables y selector de notas (los usan el Entrenador, Teoría y otras pestañas) y `codigo/` (figuras y paleta de El Código, con su ficha).

`toqueLimpio.js` (toque-2, 10-dic-2026): además de lo de toque-1, frena el arrastre con dos dedos sobre el instrumento, el doble toque, los gestos de Safari (`gesturestart`…) y la selección que quede, y pone `overscroll-behavior: none` en la página mientras hay una pantalla de práctica. `aparato.js` (aparato-1): `esIOS`, `instalada` (abierta como app), `ofrecerCompleta` (en el iPhone/iPad no se ofrece la pantalla completa del navegador, que trae carteles) y `PASOS_IPAD`; `AyudaTablet.jsx` los muestra («📱 Tocar sin interrupciones en el iPad»). Safari no deja que una página bloquee sus carteles: lo firme es abrirla como app y el Acceso guiado (`GUIA-NIVELES.md` § 7).
