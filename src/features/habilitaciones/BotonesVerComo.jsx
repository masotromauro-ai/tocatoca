// BotonesVerComo-2 (10-dic-2026: por nivel) · BotonesVerComo-1 (6-dic-2026) — los botones del administrador para mirar el sitio como lo ve un alumno o un profesor (y arreglar lo que falte).
// `grande` los hace bien visibles (arriba de Administración); si no, van chicos en la franja. Es una vista previa: no cambia nada en la base.
import { UI_FONT } from "../../shared/ui/tema.js";

export function BotonesVerComo({ alumno, profesor, grande }) {
  const est = grande
    ? { fontFamily: UI_FONT, fontSize: 15, fontWeight: 700, padding: "16px 20px", borderRadius: 14, cursor: "pointer", border: "1px solid #26262a", background: "transparent", color: "#f0f0f2", flex: "1 1 220px", textAlign: "left" }
    : { fontFamily: UI_FONT, fontSize: 12, fontWeight: 700, padding: "5px 11px", borderRadius: 999, cursor: "pointer", border: "1px solid #f2d77a", background: "transparent", color: "#f2d77a" };
  const b = (id, rot, sub, f) => (
    <button key={id} className={"ver-como-" + id} onClick={f} style={est}>
      {rot}{grande && <span style={{ display: "block", fontSize: 12, fontWeight: 500, color: "#9c9ca3", marginTop: 3 }}>{sub}</span>}
    </button>
  );
  return (
    <div style={{ display: grande ? "flex" : "contents", gap: 10, flexWrap: "wrap" }}>
      {b("rol-alumno", "Ver el sitio como alumno", "De cada nivel: Principiante, Intermedio o Avanzado (lo elegís arriba).", alumno)}
      {b("rol-profesor", "Ver el sitio como profesor", "Con sus alumnos y sus mensajes. Es una vista previa: no se guarda nada.", profesor)}
    </div>
  );
}
