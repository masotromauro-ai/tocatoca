// QuienToca-1 (28-dic-2026): el inicio de una cuenta compartida. Dos preguntas con botones grandes: quién toca y con qué instrumento. Los ve sólo esa cuenta (shared/compartida.js).
import { UI_FONT, TONO } from "../../shared/ui/tema.js";

const grande = { display: "flex", alignItems: "center", justifyContent: "center", gap: 14, width: "100%", minHeight: 112, borderRadius: 24, border: `1px solid ${TONO.linea}`, background: TONO.carta, color: TONO.texto, fontFamily: UI_FONT, fontSize: 27, fontWeight: 750, cursor: "pointer" };
const chico = { fontFamily: UI_FONT, fontSize: 14, minHeight: 44, padding: "0 16px", borderRadius: 12, border: `1px solid ${TONO.linea}`, background: "transparent", color: "#d0d0d6", cursor: "pointer" };

export function QuienToca({ toca, acordeon, bandoneon }) {
  const { personas, persona, elegir } = toca;
  return (
    <div data-quien-toca className="stagger" style={{ fontFamily: UI_FONT, maxWidth: 520, margin: "0 auto", paddingTop: "min(6vh,48px)" }}>
      {!persona ? <>
        <h2 style={{ fontSize: 26, fontWeight: 750, color: TONO.texto, margin: "0 0 18px" }}>¿Quién toca?</h2>
        <div style={{ display: "grid", gap: 12 }}>{personas.map((p) => <button key={p.id} className="inicio-tarjeta" data-persona={p.id} onClick={() => elegir(p.id)} style={grande}><span data-nombre>{p.nombre}</span></button>)}</div>
      </> : <>
        <p style={{ margin: "0 0 4px", fontSize: 15, color: TONO.suave }}>Hola, <span data-nombre>{persona.nombre}</span></p>
        <h2 style={{ fontSize: 26, fontWeight: 750, color: TONO.texto, margin: "0 0 18px" }}>¿Qué instrumento vas a tocar?</h2>
        <div style={{ display: "grid", gap: 12 }}>
          {acordeon && <button className="inicio-tarjeta" data-instrumento="acordeon" onClick={acordeon} style={grande}><span aria-hidden>🪗</span><span>Acordeón</span></button>}
          <button className="inicio-tarjeta" data-instrumento="bandoneon" onClick={bandoneon} style={grande}><img src="/fuelle-96.png" alt="" width="42" height="42" /><span>Bandoneón</span></button>
        </div>
        <p style={{ textAlign: "center", margin: "26px 0 0" }}><button data-otra-persona onClick={() => elegir("")} style={chico}>Toca otra persona</button></p>
      </>}
    </div>
  );
}
/** Al pie del inicio de siempre, cuando ya se eligió bandoneón. */
export const CambiarToca = ({ toca }) => <p style={{ textAlign: "center", margin: "22px 0 0" }}><button data-cambiar-toca onClick={() => toca.conInstrumento("")} style={chico}>Cambiar de persona o de instrumento</button></p>;
