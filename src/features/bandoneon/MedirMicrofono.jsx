// latencia-1 (14-dic-2026, Mauro: «¿es posible aumentar de forma significativa la velocidad de reacción de la escucha del micrófono…?»): la pantalla que MIDE, en este
// aparato, cuánto tarda el micrófono en llegar a la app y cuánto tarda la app en reconocer la nota (la cuenta vive en shared/audio/latencia.js). Suenan pitidos y notas
// del bandoneón por el parlante; nada se graba. Con la entrada estimada, «Descontarlo en Ritmo» la guarda en el aparato (`microMs` de CLAVES.cancion) y la escucha
// de Canciones la resta además de lo que tarda reconocer, para que una nota tocada a tiempo no salga tarde.
import { useRef, useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { medirLatencia, resumen, textoResumen } from "../../shared/audio/latencia.js";

const aparato = () => { const u = navigator.userAgent || ""; return /iPad|Macintosh.*Mobile|Macintosh.*Safari/.test(u) && navigator.maxTouchPoints > 1 ? "iPad" : /iPhone/.test(u) ? "iPhone" : /Android/.test(u) ? "Android" : "computadora"; };

export function MedirMicrofono({ actual = 0, onUsar, onCerrar, estilo }) {
  const [paso, setPaso] = useState("antes"), [avance, setAvance] = useState(""), [res, setRes] = useState(null), [error, setError] = useState(""), [copiado, setCopiado] = useState(false);
  const corta = useRef(false);
  const empezar = async () => {
    corta.current = false; setPaso("midiendo"); setError(""); setRes(null); setCopiado(false);
    try {
      const m = await medirLatencia({ alAvance: setAvance, cancelado: () => corta.current });
      if (corta.current) return;
      setRes({ ...resumen(m), sinMuestra: m.sinMuestra }); setPaso("listo");
    } catch (e) { if (!corta.current) { setError("No se pudo medir: " + ((e && e.message) || "no hay permiso para el micrófono")); setPaso("antes"); } }
  };
  const cerrar = () => { corta.current = true; onCerrar(); };
  const copiar = async () => { try { await navigator.clipboard.writeText(textoResumen(res, aparato())); setCopiado(true); } catch (e) { setCopiado(false); } };
  const ms = (x) => (x === null ? "—" : `${x} ms`);
  const fila = (t, v, d) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "7px 0", borderTop: "1px solid #232326" }}>
      <span style={{ textAlign: "left" }}>{t}{d && <span style={{ display: "block", fontSize: 11.5, color: "#8a8a90" }}>{d}</span>}</span><b style={{ whiteSpace: "nowrap" }}>{v}</b>
    </div>);
  const claro = { ...estilo.boton, background: "#ececec", color: "#101012" };
  return (
    <div role="dialog" aria-label="Medir el retraso del micrófono" data-medir-micro="" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", zIndex: 12, boxSizing: "border-box", width: 420,
      maxWidth: "calc(100vw - 32px)", maxHeight: "calc(100% - 24px)", overflowY: "auto", background: "#101012", border: "1px solid #2a2a2e", borderRadius: 18, padding: 18, boxShadow: "0 22px 50px rgba(0,0,0,.8)", fontFamily: UI_FONT, color: "#e6e6ea" }}>
      <p style={{ ...estilo.etq, margin: "0 0 6px" }}>Medir el retraso del micrófono</p>
      {paso === "antes" && <>
        <p style={{ fontSize: 13.5, color: "#b8b8be", margin: "0 0 12px", lineHeight: 1.5 }}>Subí el volumen, apoyá el aparato quieto y hacé silencio: van a sonar 6 pitidos y 4 notas de bandoneón (unos 15 segundos). Sin auriculares: el micrófono tiene que oír el parlante. No se graba nada.</p>
        {error && <p role="alert" style={{ fontSize: 13, color: "#ff8a80", margin: "0 0 12px" }}>{error}</p>}
        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
          <button data-medir-empezar="" onClick={empezar} style={claro}>Empezar</button>
          <button onClick={cerrar} style={estilo.boton}>Cerrar</button>
        </div>
      </>}
      {paso === "midiendo" && <>
        <p role="status" style={{ fontSize: 16, margin: "14px 0", textAlign: "center" }}>{avance || "Abriendo el micrófono…"}</p>
        <div style={{ display: "flex", justifyContent: "center" }}><button onClick={() => { corta.current = true; setPaso("antes"); }} style={estilo.boton}>Cancelar</button></div>
      </>}
      {paso === "listo" && res && <>
        <div style={{ fontSize: 14 }}>
          {fila("Ida y vuelta", ms(res.idaMs), `del parlante al micrófono (${res.oyo.pitidos} de 6 pitidos)`)}
          {fila("Salida", ms(res.salidaMs), res.salidaMs === null ? "este navegador no la informa" : "la que informa el navegador")}
          {fila("Entrada del micrófono", ms(res.entradaMs), res.informadaMs !== null ? `el micrófono dice ${res.informadaMs} ms` : "ida y vuelta menos la salida")}
          {fila("Reconocer la nota", ms(res.reconocerMs), res.sinMuestra ? "no se pudo bajar la nota de prueba" : `escucha rápida (${res.oyo.notas} de 4 notas)`)}
          {fila("Total con tu bandoneón", res.totalMs === null ? "—" : (res.totalEsTope ? "≤ " : "") + res.totalMs + " ms", "entrada + reconocer")}
        </div>
        {(res.idaMs === null || res.reconocerMs === null) && <p style={{ fontSize: 12.5, color: "#ffcc80", margin: "10px 0 0" }}>No alcanzó para todo: subí el volumen, alejá ruidos y probá de nuevo.</p>}
        <p style={{ fontSize: 12, color: "#9a9aa0", margin: "10px 0 12px", lineHeight: 1.5 }}>Ahora en Ritmo se descuentan {actual} ms por el micrófono. {res.entradaMs !== null ? `Con «Descontarlo» pasan a ser ${res.entradaMs} ms.` : ""}</p>
        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
          {res.entradaMs !== null && <button data-medir-usar="" onClick={() => onUsar(res.entradaMs)} style={claro}>Descontarlo en Ritmo</button>}
          <button onClick={copiar} style={estilo.boton}>{copiado ? "✓ Copiado" : "Copiar el resultado"}</button>
          <button onClick={empezar} style={estilo.boton}>Medir de nuevo</button>
          <button onClick={cerrar} style={estilo.boton}>Cerrar</button>
        </div>
      </>}
    </div>
  );
}
