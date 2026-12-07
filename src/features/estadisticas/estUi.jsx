// estUi-1 (7-dic-2026) — piezas visuales de las estadísticas: un número con su rótulo, barras de minutos y minutos por semana. Sin lógica.
import { UI_FONT } from "../../shared/ui/tema.js";
export const F = UI_FONT;
export const COLOR = { bien: "#2dd4bf", regular: "#f2d77a", mal: "#e08a84", sin: "#3a3a3e" };
export const tarjeta = { background: "#131315", border: "1px solid #2a2a2e", borderRadius: 14, padding: "14px 14px", color: "#ececec", fontFamily: UI_FONT };
export const boton = (on) => ({ fontFamily: UI_FONT, fontSize: 12.5, fontWeight: 700, padding: "7px 13px", borderRadius: 10, cursor: "pointer", border: `1px solid ${on ? "#ececec" : "#2a2a2e"}`, background: on ? "#17171a" : "transparent", color: on ? "#ececec" : "#a8a8ae" });

/** Un número grande con su rótulo (y, si hace falta, una línea chica). */
export function Dato({ valor, rotulo, nota, color }) {
  return (
    <div className="dato-est" style={{ ...tarjeta, padding: "12px 12px" }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: color || "#ececec", lineHeight: 1.1 }}>{valor}</div>
      <div style={{ fontSize: 11.5, color: "#9a9aa0", marginTop: 4, lineHeight: 1.35 }}>{rotulo}</div>
      {nota && <div style={{ fontSize: 11, color: "#6a6a70", marginTop: 3, lineHeight: 1.35 }}>{nota}</div>}
    </div>
  );
}
export const Seccion = ({ children }) => <p style={{ margin: "20px 0 8px", fontSize: 10.5, letterSpacing: ".16em", textTransform: "uppercase", color: "#6a6a70", fontFamily: UI_FONT }}>{children}</p>;

/** Barras horizontales: filas = [{ id, etiqueta, valor }]; `unidad` va después del número. */
export function Barras({ filas, unidad = " min", vacio = "Todavía no hay nada." }) {
  if (!filas.length) return <p style={{ fontSize: 12.5, color: "#8a8a90", margin: 0, fontFamily: UI_FONT }}>{vacio}</p>;
  const max = Math.max(...filas.map((f) => f.valor), 1);
  return (
    <div role="list" style={{ display: "grid", gap: 7, fontFamily: UI_FONT }}>
      {filas.map((f) => (
        <div key={f.id} role="listitem" style={{ display: "grid", gridTemplateColumns: "minmax(80px,32%) 1fr auto", gap: 8, alignItems: "center", fontSize: 12.5 }}>
          <span style={{ color: "#cfcfd4", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.etiqueta}</span>
          <span style={{ background: "#1c1c1f", borderRadius: 6, height: 10, overflow: "hidden" }}><span style={{ display: "block", height: "100%", width: Math.max(3, (f.valor / max) * 100) + "%", background: "#2dd4bf", borderRadius: 6 }} /></span>
          <span style={{ color: "#9a9aa0", fontVariantNumeric: "tabular-nums" }}>{f.valor}{unidad}</span>
        </div>
      ))}
    </div>
  );
}

/** Minutos por semana, de la más vieja a la última (columnas). */
export function Semanas({ semanas }) {
  const max = Math.max(...semanas.map((s) => s.min), 1);
  const resumen = semanas.map((s) => s.min + " min").join(", ");
  return (
    <div role="img" aria-label={"Minutos por semana, de la más vieja a la última: " + resumen} className="semanas-est"
      style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 96, fontFamily: UI_FONT }}>
      {semanas.map((s, i) => (
        <div key={s.desde} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", height: "100%", gap: 3 }}>
          <span style={{ fontSize: 10, color: "#8a8a90", fontVariantNumeric: "tabular-nums" }}>{s.min ? Math.round(s.min) : ""}</span>
          <span style={{ width: "100%", height: Math.max(2, (s.min / max) * 62), borderRadius: 4, background: i === semanas.length - 1 ? "#2dd4bf" : "#2a6f68" }} />
          <span style={{ fontSize: 9.5, color: "#6a6a70" }}>{i === semanas.length - 1 ? "ahora" : "-" + (semanas.length - 1 - i)}</span>
        </div>
      ))}
    </div>
  );
}
