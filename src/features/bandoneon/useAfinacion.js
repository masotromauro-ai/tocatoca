// La afinación real del bandoneón de esta persona (afinacion.js): {reg, modo}; modo «ajustar» = las canciones se arman con lo que suena cada tecla; «ignorar» = las melodías no cambian.
// calib-6 (14-dic-2026): sale de useCancion.js para que lo compartan Canciones y la pantalla propia «Calibrar mi bandoneón» (CalibrarTab.jsx): las dos leen y escriben el mismo registro del aparato.
import { useCallback, useRef, useState } from "react";
import { CLAVES } from "../../shared/claves.js";
import { limpiarRegistro } from "../../shared/bandoneon/afinacion.js";

export function leerAfinacion() {
  try { const a = JSON.parse(localStorage.getItem(CLAVES.afinacion) || "{}"); return { reg: limpiarRegistro(a.reg), modo: a.modo === "ajustar" ? "ajustar" : "ignorar" }; } catch (e) { return { reg: {}, modo: "ignorar" }; }
}

export function useAfinacion() {
  const [afin, setAfinState] = useState(leerAfinacion);
  const afinRef = useRef(afin); afinRef.current = afin;
  // calibracion-nube-1: además del aparato, lo que detectó el micrófono queda en la cuenta (window.__CAL, Puerta.jsx; «Ver como» no guarda); sin red no pasa nada.
  const setAfin = useCallback((a, origen) => { const antes = afinRef.current; setAfinState(a); try { localStorage.setItem(CLAVES.afinacion, JSON.stringify(a)); } catch (e) {} try { if (window.__CAL && !window.__CAL_PREVIA) window.__CAL.guardar(a, origen, antes); } catch (e) {} }, []);
  return { afin, setAfin };
}
