// ManualTab-2 (26-dic-2026, Mauro: «un breve manual… cómo se pretende que funcione cada parte de la aplicación y cómo se gestionan los alumnos»): Administración → Manual. Se lee por partes (cada una se
// abre sola) y cada parte lleva a donde se hace. El texto: shared/manual.js; qué hace cada pantalla: shared/explicaciones.js, el mismo de la «i».
import { UI_FONT, TONO } from "../../shared/ui/tema.js";
import { GRUPOS, PESTANAS } from "../../shared/catalogo.js";
import { EXPLICACIONES } from "../../shared/explicaciones.js";
import { MANUAL, QUIEN } from "../../shared/manual.js";
import { InstalarManual } from "./InstalarManual.jsx";

const letra = { fontSize: 15, lineHeight: 1.55, color: "#d0d0d6", margin: "0 0 10px" };
const celda = { padding: "9px 8px 9px 0", borderTop: `1px solid ${TONO.linea}`, fontSize: 14, textAlign: "left", verticalAlign: "top", lineHeight: 1.4 };

function Parte({ id, titulo, abierta = false, children }) {
  return (
    <details data-manual={id} open={abierta} style={{ background: TONO.carta, border: `1px solid ${TONO.linea}`, borderRadius: 14, padding: "0 16px", marginBottom: 10 }}>
      <summary style={{ cursor: "pointer", fontSize: 16.5, fontWeight: 700, padding: "15px 0", color: TONO.texto }}>{titulo}</summary>
      <div style={{ paddingBottom: 14 }}>{children}</div>
    </details>
  );
}

export function ManualTab({ irA }) {
  return (
    <div data-manual-todo style={{ fontFamily: UI_FONT, color: TONO.texto, maxWidth: 720 }}>
      <h2 style={{ fontSize: 24, fontWeight: 750, letterSpacing: "-0.02em", margin: "4px 0 4px" }}>Manual</h2>
      <p style={{ ...letra, fontSize: 14, color: TONO.suave, marginBottom: 16 }}>Cómo se maneja BandoMaps. Tocá un título para abrirlo.</p>
      {MANUAL.map((m, k) => (
        <Parte key={m.id} id={m.id} titulo={m.titulo} abierta={!k}>
          {m.parrafos && m.parrafos.map((p) => <p key={p} style={letra}>{p}</p>)}
          {m.pasos && <ol style={{ listStyle: "decimal", margin: 0, paddingLeft: 22 }}>{m.pasos.map((p) => <li key={p} style={{ ...letra, paddingLeft: 4 }}>{p}</li>)}</ol>}
          {m.instalar && <InstalarManual />}
          {m.ir && <button data-manual-ir={m.ir[0]} onClick={() => irA(m.ir[0])} style={{ fontFamily: UI_FONT, fontSize: 14, fontWeight: 650, minHeight: 44, padding: "9px 16px", borderRadius: 11, border: `1px solid ${TONO.linea}`, background: "transparent", color: TONO.texto, cursor: "pointer" }}>{m.ir[1]}</button>}
        </Parte>
      ))}
      <Parte id="quien" titulo="Quién puede hacer qué">
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr>{["", "Administrador", "Profesor"].map((t, i) => <th key={i} scope="col" style={{ ...celda, borderTop: 0, fontWeight: 650, color: TONO.suave }}>{t}</th>)}</tr></thead>
          <tbody>{QUIEN.map(([que, a, p]) => <tr key={que}><th scope="row" style={{ ...celda, fontWeight: 500 }}>{que}</th><td style={celda}>{a}</td><td style={{ ...celda, color: p === "No" ? TONO.suave : TONO.texto }}>{p}</td></tr>)}</tbody>
        </table>
      </Parte>
      <Parte id="partes" titulo="Para qué sirve cada parte de la app">
        {GRUPOS.map((g) => (
          <section key={g.id} style={{ marginBottom: 14 }}>
            <h3 style={{ fontSize: 14.5, fontWeight: 700, margin: "6px 0 8px", color: g.color }}>{g.titulo}</h3>
            {g.tabs.map((id) => <p key={id} data-manual-parte={id} style={{ ...letra, fontSize: 14.5 }}><b style={{ color: TONO.texto }}>{PESTANAS[id].label}</b><br /><span>{EXPLICACIONES[id].que}</span> <span style={{ color: TONO.suave }}>{EXPLICACIONES[id].como}</span></p>)}
          </section>
        ))}
      </Parte>
      <p style={{ ...letra, fontSize: 14, color: TONO.suave, marginTop: 16 }}>¿Falta algo o no quedó claro? Dejalo en Mensajes, «Programación».</p>
    </div>
  );
}
