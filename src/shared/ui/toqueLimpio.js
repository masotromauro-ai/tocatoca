// toqueLimpio.js (toque-1, 8-dic-2026) — que un dedo apoyado en la pantalla sea SÓLO un toque del instrumento.
//
// Mauro, 8-dic-2026: «en la tablet se me bloquea la pantalla, se pone como selector para seleccionar texto porque detecta que estoy manteniendo presionado…
// que cuando se está ejecutando la música el touch sólo esté respondiendo a los toques de los botones… tanto para la tablet (Apple) como el celular (Android)».
//
// Lo común a Safari (iPad), Chrome y Firefox (Android), en dos capas:
//  1. CSS en toda la zona (`ESTILO_TOQUE`, con `data-toque-limpio`): `user-select: none` y `-webkit-user-select: none` (no se selecciona texto),
//     `-webkit-touch-callout: none` (Safari: sin el globo de copiar/compartir ni la lupa), `-webkit-tap-highlight-color: transparent` (sin el destello gris)
//     y `touch-action: manipulation` (sin el zoom de doble toque). Los campos de texto se dejan como están.
//  2. Escuchas que no son pasivas sobre la raíz (`useToqueLimpio`): `touchstart` con preventDefault sobre los botones del instrumento (`[data-btn]`,
//     `[data-tecla]`) y sobre el fondo del instrumento (`[data-escena]`; nunca sobre lo que se desplaza, como la página o un menú) — en Safari es lo ÚNICO que frena de verdad el toque largo, porque un preventDefault en `pointerdown` no alcanza —;
//     `contextmenu` (el toque largo de Android) y `selectstart` (por si algo igual intenta seleccionar). Los botones comunes, los campos y los menús que se
//     desplazan siguen andando: ahí no se frena nada.
//  3. (toque-2, 10-dic-2026, Mauro: «intensificar el bloqueo de acciones emergentes… en Safari para la iPad») mientras la pantalla de práctica está abierta:
//     los gestos de Safari de pellizcar y rotar (`gesturestart/change/end`, sólo existen en iOS) no hacen zoom; dos o más dedos que se mueven sobre la zona no
//     desplazan ni agrandan nada; el doble toque no agranda; si igual queda texto seleccionado, se suelta; y la página no «rebota» ni se recarga al tirar hacia abajo
//     (`overscroll-behavior` en html y body). Lo que una página no puede apagar (la multitarea de iPadOS, la barrita de abajo) se explica en aparato.js / AyudaTablet.
import { useEffect } from "react";

export const ESTILO_TOQUE = `
[data-toque-limpio], [data-toque-limpio] * { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }
[data-toque-limpio] { touch-action: manipulation; overscroll-behavior: none; -webkit-text-size-adjust: 100%; }
html:has([data-toque-limpio]), body:has([data-toque-limpio]) { overscroll-behavior: none; }
[data-toque-limpio] input, [data-toque-limpio] textarea, [data-toque-limpio] select { -webkit-user-select: text; user-select: text; }
`;

const CAMPO = "input, textarea, select, [contenteditable='true']";
const INSTRUMENTO = "[data-btn], [data-tecla]";
const COMUN = "button, a, label, summary, [role='dialog'], [data-desliza]";

/** Lo que se frena en un `touchstart`: el instrumento siempre; el fondo del instrumento (`[data-escena]`) si no es un botón común ni un campo. Nada más:
 *  así la página y los menús se siguen desplazando con el dedo. */
export function frenaToque(objetivo) {
  const el = objetivo && objetivo.closest ? objetivo : objetivo && objetivo.parentElement;
  if (!el || !el.closest) return false;
  if (el.closest(CAMPO)) return false;
  if (el.closest(INSTRUMENTO)) return true;
  return !!el.closest("[data-escena]") && !el.closest(COMUN);
}

/** Engancha las escuchas en la raíz de la pantalla de práctica (`ref`). */
export function useToqueLimpio(ref) {
  useEffect(() => {
    const raiz = ref.current; if (!raiz) return;
    const toque = (e) => { if (e.cancelable && frenaToque(e.target)) e.preventDefault(); };
    const menu = (e) => { if (!(e.target && e.target.closest && e.target.closest(CAMPO))) e.preventDefault(); };
    const frena = (e) => { if (e.cancelable) e.preventDefault(); };
    const multi = (e) => { if (e.cancelable && e.touches && e.touches.length > 1 && !(e.target && e.target.closest && e.target.closest("[data-desliza], [role='dialog']"))) e.preventDefault(); };
    const doble = (e) => { if (!(e.target && e.target.closest && e.target.closest(CAMPO))) e.preventDefault(); };
    const sel = () => { const s = document.getSelection && document.getSelection(); if (s && s.rangeCount && !(document.activeElement && document.activeElement.closest && document.activeElement.closest(CAMPO))) s.removeAllRanges(); };
    const GESTOS = ["gesturestart", "gesturechange", "gestureend"];
    raiz.addEventListener("touchstart", toque, { passive: false });
    raiz.addEventListener("touchmove", multi, { passive: false });
    raiz.addEventListener("dblclick", doble);
    raiz.addEventListener("contextmenu", menu);
    raiz.addEventListener("selectstart", menu);
    GESTOS.forEach((g) => document.addEventListener(g, frena, { passive: false }));
    document.addEventListener("selectionchange", sel);
    return () => {
      raiz.removeEventListener("touchstart", toque); raiz.removeEventListener("touchmove", multi); raiz.removeEventListener("dblclick", doble);
      raiz.removeEventListener("contextmenu", menu); raiz.removeEventListener("selectstart", menu);
      GESTOS.forEach((g) => document.removeEventListener(g, frena)); document.removeEventListener("selectionchange", sel);
    };
  }, [ref]);
}
