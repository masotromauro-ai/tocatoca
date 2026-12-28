// QuienToca-2 (28-dic-2026): en una cuenta de varias personas, antes de la app: ¿quién toca? (lo muestra Puerta.jsx; la app se monta para esa persona). Y en el inicio, si además tiene el Acordeón, con qué instrumento.
import { UI_FONT, TONO } from "../../shared/ui/tema.js";

const grande = { display: "flex", alignItems: "center", justifyContent: "center", gap: 14, width: "100%", minHeight: 112, borderRadius: 24, border: `1px solid ${TONO.linea}`, background: TONO.carta, color: TONO.texto, fontFamily: UI_FONT, fontSize: 27, fontWeight: 750, cursor: "pointer" };
const chico = { fontFamily: UI_FONT, fontSize: 14, minHeight: 44, padding: "0 16px", borderRadius: 12, border: `1px solid ${TONO.linea}`, background: "transparent", color: "#d0d0d6", cursor: "pointer" };
const titulo = { fontSize: 26, fontWeight: 750, color: TONO.texto, margin: "0 0 18px" }, columna = { fontFamily: UI_FONT, maxWidth: 520, marginInline: "auto", paddingTop: "min(6vh,48px)" }, pie = { textAlign: "center", margin: "26px 0 0" };

export function QuienToca({ grupo, elegir, administrar }) {
  const alto = grupo.length > 3 ? { ...grande, minHeight: 84 } : grande;
  return (
    <div style={{ minHeight: "100dvh", background: "#0a0a0b", padding: "calc(56px + env(safe-area-inset-top,0px)) 16px 32px", boxSizing: "border-box" }}>
      <div data-quien-toca className="stagger" style={{ ...columna, paddingTop: 0 }}>
        <h2 style={titulo}>¿Quién toca?</h2>
        <div style={{ display: "grid", gap: 12 }}>{grupo.map((p) => <button key={p.id} className="inicio-tarjeta" data-persona={p.id} onClick={() => elegir(p.id)} style={alto}><span data-nombre>{p.nombre}</span></button>)}</div>
        <p style={pie}><button data-abre-integrantes onClick={administrar} style={chico}>Administrar integrantes</button></p>
      </div>
    </div>
  );
}
export function QueInstrumento({ nombre, acordeon, bandoneon, otra }) {
  return (
    <div data-que-instrumento className="stagger" style={columna}>
      <p style={{ margin: "0 0 4px", fontSize: 15, color: TONO.suave }}>Hola, <span data-nombre>{nombre}</span></p>
      <h2 style={titulo}>¿Qué instrumento vas a tocar?</h2>
      <div style={{ display: "grid", gap: 12 }}>
        <button className="inicio-tarjeta" data-instrumento="acordeon" onClick={acordeon} style={grande}><span aria-hidden>🪗</span><span>Acordeón</span></button>
        <button className="inicio-tarjeta" data-instrumento="bandoneon" onClick={bandoneon} style={grande}><img src="/fuelle-96.png" alt="" width="42" height="42" /><span>Bandoneón</span></button>
      </div>
      <p style={pie}><button data-otra-persona onClick={otra} style={chico}>Toca otra persona</button></p>
    </div>
  );
}
/** Al pie del inicio, en una cuenta de varias personas. */
export const CambiarToca = ({ otra, instrumento }) => (
  <p style={{ textAlign: "center", margin: "22px 0 0", display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
    <button data-otra-persona onClick={otra} style={chico}>Toca otra persona</button>
    {instrumento && <button data-cambiar-instrumento onClick={instrumento} style={chico}>Cambiar de instrumento</button>}
  </p>
);
