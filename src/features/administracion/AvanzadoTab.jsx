// AvanzadoTab-1 (6-dic-2026) — «Avanzado» del administrador: lo técnico, junto y aparte de la práctica.
// Hoy es un índice de lo que ya existe (no copia nada): cada renglón lleva a su pestaña. Lo que Mariano sacó del Bandoneón el
// 27 y 28-nov (Mapa de alturas, Valores por defecto, interruptor «Sonido») NO está: si hay que devolverlo, es la pregunta C4 del panel,
// y su lugar es éste. Plan: PROPUESTA-ALUMNO-ADMIN.md.
import { UI_FONT } from "../../shared/ui/tema.js";

const ITEMS = [
  { tab: "ejecucion", icono: "▣", titulo: "Ejecución", texto: "Medidas reales de los agujeros, tamaño real y ajustes del teclado." },
  { tab: "bandoneon", icono: "♬", titulo: "Bandoneón (editor)", texto: "✏️ Editar los botones y ↑ CSV, además del teclado completo." },
  { tab: "cancion", icono: "♫", titulo: "Canciones · retraso del aparato", texto: "«Ajustar el retraso» y la velocidad; las canciones cargadas." },
  { tab: "guiada", icono: "◉", titulo: "Práctica guiada · series", texto: "Los ejercicios y sus ajustes tal como los ve un alumno." },
  { tab: "organizador", icono: "📚", titulo: "Manual completo", texto: "El Manual de teoría musical a través del color, entero (al pie del Organizador)." },
];

export function AvanzadoTab({ irA }) {
  return (
    <div className="stagger" style={{ fontFamily: UI_FONT }}>
      <h2 style={{ fontFamily: "'Inter',system-ui,sans-serif", fontSize: 24, fontWeight: 750, letterSpacing: "-0.02em", color: "#f0f0f2", margin: "4px 0 4px" }}>Avanzado</h2>
      <p style={{ fontSize: 12.5, color: "#8a8a90", margin: "0 0 14px" }}>Lo técnico, sólo para el administrador. Los alumnos no lo ven.</p>
      <div style={{ display: "grid", gap: 0, border: "1px solid #2a2a2e", borderRadius: 14, overflow: "hidden" }}>
        {ITEMS.map((it, i) => (
          <button key={it.tab} className="item-avanzado" onClick={() => irA(it.tab)}
            style={{ textAlign: "left", display: "flex", gap: 12, alignItems: "center", background: "#101012", border: "none", borderTop: i ? "1px solid #1f1f22" : "none", padding: "14px 16px", color: "#ececec", cursor: "pointer" }}>
            <span style={{ fontSize: 20, width: 26, textAlign: "center" }}>{it.icono}</span>
            <span style={{ flex: 1 }}><span style={{ display: "block", fontSize: 14.5, fontWeight: 600 }}>{it.titulo}</span><span style={{ display: "block", fontSize: 12, color: "#8a8a90", marginTop: 2 }}>{it.texto}</span></span>
            <span style={{ color: "#6a6a70" }}>›</span>
          </button>
        ))}
      </div>
    </div>
  );
}
