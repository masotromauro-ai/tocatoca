// habUi-1 (6-dic-2026) — piezas visuales compartidas por las pantallas de habilitaciones (estilo de la app; nada de lógica).
import { UI_FONT } from "../../shared/ui/tema.js";
export const F = UI_FONT;
export const tarjeta = { background: "#131315", border: "1px solid #2a2a2e", borderRadius: 14, padding: "14px 14px", color: "#ececec", fontFamily: UI_FONT };
export const boton = (tipo) => ({ fontFamily: UI_FONT, fontSize: 12.5, fontWeight: 700, padding: "8px 14px", borderRadius: 10, cursor: "pointer",
  border: `1px solid ${tipo === "ok" ? "#2dd4bf" : tipo === "mal" ? "#6b3b37" : "#2a2a2e"}`,
  background: tipo === "ok" ? "#2dd4bf" : "transparent", color: tipo === "ok" ? "#0a0a0b" : tipo === "mal" ? "#e08a84" : "#cfcfd4" });
export const nombreDe = (p) => (p && (p.nombre || (p.mail || "").split("@")[0])) || "—";
export const Titulo = ({ children, sub }) => (
  <div style={{ margin: "4px 0 14px" }}>
    <h2 style={{ fontFamily: "'Libre Baskerville',serif", fontSize: 20, fontWeight: 700, color: "#f2d77a", margin: 0 }}>{children}</h2>
    {sub && <p style={{ fontFamily: UI_FONT, fontSize: 12.5, color: "#8a8a90", margin: "4px 0 0", lineHeight: 1.5 }}>{sub}</p>}
  </div>
);
/** Una etiqueta chica (herramienta habilitada, estado). */
export const Chip = ({ children, color = "#a8a8ae", fondo = "transparent" }) => (
  <span style={{ fontFamily: UI_FONT, fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 999, border: `1px solid ${color}55`, color, background: fondo, whiteSpace: "nowrap" }}>{children}</span>
);
export const Aviso = ({ children, mal }) => (
  <p role={mal ? "alert" : "status"} style={{ fontFamily: UI_FONT, fontSize: 12.5, lineHeight: 1.5, margin: "8px 0", color: mal ? "#e08a84" : "#9a9aa0" }}>{children}</p>
);
/** Las herramientas de una lista de ids, como chips (nada = «Sólo lo básico»). */
export function Herramientas({ ids, H }) {
  if (!ids.length) return <Chip>Sólo lo básico</Chip>;
  return <>{ids.map((id) => <Chip key={id}>{H.etiquetaDe(id)}</Chip>)}</>;
}
