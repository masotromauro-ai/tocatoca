// HojaTeclado-1 (28-dic-2026, votado por Mariano: «los pegue al lado de mi cama»): el teclado para imprimir. Una hoja por mano y por fuelle, con los nombres y los colores del teclado de cada uno.
// Se dibuja en SVG (sale nítido en papel) y al imprimir se esconde todo lo demás de la página.
import { useState } from "react";
import { createPortal } from "react-dom";
import { BTN_SIZE } from "../../shared/bandoneon/layouts.js";
import { nc } from "../../shared/teoria/color.js";
import { LAT } from "../../shared/teoria/notas.js";
import { txtSobre } from "../../shared/teoria/etiquetas.js";
import { UI_FONT, uiGhost, uiPlay } from "../../shared/ui/tema.js";
import { conMedidas, geometria } from "./ejecucionGeometria.js";

const ESTILO = `
[data-hojas] { position: fixed; inset: 0; z-index: 2147483000; overflow: auto; background: #1b1b1e; }
.hoja-teclado { background: #fff; color: #111; width: min(1000px, calc(100vw - 32px)); margin: 0 auto 16px; padding: 18px; box-sizing: border-box; border-radius: 6px; }
@media print {
  @page { size: A4 landscape; margin: 10mm; }
  html, body { background: #fff !important; overflow: visible !important; }
  body > *:not([data-hojas]) { display: none !important; }
  [data-hojas] { position: static; overflow: visible; background: #fff; }
  [data-hojas-mandos] { display: none !important; }
  .hoja-teclado { width: auto; margin: 0; padding: 0; border-radius: 0; break-after: page; break-inside: avoid; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  .hoja-teclado:last-child { break-after: auto; }
  .hoja-teclado svg { max-height: 165mm; }
}`;
const nombre = (n) => { const t = String(n || ""); return t ? t[0].toUpperCase() + t.slice(1).toLowerCase() : ""; };

function Hoja({ botones, mano, fuelle, color }) {
  const g = geometria(conMedidas(botones, mano), "piano", mano), r = Math.min(BTN_SIZE / 2 - 1, g.sep / 2 - 1);
  return (
    <section className="hoja-teclado" data-hoja-teclado={mano + "-" + fuelle}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, marginBottom: 10 }}>
        <h2 style={{ margin: 0, fontSize: 22 }}><span>{mano === "izq" ? "Mano izquierda" : "Mano derecha"}</span> · <span>{fuelle === "abre" ? "abriendo" : "cerrando"}</span></h2>
        <span style={{ fontSize: 13, color: "#666" }}>BandoMaps</span>
      </div>
      <svg viewBox={`0 0 ${g.W} ${g.H}`} style={{ display: "block", width: "100%", height: "auto" }} role="img" aria-label="Teclado">
        {g.items.map(({ b, x, y }) => {
          const n = fuelle === "abre" ? b.abre : b.cierra, oct = fuelle === "abre" ? b.oct_abre : b.oct_cierra; if (!n) return null;
          const c = nc(LAT[n] || n), cx = x + BTN_SIZE / 2, cy = y + BTN_SIZE / 2;
          return <g key={b.id}><circle cx={cx} cy={cy} r={r} fill={color ? c : "#fff"} stroke={color ? "#0003" : "#111"} strokeWidth="1.2" />
            <text x={cx} y={cy + 4} textAnchor="middle" fontFamily={UI_FONT} fontWeight="700" fontSize={n.length > 3 ? 11.5 : 14} fill={color ? txtSobre(c) : "#111"}><tspan>{nombre(n)}</tspan><tspan fontSize="8.5" dy="3">{oct}</tspan></text></g>;
        })}
      </svg>
    </section>
  );
}

export function HojaTeclado({ leftBtns, rightBtns, onCerrar }) {
  const [que, setQue] = useState("todas"), [color, setColor] = useState(true);
  const hojas = [["izq", leftBtns], ["der", rightBtns]].flatMap(([m, b]) => ["abre", "cierra"].map((f) => [m, b, f])).filter(([m, , f]) => que === "todas" || que === m);
  return createPortal(
    <div data-hojas role="dialog" aria-label="Teclado para imprimir" style={{ fontFamily: UI_FONT }}>
      <style>{ESTILO}</style>
      <div data-hojas-mandos style={{ position: "sticky", top: 0, zIndex: 1, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", padding: "max(12px, env(safe-area-inset-top)) 16px 12px", background: "#1b1b1eee" }}>
        <button type="button" onClick={onCerrar} style={{ ...uiGhost, minHeight: 44 }}>← Volver</button>
        {[["todas", "Las cuatro"], ["izq", "Izquierda"], ["der", "Derecha"]].map(([v, t]) => <button key={v} type="button" data-hojas-que={v} aria-pressed={que === v} onClick={() => setQue(v)} style={{ ...uiGhost, minHeight: 44, ...(que === v ? { background: "#ececec", color: "#101012" } : {}) }}>{t}</button>)}
        <button type="button" data-hojas-color aria-pressed={color} onClick={() => setColor(!color)} style={{ ...uiGhost, minHeight: 44, ...(color ? { background: "#ececec", color: "#101012" } : {}) }}>Con colores</button>
        <button type="button" data-imprimir onClick={() => window.print()} style={{ ...uiPlay(false), minHeight: 44, marginLeft: "auto" }}>🖨 Imprimir</button>
      </div>
      {hojas.map(([m, b, f]) => <Hoja key={m + f} botones={b} mano={m} fuelle={f} color={color} />)}
      <p data-hojas-mandos style={{ color: "#a8a8ae", fontSize: 13, textAlign: "center", margin: "0 16px 24px" }}>Si «Imprimir» no abre nada en tu teléfono, entrá al sitio desde el navegador (Safari o Chrome).</p>
    </div>, document.body);
}
