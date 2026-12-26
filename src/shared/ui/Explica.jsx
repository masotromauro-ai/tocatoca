// Explica-1 (26-dic-2026, Mauro: «una explicación corta que se abra con un pequeño indicador al lado de los botones»): la «i» chica que va AL LADO de un botón (nunca adentro:
// un botón no puede llevar otro) y, al tocarla, una tarjeta con dos frases de shared/explicaciones.js. Se cierra tocando afuera, con ✕ o con Escape, y el foco vuelve a la «i».
// Con el dedo no existe «pasar por arriba»: por eso es un toque. El círculo se ve de 20 px y se toca en 40.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { UI_FONT, TONO } from "./tema.js";
import { EXPLICACIONES } from "../explicaciones.js";
import { PESTANAS } from "../catalogo.js";

/** `id`: la sección. `titulo`: cómo se llama el botón, si no es el nombre de la pestaña. `abrir`: si viene, la tarjeta ofrece ir. `color`: el de la «i». */
export function Explica({ id, titulo = "", abrir = null, color = TONO.suave, style = {} }) {
  const [ver, setVer] = useState(false), boton = useRef(null), x = EXPLICACIONES[id];
  if (!x) return null;
  const nombre = titulo || (PESTANAS[id] || {}).label || "";
  const cerrar = () => { setVer(false); if (boton.current) boton.current.focus(); };
  return (<>
    <button ref={boton} type="button" data-explica={id} aria-label="Qué es" aria-haspopup="dialog" aria-expanded={ver} onClick={(e) => { e.stopPropagation(); setVer(true); }}
      style={{ width: 40, height: 40, padding: 0, border: 0, background: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, ...style }}>
      <span aria-hidden data-no-traducir style={{ width: 20, height: 20, borderRadius: "50%", border: `1.5px solid ${color}`, color, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Georgia,serif", fontStyle: "italic", fontWeight: 700, fontSize: 13, lineHeight: 1 }}>i</span>
    </button>
    {ver && createPortal(<Tarjeta nombre={nombre} x={x} cerrar={cerrar} abrir={abrir ? () => { setVer(false); abrir(); } : null} />, document.body)}
  </>);
}

function Tarjeta({ nombre, x, cerrar, abrir }) {
  const caja = useRef(null);
  useEffect(() => {
    if (caja.current) caja.current.focus();
    const t = (e) => { if (e.key === "Escape") cerrar(); };
    window.addEventListener("keydown", t); return () => window.removeEventListener("keydown", t);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const p = { margin: 0, fontSize: 15.5, lineHeight: 1.5 };
  return (
    <div data-explica-fondo onClick={cerrar} style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,.6)", display: "flex", alignItems: "center", justifyContent: "center", padding: 18, fontFamily: UI_FONT }}>
      <div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-label={nombre} data-explica-tarjeta onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: 380, background: TONO.carta, border: `1px solid ${TONO.linea}`, borderRadius: 18, padding: "10px 10px 20px 20px", color: TONO.texto, outline: "none", boxShadow: "0 16px 40px rgba(0,0,0,.6)" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <b style={{ flex: 1, fontSize: 18 }}>{nombre}</b>
          <button type="button" aria-label="Cerrar" onClick={cerrar} style={{ width: 44, height: 44, background: "none", border: 0, color: TONO.suave, fontSize: 17, cursor: "pointer" }}>✕</button>
        </div>
        <div style={{ paddingRight: 10, display: "grid", gap: 12 }}>
          <p style={p}>{x.que}</p>
          <p style={{ ...p, color: TONO.suave }}><b style={{ color: TONO.texto }}>Para empezar:</b> <span>{x.como}</span></p>
          {abrir && <button type="button" data-explica-abrir onClick={abrir} style={{ justifySelf: "start", minHeight: 44, padding: "0 18px", borderRadius: 11, border: 0, background: TONO.acento, color: "#04211c", fontFamily: UI_FONT, fontSize: 15, fontWeight: 700, cursor: "pointer" }}>Abrir</button>}
        </div>
      </div>
    </div>
  );
}
