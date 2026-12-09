// Instrumento.jsx (acordeon-6, 8-dic-2026: el alto se puede elegir —en la cascada ocupa el largo de la pantalla— y el toque lleva su hora, `ts`, para el modo Ritmo · acordeon-1, 7-dic-2026) — el acordeón a piano en pantalla: el TECLADO de la mano derecha (blancas y negras, cada una con el
// color de su nota, la paleta del manual) y los BAJOS de la mano izquierda (columnas por quintas, filas de bajo y acordes).
// Sólo dibuja y avisa el toque (`onToque({mano, midi})` / `onToque({mano, bajo})`); qué hay que tocar y si estuvo bien lo decide shared/acordeon/acordeon.js.
import { nc } from "../../shared/teoria/color.js";
import { UI_FONT } from "../../shared/ui/tema.js";
import { geometriaTeclado, bajos, ingles, nombreNota } from "../../shared/acordeon/acordeon.js";

const claro = (hex) => { const n = parseInt(String(hex).slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150; };
const LUZ = "0 0 0 3px #fff, 0 0 18px 6px rgba(255,255,255,.75)";

/** El teclado de la derecha. `luz` = midi que hay que tocar; `mal` = midi que se tocó mal (un instante); `dedo` = el dedo sugerido. */
export function Teclado({ modelo, luz = null, mal = null, hecha = null, dedo = "", nombres = true, onToque, onSuelta, alto = "clamp(150px, 32vh, 260px)" }) {
  const pos = geometriaTeclado(modelo);
  const tecla = (t) => {
    const col = nc(ingles(t.pc)), encendida = luz === t.midi, errada = mal === t.midi, bien = hecha === t.midi;
    const estilo = t.negra
      ? { left: t.x + "%", width: t.w + "%", height: "60%", zIndex: 2, background: `linear-gradient(#1a1a1d 0 45%, ${col} 45%)`, borderRadius: "0 0 6px 6px", border: "1px solid #000" }
      : { left: t.x + "%", width: t.w + "%", height: "100%", zIndex: 1, background: `linear-gradient(#f4f1ea 0 55%, ${col} 55%)`, borderRadius: "0 0 8px 8px", border: "1px solid #2a2a2e" };
    return (
      <button key={t.midi} type="button" data-tecla aria-label={t.nombre} onPointerDown={(e) => { e.preventDefault(); onToque && onToque({ mano: "R", midi: t.midi, ts: e.timeStamp }); }}
        onPointerUp={() => onSuelta && onSuelta({ mano: "R", midi: t.midi })} onPointerCancel={() => onSuelta && onSuelta({ mano: "R", midi: t.midi })} onPointerLeave={() => onSuelta && onSuelta({ mano: "R", midi: t.midi })}
        style={{ position: "absolute", top: 0, padding: 0, cursor: "pointer", touchAction: "none", boxShadow: encendida ? LUZ : errada ? "0 0 0 3px #ef4444" : bien ? "0 0 0 3px #3ddc84" : "none",
          transform: encendida ? "translateY(2px)" : "none", transition: "box-shadow .12s", ...estilo }}>
        {nombres && <span style={{ position: "absolute", bottom: 6, left: 0, right: 0, textAlign: "center", fontFamily: UI_FONT, fontSize: t.negra ? 9 : 11, fontWeight: 700, color: claro(col) ? "#111" : "#fff" }}>{nombreNota(t.midi)}</span>}
        {encendida && dedo && <span style={{ position: "absolute", top: t.negra ? 6 : "22%", left: 0, right: 0, textAlign: "center", fontFamily: UI_FONT, fontSize: "clamp(18px, 4vmin, 30px)", fontWeight: 900, color: t.negra ? "#fff" : "#111" }}>{dedo}</span>}
      </button>
    );
  };
  return <div role="group" aria-label="Teclado de la mano derecha" style={{ position: "relative", width: "100%", height: alto, userSelect: "none" }}>{pos.map(tecla)}</div>;
}

/** Los bajos de la izquierda. `luz` / `mal` = id del botón («M:0» = Do mayor). La fila del bajo de Do lleva una marca, como el botón con relieve del instrumento. */
export function Bajos({ modelo, luz = null, mal = null, nombres = true, onToque }) {
  const b = bajos(modelo), cols = b.raices.length;
  return (
    <div role="group" aria-label="Bajos de la mano izquierda" style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 8, maxWidth: cols * 64 }}>
      {b.botones.map((x) => {
        const col = nc(ingles(x.raiz)), encendido = luz === x.id, errado = mal === x.id, esBajo = x.fila === "bajo";
        return (
          <button key={x.id} type="button" data-tecla aria-label={x.nombre} onPointerDown={(e) => { e.preventDefault(); onToque && onToque({ mano: "L", bajo: x.id }); }}
            style={{ aspectRatio: "1", borderRadius: "50%", cursor: "pointer", touchAction: "none", padding: 0, fontFamily: UI_FONT, fontWeight: 800, fontSize: 12,
              background: esBajo ? col : `radial-gradient(circle, ${col} 0 52%, #1c1c20 54%)`, color: esBajo ? (claro(col) ? "#111" : "#fff") : "#fff",
              border: x.id === "bajo:0" ? "3px dashed #fff" : "1px solid #3a3a40", boxShadow: encendido ? LUZ : errado ? "0 0 0 3px #ef4444" : "none" }}>
            {nombres ? x.nombre : ""}
          </button>
        );
      })}
    </div>
  );
}
