// habUi-2 (10-dic-2026: el interruptor y la lista de herramientas, para Niveles y Profesores) · habUi-1 (6-dic-2026) — piezas visuales compartidas por las pantallas de habilitaciones (estilo de la app; nada de lógica).
import { UI_FONT, TONO, COLOR_ROL } from "../../shared/ui/tema.js";
export const F = UI_FONT;
export const tarjeta = { background: "#131315", border: "1px solid #2a2a2e", borderRadius: 14, padding: "14px 14px", color: "#ececec", fontFamily: UI_FONT };
export const boton = (tipo) => ({ fontFamily: UI_FONT, fontSize: 12.5, fontWeight: 700, padding: "8px 14px", borderRadius: 10, cursor: "pointer",
  border: `1px solid ${tipo === "ok" ? "#2dd4bf" : tipo === "mal" ? "#6b3b37" : "#2a2a2e"}`,
  background: tipo === "ok" ? "#2dd4bf" : "transparent", color: tipo === "ok" ? "#0a0a0b" : tipo === "mal" ? "#e08a84" : "#cfcfd4" });
/** Con quién comparte la cuenta un integrante (public/cuenta/integrantes.js), o nada. */
export const ConQuien = ({ p }) => (p.con && p.con.length ? <span data-con><span>En la misma cuenta:</span> <span data-nombre>{p.con.join(", ")}</span></span> : null);
export const nombreDe = (p) => (p && (p.nombre || (p.mail || "").split("@")[0])) || "—";
export const Titulo = ({ children, sub }) => (
  <div style={{ margin: "4px 0 14px" }}>
    <h2 style={{ fontFamily: "'Inter',system-ui,sans-serif", fontSize: 24, fontWeight: 750, letterSpacing: "-0.02em", color: TONO.texto, margin: 0 }}>{children}</h2>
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

/** Un interruptor de herramienta o de serie (el mismo dibujo que en la ficha del alumno). */
export function Interruptor({ on, onClick, titulo, texto, sangria, etiqueta, clase = "interruptor" }) {
  return (
    <button role="switch" aria-checked={on} aria-label={etiqueta || titulo} className={clase} onClick={onClick}
      style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left", background: "transparent", border: "none", borderTop: "1px solid #1f1f22", padding: sangria ? "7px 2px 7px 28px" : "10px 2px", color: "#ececec", cursor: "pointer", fontFamily: F }}>
      <span style={{ width: 38, height: 22, borderRadius: 11, background: on ? "#2dd4bf" : "#2a2a2e", position: "relative", flexShrink: 0 }}>
        <span style={{ position: "absolute", top: 3, left: on ? 19 : 3, width: 16, height: 16, borderRadius: "50%", background: on ? "#0a0a0b" : "#8a8a90" }} />
      </span>
      <span><span style={{ fontSize: sangria ? 13 : 14, fontWeight: 600 }}>{titulo}</span>{texto && <span style={{ display: "block", fontSize: 11.5, color: "#8a8a90" }}>{texto}</span>}</span>
    </button>
  );
}
/** Las herramientas con los seis modos del Entrenador debajo. */
export const listaHerramientas = (H) => H.CATALOGO.flatMap((c) => c.id === "entrenador" ? [c, ...H.MODOS_ENTRENADOR.map((m) => ({ id: H.idModo(m.id), etiqueta: m.etiqueta, texto: m.texto, modo: true }))] : [c]);

/** La inicial de una persona, con el color de su papel (alumno, profesor, administrador): se distinguen de un vistazo. */
export function Cara({ nombre, rol = "alumno", grande = false }) {
  const c = COLOR_ROL[rol] || COLOR_ROL.alumno, t = grande ? 52 : 40;
  return <span aria-hidden="true" data-no-traducir style={{ width: t, height: t, borderRadius: rol === "alumno" ? "50%" : 13, background: c + "22", color: c, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: UI_FONT, fontSize: grande ? 21 : 16, fontWeight: 700, flexShrink: 0 }}>{String(nombre || "?").trim().charAt(0).toUpperCase()}</span>;
}
/** Solapas: opciones = [[id, rótulo, hay algo nuevo]]. */
export function Segmentos({ valor, elegir, opciones }) {
  return (
    <div style={{ display: "flex", gap: 4, marginBottom: 16, borderBottom: `1px solid ${TONO.linea}`, overflowX: "auto" }}>
      {opciones.map(([id, rot, nuevo]) => (
        <button key={id} data-solapa={id} aria-pressed={valor === id} onClick={() => elegir(id)}
          style={{ fontFamily: UI_FONT, fontSize: 14, fontWeight: 650, padding: "10px 12px", minHeight: 42, background: "transparent", border: 0, borderBottom: `2px solid ${valor === id ? TONO.acento : "transparent"}`, color: valor === id ? TONO.texto : TONO.suave, cursor: "pointer", whiteSpace: "nowrap" }}>
          {rot}{nuevo ? <span role="img" aria-label="hay algo nuevo" style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: TONO.aviso, marginLeft: 7, verticalAlign: "middle" }} /> : null}</button>
      ))}
    </div>
  );
}
