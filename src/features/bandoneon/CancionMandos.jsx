// mandos-1 (10-dic-2026, Mauro: «una simplificación visual para que… la visualización del teclado sea lo más orgánico y limpio posible, teniendo los accesos
// ocultos la mayoría del tiempo… algún icono que quede disimulado… para configuraciones una punta y para arreglos de tiempo y de reproducción en la otra, y un botón
// de atrás en zonas que no queden cerca a la ejecución de los botones… la funcionalidad de solo abrir o solo cerrar, o abrir y cerrar de forma automática como
// opcionales bien grandes»). Las piezas de la pantalla de Canciones sin barras: las esquinas de arriba (lejos del teclado, que va abajo y al medio), las hojas
// que salen del costado. mandos-3 (29-dic-2026): lo de cada práctica está en el panel (CancionPanel.jsx). No deciden nada: lo dice PracticaCancionTab.jsx.
import { UI_FONT } from "../../shared/ui/tema.js";

export const ESTILO_MANDOS = `
[data-esquina] { transition: opacity .25s; }
[data-esquina][data-tenue="1"] { opacity: .28; }
[data-esquina]:hover, [data-esquina]:focus-visible { opacity: 1; }
@keyframes hoja-izq { from { transform: translateX(-104%); } to { transform: none; } }
@keyframes hoja-der { from { transform: translateX(104%); } to { transform: none; } }
`;

const redondo = { fontFamily: UI_FONT, width: 46, height: 46, borderRadius: 23, border: "1px solid #ffffff2e", background: "rgba(16,16,18,.72)", color: "#ececec",
  fontSize: 20, lineHeight: "44px", textAlign: "center", padding: 0, cursor: "pointer", boxShadow: "0 6px 16px rgba(0,0,0,.45)" };

// mandos-2 (22-dic-2026, Mauro: «quizás los botones que están ocultos fueron muy ocultos y no los encontró»): quieta la canción, los botones dicen su nombre; sonando, queda el dibujo solo.
const conNombre = { width: "auto", padding: "0 16px", fontSize: 15, fontWeight: 650, whiteSpace: "nowrap" };

/** Dónde va el cartel del fuelle sin tapar las esquinas. Con la canción quieta los botones llevan nombre y ocupan más; de cada lado, lo suyo. */
export function lugarCartel(ancho, sonando, fuelle, alto = 900) {
  if (!sonando && ancho >= 720 && alto < 560) return { arriba: 62, costado: 8, grande: false, izquierda: true };   // teléfono acostado: el panel ocupa la derecha
  if (ancho < (sonando ? 640 : 960)) return { arriba: 62, costado: 8, grande: sonando && ancho >= 600 };
  return { arriba: 8, costado: sonando ? 118 : fuelle === "abre" ? 330 : 150, grande: sonando || ancho > 1250 };
}

/** Las dos esquinas de arriba. Izquierda: ← volver y la canción (se toca para cambiarla). Derecha: Ajustes y, mientras suena, la pausa. Sonando se ven tenues y sin nombre. */
export function Esquinas({ tenue, fase, titulo, onAtras, onCancion, menu, onConfig, onPlay, hoja }) {
  const t = tenue ? "1" : "0";
  return (<>
    <div data-esquina="izq" data-tenue={t} style={{ position: "absolute", top: "max(10px, env(safe-area-inset-top))", left: "max(10px, env(safe-area-inset-left))", zIndex: 9, display: "flex", gap: 8, maxWidth: "calc(100% - 146px)" }}>
      <button type="button" onClick={onAtras} style={{ ...redondo, flexShrink: 0 }} aria-label="Salir de las canciones" title="Volver">←</button>
      {!tenue && <button type="button" data-elegir-cancion="" onClick={onCancion} aria-expanded={menu} aria-label={"Cambiar de canción: " + titulo} style={{ ...redondo, ...conNombre, maxWidth: 250, minWidth: 0, display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{titulo}</span><span aria-hidden="true">▾</span></button>}
    </div>
    <div data-esquina="der" data-tenue={t} style={{ position: "absolute", top: "max(10px, env(safe-area-inset-top))", right: "max(10px, env(safe-area-inset-right))", zIndex: 9, display: "flex", gap: 10 }}>
      <button type="button" data-abre-hoja="config" onClick={onConfig} aria-expanded={hoja === "config"} style={{ ...redondo, ...(tenue ? {} : conNombre) }} aria-label="Ajustes: micrófono, pantalla y retrasos">⚙{!tenue && <> <span>Ajustes</span></>}</button>
      {(fase === "va" || fase === "entre") && <button type="button" data-play={fase} onClick={onPlay} style={redondo} aria-label="Pausa" title="Pausa">⏸</button>}
    </div>
  </>);
}

/** Una hoja que sale del costado (desde mandos-3, siempre la derecha: Ajustes y «Qué toco»). Se cierra con ✕ o tocando afuera. En el teléfono ocupa todo el ancho. */
export function Hoja({ lado, titulo, onCerrar, children, id }) {
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 12 }} onPointerDown={(e) => { if (e.target === e.currentTarget) onCerrar(); }}>
      <div role="dialog" aria-label={titulo} data-hoja={id} style={{ position: "absolute", top: 0, bottom: 0, [lado === "izq" ? "left" : "right"]: 0, width: "min(440px, 100%)", boxSizing: "border-box",
        background: "rgba(14,14,16,.97)", borderRight: lado === "izq" ? "1px solid #2a2a2e" : 0, borderLeft: lado === "izq" ? 0 : "1px solid #2a2a2e", boxShadow: "0 0 40px rgba(0,0,0,.7)",
        overflowY: "auto", touchAction: "pan-y", padding: "max(14px, env(safe-area-inset-top)) 16px 24px", display: "grid", gap: 16, alignContent: "start",
        animation: `${lado === "izq" ? "hoja-izq" : "hoja-der"} .18s ease-out` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <p style={{ flex: 1, margin: 0, fontFamily: UI_FONT, fontSize: 17, fontWeight: 700, color: "#ececec" }}>{titulo}</p>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" style={{ ...redondo, width: 40, height: 40, lineHeight: "38px", fontSize: 16, boxShadow: "none" }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Un título chico de sección dentro de una hoja. */
export const Seccion = ({ titulo, children, ...resto }) => (
  <section {...resto} style={{ display: "grid", gap: 8 }}>
    <p style={{ margin: 0, fontFamily: UI_FONT, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#8a8a90", fontWeight: 700 }}>{titulo}</p>
    {children}
  </section>
);
