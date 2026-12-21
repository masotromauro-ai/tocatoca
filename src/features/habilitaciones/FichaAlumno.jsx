// FichaAlumno-3 (10-dic-2026, niveles-1: el NIVEL del alumno y su paquete; su profesor habilita directo dentro de su límite) · FichaAlumno-2 (7-dic-2026: el Entrenador modo por modo) · FichaAlumno-1 (6-dic-2026) — la ficha de un alumno: qué herramientas tiene y cuáles se le marcan (perfil e interruptores).
// El administrador guarda y vale al instante; el profesor del alumno PROPONE y el administrador aprueba (PROPUESTA-ALUMNO-ADMIN.md § 4).
// Lo que decide quién puede qué está en public/cuenta/habilitaciones.js (`comoActua`); las reglas lo exigen de verdad.
import { useEffect, useState } from "react";
import { motivo, niveles } from "../../shared/useHabilitaciones.js";
import { AjusteAlumno } from "./AjusteAlumno.jsx";
import { F, tarjeta, boton, nombreDe, Chip, Aviso, Herramientas } from "./habUi.jsx";

export function FichaAlumno({ alumno, doc, profesor, volver, verComo, recargar, previa = false }) {
  const { api, H } = window.__HAB;
  const como = previa ? "propone" : H.comoActua(api.yo, alumno);   // «directo» | «propone» | null (en la vista previa de profesor se ve como propone, pero no se guarda)
  const N = niveles(), cfg = window.__NIVELES_CFG || null, nivel = alumno.nivel || "";
  const paquete = N ? N.paquetes(cfg)[N.nivelEfectivo(nivel)].extras : [];   // simple-1: sin nivel cuenta como Principiante
  const aj = N ? N.ajusteDe(doc) : { series: [], sacar: [] };
  const [nivelNuevo, setNivelNuevo] = useState(nivel);
  const vig = H.vigente(doc).extras, ped = H.pendiente(doc), rech = H.rechazado(doc);
  const [marcadas, setMarcadas] = useState(ped ? H.limpiar(ped.extras) : vig);
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState({ t: "", mal: false });
  const dif = H.diferencia(vig, marcadas);
  // v17: el profesor deja lo nuevo directo si está dentro de su límite; si no, queda como pedido
  const [guarda, setGuarda] = useState(como);
  useEffect(() => { let vivo = true; if (como === "propone" && !previa) api.comoGuarda(alumno, doc, marcadas).then((c) => vivo && setGuarda(c)).catch(() => {}); else setGuarda(como); return () => { vivo = false; }; }, [marcadas.join(), como]);   // eslint-disable-line react-hooks/exhaustive-deps
  const alternar = (id) => setMarcadas((m) => H.alternar(m, id));   // etapa 7: los modos del Entrenador van de a uno, o todos juntos
  const correr = async (f, bien) => {
    setOcupado(true); setMsg({ t: "", mal: false });
    try { await f(); setMsg({ t: bien, mal: false }); await recargar(); } catch (e) { setMsg({ t: motivo(e), mal: true }); } finally { setOcupado(false); }
  };
  const guardar = () => previa ? setMsg({ t: "Es una vista previa: no se guarda nada.", mal: false }) : correr(async () => { const c = await api.guardar(alumno, doc, marcadas); if (c !== guarda) setGuarda(c); },
    guarda === "directo" ? "Listo: el alumno ya ve lo nuevo." : "Pedido enviado: queda pendiente hasta que el administrador lo apruebe. El alumno sigue viendo lo de ahora.");
  const guardarNivel = () => previa ? setMsg({ t: "Es una vista previa: no se guarda nada.", mal: false }) : correr(() => api.guardarNivel(alumno, nivelNuevo), "Listo: " + nombreDe(alumno) + " ahora es " + (N ? N.etiquetaNivel(nivelNuevo) : nivelNuevo) + ".");
  const retirar = () => correr(() => api.retirar(alumno, doc), "Pedido retirado.");
  const sinCambioConVigente = H.sinCambios(dif);
  const mirar = (ex) => verComo({ id: alumno.id, nombre: nombreDe(alumno), extras: N ? N.extrasDe(nivel, ex, cfg, aj.sacar) : ex, series: N ? N.seriesDe(nivel, cfg, aj.series, aj.sacar) : null,
    perfil: N && N.nivelValido(nivel) ? N.etiquetaNivel(nivel) + (ex.length ? " + lo suyo" : "") : (ex.length ? "a medida" : "lo básico") });

  return (
    <div style={{ fontFamily: F }}>
      <button onClick={volver} style={{ ...boton(), marginBottom: 12 }}>‹ Volver a la lista</button>
      <div style={tarjeta}>
        <h3 style={{ margin: 0, fontSize: 17 }}>{nombreDe(alumno)}</h3>
        <p style={{ margin: "3px 0 10px", fontSize: 12, color: "#8a8a90" }}>{profesor ? "Profesor: " + nombreDe(profesor) : "Todavía sin profesor"}</p>
        <p style={{ margin: "0 0 6px", fontSize: 10.5, letterSpacing: ".14em", textTransform: "uppercase", color: "#6a6a70" }}>Lo que ve hoy</p>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}><Chip color="#2dd4bf">Práctica guiada</Chip><Chip color="#2dd4bf">Canciones</Chip>
          {paquete.length > 0 && <span title="Por su nivel" style={{ display: "contents" }}><Herramientas ids={paquete.filter((x) => !H.estaOn(vig, x))} H={H} /></span>}<Herramientas ids={vig} H={H} /></div>
        {N && (
          <div data-nivel-alumno={nivel || "ninguno"} style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid #1f1f22" }}>
            <p style={{ margin: "0 0 6px", fontSize: 12.5, color: "#cfcfd4" }}>Nivel: <b>{N.etiquetaNivel(nivel)}</b>{paquete.length ? " · por su nivel ve además: " + paquete.map(H.etiquetaDe).join(", ") : N.nivelValido(nivel) ? " · su nivel no suma herramientas (sólo series de la Práctica guiada)" : " · todavía sin nivel: ve la versión simple de Principiante"}.</p>
            {como && (
              <div role="radiogroup" aria-label="Nivel del alumno" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                {N.NIVELES.map((n) => <button key={n.id} role="radio" aria-checked={nivelNuevo === n.id} data-elige-nivel={n.id} onClick={() => setNivelNuevo(n.id)} style={{ ...boton(), ...(nivelNuevo === n.id ? { borderColor: "#ececec", color: "#ececec", background: "#17171a" } : {}) }}>{n.etiqueta}</button>)}
                <button className="guardar-nivel" disabled={ocupado || !nivelNuevo || nivelNuevo === nivel} onClick={guardarNivel} style={boton("ok")}>Guardar el nivel</button>
              </div>
            )}
          </div>
        )}
      </div>

      {ped && <Aviso>⏳ Hay un pedido pendiente del administrador: {H.resumen(H.diferencia(vig, ped.extras))}. El alumno sigue viendo lo de arriba.</Aviso>}
      {rech && <Aviso mal>El administrador rechazó el último pedido{rech.nota ? ": «" + rech.nota + "»" : "."}</Aviso>}

      {como ? (
        <div style={{ ...tarjeta, marginTop: 12 }}>
          <p style={{ margin: "0 0 4px", fontSize: 13.5, fontWeight: 700, color: "#ececec" }}>Lo que le sumás a él (además de su nivel)</p>
          <p style={{ margin: "0 0 8px", fontSize: 12.5, color: "#9a9aa0" }}>Están en desarrollo: dale sólo lo que vaya a usar. Un atajo, y después afinás con los interruptores:</p>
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
            <button className="guardar-habilitacion" disabled={ocupado || (guarda === "directo" ? sinCambioConVigente : sinCambioConVigente || (ped && H.limpiar(ped.extras).join() === marcadas.join()))}
              onClick={guardar} style={boton("ok")}>{guarda === "directo" ? "Guardar" : "Proponer al administrador"}</button>
            {como === "propone" && ped && <button disabled={ocupado || previa} onClick={retirar} style={boton()}>Retirar mi pedido</button>}
          </div>
          {como === "propone" && guarda === "propone" && <Aviso>Esto pasa de lo que tenés habilitado para dar: vale cuando el administrador lo aprueba.</Aviso>}
          {como === "propone" && guarda === "directo" && <p style={{ margin: "8px 0 0", fontSize: 12, color: "#8a8a90" }}>Está dentro de lo que podés dar: vale al instante.</p>}
        </div>
      ) : <Aviso>Este alumno no es tuyo: sólo podés mirarlo.</Aviso>}

      {como && N && <AjusteAlumno key={nivel} alumno={alumno} doc={doc} nivel={nivel} cfg={cfg} previa={previa} recargar={recargar} />}

      {msg.t && <Aviso mal={msg.mal}>{msg.t}</Aviso>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button className="ver-como" onClick={() => mirar(vig)} style={boton()}>👁 Ver como este alumno</button>
        {!sinCambioConVigente && como && <button className="ver-como-marcado" onClick={() => mirar(marcadas)} style={boton()}>👁 Ver cómo quedaría</button>}
      </div>
    </div>
  );
}
