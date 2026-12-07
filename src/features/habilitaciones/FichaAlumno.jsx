// FichaAlumno-2 (7-dic-2026: el Entrenador modo por modo) · FichaAlumno-1 (6-dic-2026) — la ficha de un alumno: qué herramientas tiene y cuáles se le marcan (perfil e interruptores).
// El administrador guarda y vale al instante; el profesor del alumno PROPONE y el administrador aprueba (PROPUESTA-ALUMNO-ADMIN.md § 4).
// Lo que decide quién puede qué está en public/cuenta/habilitaciones.js (`comoActua`); las reglas lo exigen de verdad.
import { useState } from "react";
import { motivo } from "../../shared/useHabilitaciones.js";
import { F, tarjeta, boton, nombreDe, Chip, Aviso, Herramientas } from "./habUi.jsx";

export function FichaAlumno({ alumno, doc, profesor, volver, verComo, recargar, previa = false }) {
  const { api, H } = window.__HAB;
  const como = previa ? "propone" : H.comoActua(api.yo, alumno);   // «directo» | «propone» | null (en la vista previa de profesor se ve como propone, pero no se guarda)
  const vig = H.vigente(doc).extras, ped = H.pendiente(doc), rech = H.rechazado(doc);
  const [marcadas, setMarcadas] = useState(ped ? H.limpiar(ped.extras) : vig);
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState({ t: "", mal: false });
  const dif = H.diferencia(vig, marcadas);
  const alternar = (id) => setMarcadas((m) => H.alternar(m, id));   // etapa 7: los modos del Entrenador van de a uno, o todos juntos
  const correr = async (f, bien) => {
    setOcupado(true); setMsg({ t: "", mal: false });
    try { await f(); setMsg({ t: bien, mal: false }); await recargar(); } catch (e) { setMsg({ t: motivo(e), mal: true }); } finally { setOcupado(false); }
  };
  const guardar = () => previa ? setMsg({ t: "Es una vista previa: no se guarda nada.", mal: false }) : correr(() => api.guardar(alumno, doc, marcadas),
    como === "directo" ? "Listo: el alumno ya ve lo nuevo." : "Pedido enviado: queda pendiente hasta que el administrador lo apruebe. El alumno sigue viendo lo de ahora.");
  const retirar = () => correr(() => api.retirar(alumno, doc), "Pedido retirado.");
  const sinCambioConVigente = H.sinCambios(dif);
  const mirar = (ex) => { const k = H.perfilDe(ex); verComo({ id: alumno.id, nombre: nombreDe(alumno), extras: ex, perfil: k === "personalizado" ? "a medida" : H.PERFILES[k].etiqueta }); };

  return (
    <div style={{ fontFamily: F }}>
      <button onClick={volver} style={{ ...boton(), marginBottom: 12 }}>‹ Volver a la lista</button>
      <div style={tarjeta}>
        <h3 style={{ margin: 0, fontSize: 17 }}>{nombreDe(alumno)}</h3>
        <p style={{ margin: "3px 0 10px", fontSize: 12, color: "#8a8a90" }}>{profesor ? "Profesor: " + nombreDe(profesor) : "Todavía sin profesor"}</p>
        <p style={{ margin: "0 0 6px", fontSize: 10.5, letterSpacing: ".14em", textTransform: "uppercase", color: "#6a6a70" }}>Lo que ve hoy</p>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}><Chip color="#2dd4bf">Práctica guiada</Chip><Chip color="#2dd4bf">Canciones</Chip><Herramientas ids={vig} H={H} /></div>
      </div>

      {ped && <Aviso>⏳ Hay un pedido pendiente del administrador: {H.resumen(H.diferencia(vig, ped.extras))}. El alumno sigue viendo lo de arriba.</Aviso>}
      {rech && <Aviso mal>El administrador rechazó el último pedido{rech.nota ? ": «" + rech.nota + "»" : "."}</Aviso>}

      {como ? (
        <div style={{ ...tarjeta, marginTop: 12 }}>
          <p style={{ margin: "0 0 8px", fontSize: 12.5, color: "#9a9aa0" }}>Un atajo, y después afinás con los interruptores:</p>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
            {Object.entries(H.PERFILES).map(([k, p]) => (
              <button key={k} className="perfil-boton" aria-pressed={H.perfilDe(marcadas) === k} onClick={() => setMarcadas(H.limpiar(p.extras))}
                style={{ ...boton(), ...(H.perfilDe(marcadas) === k ? { borderColor: "#ececec", color: "#ececec" } : {}) }}>{p.etiqueta}</button>
            ))}
          </div>
          {H.CATALOGO.flatMap((c) => c.id === "entrenador" ? [c, ...H.MODOS_ENTRENADOR.map((m) => ({ id: H.idModo(m.id), etiqueta: m.etiqueta, texto: m.texto, icono: "·", modo: true }))] : [c]).map((c) => {
            const on = H.estaOn(marcadas, c.id);
            return (
              <button key={c.id} role="switch" aria-checked={on} aria-label={c.modo ? "Entrenador · " + c.etiqueta : c.etiqueta} className={c.modo ? "interruptor interruptor-modo" : "interruptor"} onClick={() => alternar(c.id)}
                style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", textAlign: "left", background: "transparent", border: "none", borderTop: "1px solid #1f1f22", padding: c.modo ? "7px 2px 7px 28px" : "10px 2px", color: "#ececec", cursor: "pointer", fontFamily: F }}>
                <span style={{ width: 38, height: 22, borderRadius: 11, background: on ? "#2dd4bf" : "#2a2a2e", position: "relative", flexShrink: 0 }}>
                  <span style={{ position: "absolute", top: 3, left: on ? 19 : 3, width: 16, height: 16, borderRadius: "50%", background: on ? "#0a0a0b" : "#8a8a90" }} />
                </span>
                <span><span style={{ fontSize: 14, fontWeight: 600 }}>{c.icono} {c.etiqueta}</span><span style={{ display: "block", fontSize: 11.5, color: "#8a8a90" }}>{c.texto}</span></span>
              </button>
            );
          })}
          <p style={{ margin: "12px 0 8px", fontSize: 12.5, color: "#cfcfd4" }}>{H.resumen(dif)}</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="guardar-habilitacion" disabled={ocupado || (como === "directo" ? sinCambioConVigente : sinCambioConVigente || (ped && H.limpiar(ped.extras).join() === marcadas.join()))}
              onClick={guardar} style={boton("ok")}>{como === "directo" ? "Guardar" : "Proponer al administrador"}</button>
            {como === "propone" && ped && <button disabled={ocupado || previa} onClick={retirar} style={boton()}>Retirar mi pedido</button>}
          </div>
          {como === "propone" && <Aviso>Lo que proponés vale cuando el administrador lo aprueba.</Aviso>}
        </div>
      ) : <Aviso>Este alumno no es tuyo: sólo podés mirarlo.</Aviso>}

      {msg.t && <Aviso mal={msg.mal}>{msg.t}</Aviso>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button className="ver-como" onClick={() => mirar(vig)} style={boton()}>👁 Ver como este alumno</button>
        {!sinCambioConVigente && como && <button className="ver-como-marcado" onClick={() => mirar(marcadas)} style={boton()}>👁 Ver cómo quedaría</button>}
      </div>
    </div>
  );
}
