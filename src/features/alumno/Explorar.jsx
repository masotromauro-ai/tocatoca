// Explorar-2 (26-dic-2026: la «i» que explica cada botón) · Explorar-1 (22-dic-2026, interfaz-1): el botón que abre «esas posibilidades dentro del sitio». Lo que esta persona puede abrir, en los cuatro grupos de
// shared/catalogo.js (primero se toca, después se entiende). A un alumno le dice, en una línea, qué más hay y a quién pedírselo; no son botones: no abren nada.
import { UI_FONT, TONO } from "../../shared/ui/tema.js";
import { PESTANAS } from "../../shared/catalogo.js";
import { Explica } from "../../shared/ui/Explica.jsx";

export function Explorar({ grupos, irA, textos = {}, faltan = [], enDesarrollo = [], escribir = null, pedir = "" }) {
  return (
    <div data-explorar style={{ fontFamily: UI_FONT, maxWidth: 760, margin: "0 auto" }}>
      <h2 style={{ fontSize: 24, fontWeight: 750, letterSpacing: "-0.02em", color: TONO.texto, margin: "0 0 4px" }}>Explorar</h2>
      <p style={{ fontSize: 14, color: TONO.suave, margin: "0 0 8px", lineHeight: 1.5 }}>Todo lo que podés abrir, para ir más allá de la práctica.</p>
      {grupos.map((g) => (
        <section key={g.id} data-grupo={g.id} style={{ marginTop: 24 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: TONO.texto, margin: 0, display: "flex", alignItems: "center", gap: 9 }}><span aria-hidden style={{ width: 8, height: 8, borderRadius: "50%", background: g.color }} />{g.titulo}</h3>
          <p style={{ fontSize: 13, color: TONO.tenue, margin: "2px 0 10px 17px" }}>{g.texto}</p>
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))" }}>
            {g.tabs.map((id) => (
              <div key={id} style={{ position: "relative", display: "flex" }}>
              <button className="inicio-extra" data-ir={id} onClick={() => irA(id)}
                style={{ flex: 1, textAlign: "left", background: TONO.carta, border: `1px solid ${TONO.linea}`, borderRadius: 14, padding: "13px 44px 13px 15px", color: TONO.texto, cursor: "pointer", fontFamily: UI_FONT }}>
                <span style={{ display: "flex", alignItems: "center", fontSize: 15, fontWeight: 650 }}><span>{PESTANAS[id].label}</span>
                  {enDesarrollo.includes(id) && <span role="img" aria-label="en desarrollo" title="En desarrollo" style={{ marginLeft: "auto", width: 6, height: 6, borderRadius: "50%", background: TONO.aviso }} />}</span>
                <span style={{ display: "block", fontSize: 13, color: TONO.suave, lineHeight: 1.4, marginTop: 3 }}>{textos[id] || PESTANAS[id].texto}</span>
              </button>
              <Explica id={id} abrir={() => irA(id)} style={{ position: "absolute", top: 3, right: 3 }} />
              </div>
            ))}
          </div>
        </section>
      ))}
      {faltan.length > 0 && (
        <p data-faltan style={{ fontSize: 13.5, color: TONO.suave, lineHeight: 1.6, margin: "28px 0 0", paddingTop: 16, borderTop: `1px solid ${TONO.linea}` }}>
          <span>Tu profesor puede sumarte más cuando quieras avanzar:</span> {faltan.map((id, i) => <span key={id}><span>{PESTANAS[id].label}</span>{i < faltan.length - 1 ? ", " : "."}</span>)}
          {pedir && <> <a href={pedir} style={{ color: TONO.acento }}>Pedí ser alumno</a></>}
          {escribir && <> <button onClick={escribir} style={{ background: "none", border: 0, padding: 0, color: TONO.acento, font: "inherit", textDecoration: "underline", cursor: "pointer" }}>Pedíselo por mensaje</button></>}
        </p>
      )}
    </div>
  );
}
