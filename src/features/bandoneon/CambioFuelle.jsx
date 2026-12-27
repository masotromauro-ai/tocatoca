// fuelle-4 (27-dic-2026, Mariano: «estoy tocando una frase, quiero cerrar, simplemente cierro… con un botón de la otra mano, pero que funcione instantáneamente… tocando arriba del letrero que aparece
// abriendo y cerrando»): cambiar el fuelle con la mano libre MIENTRAS se toca.
// Por qué se trababa: los botones de Abre/Cierra esperaban el `click`, y con un dedo apoyado en el teclado el navegador no manda el click del segundo dedo; además cambiar cortaba todo lo que sonaba.
// Ahora se cambia al APOYAR el dedo (`alApoyar`), y las teclas apretadas siguen sonando con la nota de la otra dirección, como en el instrumento (`girar` de cada sonido).
import { useRef } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";

export const COL_ABRE = "#4aa3ff", COL_CIERRA = "#ff8a3d";

/** Que un botón conteste al apoyar el dedo, sin esperar a levantarlo. El `click` que no viene de un dedo (teclado, lector de pantalla) también vale. */
export function useAlApoyar() {
  const ultimo = useRef(-1e9);
  return (fn) => ({
    onPointerDown: (e) => { if (e.button > 0) return; ultimo.current = performance.now(); fn(e); },
    onClick: (e) => { if (performance.now() - ultimo.current > 900) fn(e); },
  });
}

export function FlechaFuelle({ fuelle, ancho }) {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true" style={{ width: ancho, height: "auto", flexShrink: 0, transform: fuelle === "abre" ? "none" : "scaleX(-1)" }}>
      <path d="M8 40 L52 6 L52 26 L112 26 L112 54 L52 54 L52 74 Z" fill="#fff" />
    </svg>);
}

/** El letrero que dice hacia dónde va el fuelle y que se toca para darlo vuelta. No se mueve de lugar: la mano libre lo encuentra siempre en el mismo sitio. */
export function LetreroFuelle({ fuelle, onCambia, estilo = {} }) {
  const abre = fuelle === "abre", alApoyar = useAlApoyar();
  return (
    <button type="button" data-letrero-fuelle={fuelle} aria-label={abre ? "Fuelle abriendo: tocar para cerrar" : "Fuelle cerrando: tocar para abrir"} {...alApoyar(() => onCambia(abre ? "cierra" : "abre"))}
      style={{ display: "flex", flexDirection: abre ? "row" : "row-reverse", alignItems: "center", justifyContent: "center", gap: 12, minHeight: 52, padding: "4px 18px", borderRadius: 14, border: "2px solid #ffffff44", cursor: "pointer",
        background: abre ? COL_ABRE : COL_CIERRA, color: "#fff", fontFamily: UI_FONT, touchAction: "manipulation", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none", WebkitTapHighlightColor: "transparent", boxSizing: "border-box", ...estilo }}>
      <FlechaFuelle fuelle={fuelle} ancho={44} />
      <span style={{ fontSize: 22, fontWeight: 900, letterSpacing: ".04em", lineHeight: 1, textShadow: "0 1px 4px rgba(0,0,0,.5)" }}>{abre ? "ABRIENDO" : "CERRANDO"}</span>
    </button>);
}
