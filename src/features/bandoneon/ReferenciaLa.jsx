// afinacion-2 (22-dic-2026, Mauro: «agregá esos selectores y la visualización en un costado, sin ocupar mucho lugar, como un texto sin fondo flotante, y un cuadro en el que la persona pueda elegir en qué frecuencia
// está afinando su bandoneón»): el La4 de referencia (shared/audio/referencia.js). Un texto chico sin fondo («La 443 Hz») en el costado; al tocarlo se abre el cuadro con las afinaciones comunes, un campo para
// escribir la propia y, si hay una calibración, la que sale de ella. Cambia al instante en la escucha abierta (evento «bandomaps-ref»).
import { useEffect, useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { REF_COMUNES, REF_INICIAL, REF_MAX, REF_MIN, REF_PASO, entreRef, guardarRef, leerRef, refDeCents } from "../../shared/audio/referencia.js";

const num = (n) => String(Math.round(n * 10) / 10).replace(".", ",");
const chip = (activo) => ({ fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 40, minWidth: 52, padding: "0 10px", borderRadius: 10, cursor: "pointer", border: "1px solid " + (activo ? "#4dd0e1" : "#2a2a2e"), background: activo ? "#12333a" : "#121214", color: activo ? "#9fe8f2" : "#ececec" });

/** `general`: la afinación general de la calibración (centésimas contra 440) o null; `estilo`: dónde va el texto flotante (por defecto, en el costado derecho, a media altura). */
export function ReferenciaLa({ general = null, estilo = null }) {
  const [ref, setRef] = useState(() => leerRef()), [abierto, setAbierto] = useState(false), [texto, setTexto] = useState("");
  useEffect(() => { const f = (e) => setRef(entreRef(e.detail)); window.addEventListener("bandomaps-ref", f); return () => window.removeEventListener("bandomaps-ref", f); }, []);
  const poner = (hz) => setRef(guardarRef(hz));
  const deCalibracion = general === null || general === undefined ? null : refDeCents(general);
  const aplicarTexto = () => { const n = parseFloat(String(texto).replace(",", ".")); if (Number.isFinite(n)) poner(n); setTexto(""); };
  return (
    <div data-referencia="" style={{ position: "absolute", right: 8, top: "46%", zIndex: 7, fontFamily: UI_FONT, textAlign: "right", ...(estilo || {}) }}>
      <button data-referencia-texto="" onClick={() => setAbierto((a) => !a)} aria-expanded={abierto} aria-label={`La de referencia: ${num(ref)} hercios. Tocar para cambiarla`}
        style={{ background: "none", border: "none", padding: "6px 4px", margin: 0, cursor: "pointer", font: "inherit", fontSize: 12, lineHeight: 1.25, color: ref === REF_INICIAL ? "#8a8a92" : "#9fe8f2", opacity: abierto ? 1 : 0.85, textShadow: "0 1px 3px #000" }}>
        La {num(ref)} Hz
      </button>
      {abierto && (
        <div data-referencia-cuadro="" role="dialog" aria-label="Afinación de mi bandoneón" style={{ position: "absolute", right: 0, top: "100%", width: 250, padding: 12, borderRadius: 12, background: "#101012", border: "1px solid #2a2a2e", boxShadow: "0 12px 30px #000c", textAlign: "left", color: "#ececec", display: "grid", gap: 8 }}>
          <b style={{ fontSize: 14 }}>¿En qué frecuencia está tu bandoneón?</b>
          <p style={{ margin: 0, fontSize: 12, color: "#9a9aa0", lineHeight: 1.45 }}>El La4 de tu instrumento. Un teclado o una guitarra están a 440; muchos bandoneones, a 442, 443 o 446. La escucha busca cada nota a partir de ahí.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {REF_COMUNES.map((hz) => <button key={hz} data-referencia-hz={hz} onClick={() => poner(hz)} aria-pressed={ref === hz} style={chip(ref === hz)}>{hz}</button>)}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button data-referencia-menos="" onClick={() => poner(ref - REF_PASO)} disabled={ref <= REF_MIN} style={{ ...chip(false), minWidth: 40 }} aria-label="Bajar medio hercio">−</button>
            <input data-referencia-campo="" inputMode="decimal" value={texto} placeholder={num(ref)} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") aplicarTexto(); }} onBlur={() => texto && aplicarTexto()}
              aria-label={`Otra frecuencia, entre ${REF_MIN} y ${REF_MAX} hercios`} style={{ width: 70, minHeight: 40, boxSizing: "border-box", textAlign: "center", fontFamily: UI_FONT, fontSize: 15, borderRadius: 10, border: "1px solid #2a2a2e", background: "#09090a", color: "#ececec" }} />
            <button data-referencia-mas="" onClick={() => poner(ref + REF_PASO)} disabled={ref >= REF_MAX} style={{ ...chip(false), minWidth: 40 }} aria-label="Subir medio hercio">+</button>
            <span style={{ fontSize: 12, color: "#9a9aa0" }}>Hz</span>
          </div>
          {deCalibracion !== null && Math.abs(deCalibracion - ref) >= 0.2 && <button data-referencia-calibracion="" onClick={() => poner(deCalibracion)} style={{ ...chip(false), fontSize: 13, minHeight: 40, textAlign: "left", padding: "6px 10px" }}>Usar la de mi calibración: <b>{num(deCalibracion)} Hz</b></button>}
          {ref !== REF_INICIAL && <button data-referencia-440="" onClick={() => poner(REF_INICIAL)} style={{ ...chip(false), fontSize: 13, minHeight: 36 }}>Volver a 440</button>}
          <button data-referencia-cerrar="" onClick={() => setAbierto(false)} style={{ ...chip(false), fontSize: 13, minHeight: 36 }}>Listo</button>
        </div>)}
    </div>
  );
}
