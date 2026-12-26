// Visita-1 (26-dic-2026): lo que cambia en la app para quien todavía no es alumno. `recorre`: "visita" (prueba sin cuenta; nada sale del aparato) o "pendiente" (ya pidió ser alumno y espera).
// `Invitacion`: la tarjeta del inicio, con el pedido o la charla. `CuentaVisita`: el botón redondo de arriba a la derecha. Quién es quién lo decide public/cuenta/puerta.js.
import { useState } from "react";
import { UI_FONT, TONO } from "../../shared/ui/tema.js";
import { Idioma } from "../../shared/ui/Idioma.jsx";

export const PEDIR = "/registro.html?rol=alumno";
const enlace = (lleno) => ({ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 44, padding: "0 18px", borderRadius: 11, fontFamily: UI_FONT, fontSize: 14.5, fontWeight: 700, textDecoration: "none", cursor: "pointer", border: `1px solid ${lleno ? TONO.texto : TONO.linea}`, background: lleno ? TONO.texto : "transparent", color: lleno ? "#0b0b0c" : TONO.texto, boxSizing: "border-box" });

/** Con qué nivel lo mira: cambia los ejercicios que se ofrecen. Vive en el aparato. */
function Niveles({ visita }) {
  if (!visita || !visita.niveles.length) return null;
  return (
    <div data-visita-niveles role="group" aria-label="Con qué nivel mirarlo" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {visita.niveles.map((n) => (
        <button key={n.id} type="button" data-visita-nivel={n.id} aria-pressed={visita.nivel === n.id} onClick={() => visita.elegir(n.id)}
          style={{ fontFamily: UI_FONT, fontSize: 13, fontWeight: 600, minHeight: 40, padding: "0 13px", borderRadius: 10, cursor: "pointer", border: `1px solid ${visita.nivel === n.id ? TONO.acento : TONO.linea}`, background: "transparent", color: visita.nivel === n.id ? TONO.acento : TONO.suave }}>{n.etiqueta}</button>
      ))}
    </div>
  );
}

export function Invitacion({ visita, charla, escribir }) {
  const espera = visita.recorre === "pendiente";
  return (
    <section data-invitacion={visita.recorre} style={{ marginTop: 30, paddingTop: 20, borderTop: `1px solid ${TONO.linea}`, fontFamily: UI_FONT }}>
      <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: TONO.texto }}>{espera ? "Recibimos tu pedido" : "¿Querés aprender con un profesor?"}</h2>
      <p style={{ margin: "5px 0 14px", fontSize: 14, lineHeight: 1.5, color: TONO.suave }}>{espera
        ? "Un administrador lo va a aprobar y te va a asignar un profesor. Mientras tanto, seguí probando."
        : "Pedí ser alumno: se guarda tu avance, tu profesor te deja ejercicios y podés escribirle."}</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 20 }}>
        {!espera && <a data-pedir-alumno href={PEDIR} style={enlace(true)}>Pedir ser alumno</a>}
        {espera && charla && <button type="button" data-escribir-admin onClick={escribir} style={enlace(true)}>Escribirnos</button>}
      </div>
      <p style={{ margin: "0 0 8px", fontSize: 13, color: TONO.tenue }}>Mirá los ejercicios de cada nivel:</p>
      <Niveles visita={visita} />
    </section>
  );
}

export function CuentaVisita({ recorre, entrar, salir }) {
  const [abierta, setAbierta] = useState(false), espera = recorre === "pendiente";
  return (
    <div data-cuenta-visita style={{ position: "fixed", right: 12, top: "calc(8px + env(safe-area-inset-top,0px))", zIndex: 60, fontFamily: UI_FONT }}>
      <button type="button" aria-expanded={abierta} aria-label="Tu cuenta" onClick={() => setAbierta((x) => !x)}
        style={{ width: 36, height: 36, borderRadius: "50%", border: "1px solid #2a2a2e", background: abierta ? "#ececec" : "#1b1b1e", color: abierta ? "#0b0b0c" : "#ececec", fontSize: 15, cursor: "pointer" }}>☺</button>
      {abierta && (
        <div role="dialog" aria-label="Tu cuenta" style={{ position: "absolute", right: 0, top: 44, width: 262, boxSizing: "border-box", background: "#131315", border: "1px solid #2a2a2e", borderRadius: 16, padding: 16, boxShadow: "0 12px 32px rgba(0,0,0,.6)", fontSize: 13, color: "#ececec", display: "grid", gap: 12 }}>
          <b style={{ fontSize: 15 }}>{espera ? "Tu pedido espera aprobación" : "Estás probando sin cuenta"}</b>
          {!espera && <span style={{ color: TONO.suave, lineHeight: 1.45 }}>Lo que hacés queda sólo en este aparato.</span>}
          <Idioma />
          {!espera && <a href={PEDIR} style={enlace(true)}>Pedir ser alumno</a>}
          {!espera && <button type="button" data-visita-entrar onClick={entrar} style={enlace(false)}>Ya tengo cuenta</button>}
          <button type="button" data-visita-salir onClick={salir} style={enlace(false)}>Salir</button>
          <a href="/privacidad.html" style={{ color: TONO.suave }}>Qué datos se guardan</a>
          <a href="/condiciones.html" style={{ color: TONO.suave }}>Condiciones de uso</a>
        </div>
      )}
    </div>
  );
}
