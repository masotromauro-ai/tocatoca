// Franja-1 (6-dic-2026) — la franja de rol de arriba: dice quién está mirando (Profesor / Administrador) y ofrece sus salas.
// El alumno no la ve. No decide a dónde va cada sala: lo dice shared/roles.js y lo ejecuta App.jsx (`irASala`).
import { UI_FONT } from "../../shared/ui/tema.js";

export function Franja({ franja, salas, defs, sala, irASala, acciones }) {
  if (!franja || !salas.length) return null;
  return (
    <div role="navigation" aria-label={"Salas de " + franja.rotulo} className="franja-rol"
      style={{ background: franja.fondo, borderBottom: `1px solid ${franja.linea}`, padding: "6px 12px", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", fontFamily: UI_FONT }}>
      <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase", color: franja.color, marginRight: 6 }}>{franja.rotulo}</span>
      {salas.map((id) => {
        const on = sala === id, d = defs[id];
        return (
          <button key={id} onClick={() => irASala(id)} aria-current={on ? "page" : undefined}
            style={{ fontSize: 12, fontWeight: 600, padding: "5px 11px", borderRadius: 999, cursor: "pointer",
              border: `1px solid ${on ? franja.color : franja.linea}`, background: on ? franja.color : "transparent", color: on ? "#0a0a0b" : franja.color }}>
            <span style={{ opacity: .8, marginRight: 5 }}>{d.icono}</span>{d.etiqueta}
          </button>
        );
      })}
      {acciones && <span style={{ marginLeft: "auto", display: "flex", gap: 6 }}>{acciones}</span>}
    </div>
  );
}
