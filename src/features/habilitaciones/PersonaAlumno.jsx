// PersonaAlumno-1 (22-dic-2026, interfaz-1): TODO lo de un alumno en una página, con tres solapas: cómo viene (qué proponerle y su avance), la conversación, y las herramientas que
// tiene (FichaAlumno). Antes eso estaba en cuatro pantallas distintas. El administrador además le elige el profesor acá.
import { useEffect, useState } from "react";
import { motivo, niveles } from "../../shared/useHabilitaciones.js";
import { propuestas } from "../../shared/propuestas.js";
import { TONO } from "../../shared/ui/tema.js";
import { FichaAlumno } from "./FichaAlumno.jsx";
import { F, tarjeta, boton, nombreDe, Aviso, Cara, ConQuien, Segmentos } from "./habUi.jsx";

/** Qué conviene proponerle: sale de lo que practicó (56 días) y de su avance en el Acordeón; nada se escribe. */
function Propuestas({ alumno, fila, extras, hoy }) {
  const [acordeon, setAcordeon] = useState(null);
  useEffect(() => {
    const x = window.__EST; if (!x || !x.leer.perfil) return undefined;
    let vivo = true;
    x.leer.perfil(alumno.id).then((p) => vivo && setAcordeon((p && p.acordeon) || null)).catch(() => {});
    return () => { vivo = false; };
  }, [alumno.id]);
  const lista = propuestas({ r: fila.r, docs: fila.docs, hoy, extras, acordeon });
  if (!lista.length) return null;
  return (
    <section className="propuestas-alumno" style={{ ...tarjeta, marginBottom: 14 }}>
      <h3 style={{ margin: "0 0 10px", fontSize: 14, fontWeight: 700 }}>Qué proponerle</h3>
      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 10 }}>
        {lista.map((p) => (
          <li key={p.id} style={{ borderLeft: `3px solid ${p.importante ? TONO.aviso : TONO.linea}`, paddingLeft: 12 }}>
            <span style={{ display: "block", fontSize: 14, fontWeight: 600 }}>{p.texto}</span>
            {p.detalle && <span style={{ display: "block", fontSize: 13, color: TONO.suave, marginTop: 2, lineHeight: 1.45 }}>{p.detalle}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ElegirProfesor({ alumno, profes, recargar }) {
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState("");
  const asignar = async (id) => {
    setOcupado(true); setMsg("");
    try { await window.__HAB.api.asignarProfesor(alumno.id, id); await recargar(); } catch (e) { setMsg(motivo(e)); } finally { setOcupado(false); }
  };
  return (
    <label className="fila-profesor" style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, color: TONO.suave, flexWrap: "wrap" }}><span>Profesor:</span>
      <select aria-label={"Profesor de " + nombreDe(alumno)} disabled={ocupado} value={alumno.docente || ""} onChange={(e) => asignar(e.target.value)}
        style={{ padding: "7px 9px", borderRadius: 9, border: `1px solid ${TONO.linea}`, background: "#0e0e10", color: TONO.texto, fontSize: 14, fontFamily: F }}>
        <option value="">Sin profesor</option>
        {profes.map((p) => <option key={p.id} value={p.id}>{nombreDe(p)}{p.rol === "admin" ? " (administrador)" : ""}</option>)}
      </select>
      {msg && <span role="alert" style={{ color: TONO.mal }}>{msg}</span>}
    </label>
  );
}

export function PersonaAlumno({ alumno, doc, fila, cargandoFila, hoy, profes, esAdmin, chat, hilo, avance, volver, verComo, recargar, previa }) {
  const { H, api } = window.__HAB, N = niveles(), profesor = profes.find((p) => p.id === alumno.docente);
  const suyo = esAdmin || previa || alumno.docente === api.yo.id;
  const [sec, setSec] = useState("resumen");
  return (
    <div data-persona={alumno.id} style={{ fontFamily: F }}>
      <button data-volver-lista onClick={volver} style={{ ...boton(), marginBottom: 14 }}>‹ Volver a la lista</button>
      <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 16 }}>
        <Cara nombre={nombreDe(alumno)} rol="alumno" grande />
        <div style={{ minWidth: 0 }}>
          <h2 data-nombre style={{ margin: 0, fontSize: 21, fontWeight: 750, letterSpacing: "-0.01em", color: TONO.texto }}>{nombreDe(alumno)}</h2>
          <div style={{ display: "flex", gap: "4px 12px", alignItems: "center", flexWrap: "wrap", marginTop: 3, fontSize: 13, color: TONO.suave }}>
            {N && <span>{N.etiquetaNivel(alumno.nivel || "")}</span>}
            {alumno.nivelEn > 0 && !alumno.docente && <span data-eligio><span>Eligió su nivel</span> <span>{window.__EST ? window.__EST.E.hace(Math.max(0, Math.floor((Date.now() - alumno.nivelEn) / 86400000))) : ""}</span></span>}
            <ConQuien p={alumno} />
            {esAdmin ? <ElegirProfesor alumno={alumno} profes={profes} recargar={recargar} /> : profesor && <span><span>Profesor:</span> <span data-nombre>{nombreDe(profesor)}</span></span>}
          </div>
        </div>
      </div>
      <Segmentos valor={sec} elegir={setSec} opciones={[["resumen", "Cómo viene"], ["conversacion", "Conversación", !!(chat && chat.sin)], ["herramientas", "Herramientas", !!H.pendiente(doc)]]} />
      {sec === "resumen" && (fila ? <><Propuestas alumno={alumno} fila={fila} extras={H.vigente(doc).extras} hoy={hoy} />{avance && avance(fila)}</> : <Aviso>{cargandoFila ? "Cargando…" : "No se pudo leer su avance."}</Aviso>)}
      {sec === "conversacion" && (hilo && suyo ? <div data-persona-hilo style={{ ...tarjeta, padding: 0, height: "min(62dvh,560px)", minHeight: 320, display: "flex", flexDirection: "column", overflow: "hidden" }}>{hilo({ id: alumno.id, nombre: alumno.nombre || nombreDe(alumno), docente: alumno.docente || "" })}</div>
        : <Aviso>Los mensajes no están disponibles ahora. Revisá la conexión y volvé a entrar.</Aviso>)}
      {sec === "herramientas" && <FichaAlumno alumno={alumno} doc={doc} verComo={verComo} recargar={recargar} previa={previa} />}
    </div>
  );
}
