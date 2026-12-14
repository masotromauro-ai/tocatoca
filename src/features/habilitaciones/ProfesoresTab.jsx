// ProfesoresTab-2 (10-dic-2026, niveles-1, Mauro: «el administrador… tiene la potestad de brindarle más o menos herramientas disponibles al
// profesor») · ProfesoresTab-1 (6-dic-2026) — Administración → «Profesores»: a quién le da clase cada profesor (`usuarios/{uid}.docente`) y
// QUÉ PUEDE DAR cada profesor (su límite: `habilitaciones/{uid del profesor}`, reglas v17; sin documento = sin límite).
// Dentro de su límite el profesor habilita directo a sus alumnos; lo que pide fuera, queda para que el administrador lo apruebe.
import { useState } from "react";
import { useGente, motivo, niveles } from "../../shared/useHabilitaciones.js";
import { F, tarjeta, boton, nombreDe, Titulo, Aviso, Chip, Interruptor, listaHerramientas } from "./habUi.jsx";

function LimiteProfesor({ p, doc, alumnos, recargar, verComoProfesor }) {
  const { api, H } = window.__HAB, N = niveles();
  const limite = N ? N.limiteDe(doc) : null;
  const [editando, setEditando] = useState(false), [marcadas, setMarcadas] = useState(limite || H.IDS.filter((x) => x !== "escuela"));
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState({ t: "", mal: false });
  const correr = async (f, bien) => {
    setOcupado(true); setMsg({ t: "", mal: false });
    try { await f(); setMsg({ t: bien, mal: false }); setEditando(false); await recargar(); } catch (e) { setMsg({ t: motivo(e), mal: true }); } finally { setOcupado(false); }
  };
  return (
    <div className="ficha-profesor" data-profesor={p.id} style={tarjeta}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <b style={{ fontSize: 15 }}>{nombreDe(p)}{p.rol === "admin" ? " (administrador)" : ""}</b>
        <span style={{ fontSize: 12, color: "#8a8a90" }}>{alumnos} {alumnos === 1 ? "alumno" : "alumnos"}</span>
      </div>
      {p.rol === "admin" ? <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "#8a8a90" }}>Un administrador puede todo.</p> : (<>
        <p style={{ margin: "8px 0 6px", fontSize: 12.5, color: "#cfcfd4" }}>Herramientas que usa y puede dar a sus alumnos:</p>
        <div data-limite={limite ? "con" : "sin"} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {limite ? (limite.length ? limite.map((id) => <Chip key={id} color="#2dd4bf">{H.etiquetaDe(id)}</Chip>) : <Chip>Sólo lo básico</Chip>) : <Chip color="#f2d77a">Sin límite: puede todo</Chip>}
        </div>
        {editando && (
          <div style={{ marginTop: 10 }}>
            {listaHerramientas(H).map((c) => (
              <Interruptor key={c.id} on={H.estaOn(marcadas, c.id)} onClick={() => setMarcadas((m) => H.alternar(m, c.id))} titulo={(c.icono ? c.icono + " " : "") + c.etiqueta} sangria={c.modo}
                etiqueta={c.modo ? "Entrenador · " + c.etiqueta : c.etiqueta} clase={c.modo ? "interruptor interruptor-modo" : "interruptor"} />
            ))}
          </div>
        )}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
          {!editando && <button className="editar-limite" onClick={() => setEditando(true)} style={boton()}>✎ Elegir qué puede dar</button>}
          {editando && <button className="guardar-limite" disabled={ocupado} onClick={() => correr(() => api.guardarLimite(p.id, H.limpiar(marcadas)), "Listo: " + nombreDe(p) + " puede dar sólo lo elegido.")} style={boton("ok")}>Guardar</button>}
          {editando && <button onClick={() => setEditando(false)} style={boton()}>Cancelar</button>}
          {limite && <button className="sin-limite" disabled={ocupado} onClick={() => correr(() => api.guardarLimite(p.id, null), nombreDe(p) + " ya no tiene límite.")} style={boton()}>Sacarle el límite</button>}
          {verComoProfesor && <button className="ver-como-profesor" onClick={() => verComoProfesor({ nombre: nombreDe(p), limite })} style={boton()}>👁 Ver como este profesor</button>}
        </div>
        {msg.t && <Aviso mal={msg.mal}>{msg.t}</Aviso>}
      </>)}
    </div>
  );
}

export function ProfesoresTab({ verComoProfesor }) {
  const g = useGente();
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState({ t: "", mal: false });
  const hab = window.__HAB, H = hab && hab.H;
  if (g.cargando) return <Aviso>Cargando…</Aviso>;
  if (g.error) return <Aviso mal>{g.error}</Aviso>;
  const alumnos = g.personas.filter((p) => p.rol === "alumno" && p.activo === true).sort((a, b) => nombreDe(a).localeCompare(nombreDe(b), "es"));
  const profes = H.posiblesProfesores(g.personas);
  const cuantos = (id) => alumnos.filter((a) => a.docente === id).length;
  const asignar = async (a, id) => {
    setOcupado(true); setMsg({ t: "", mal: false });
    try { await hab.api.asignarProfesor(a.id, id); setMsg({ t: nombreDe(a) + (id ? " ahora tiene a " + nombreDe(profes.find((p) => p.id === id)) + " de profesor." : " quedó sin profesor."), mal: false }); await g.recargar(); }
    catch (e) { setMsg({ t: motivo(e), mal: true }); } finally { setOcupado(false); }
  };
  return (
    <div className="stagger" style={{ fontFamily: F }}>
      <Titulo sub="Qué puede dar cada profesor y a quién acompaña. Lo que un profesor da dentro de lo suyo vale al instante; lo de afuera te llega para aprobar.">Profesores</Titulo>
      <p style={{ margin: "0 0 8px", fontSize: 10.5, letterSpacing: ".14em", textTransform: "uppercase", color: "#6a6a70" }}>Cada profesor</p>
      {!profes.length ? <Aviso>Todavía no hay profesores.</Aviso> : (
        <div style={{ display: "grid", gap: 8, marginBottom: 18 }}>
          {profes.map((p) => <LimiteProfesor key={p.id + JSON.stringify(g.hab[p.id] || null)} p={p} doc={g.hab[p.id]} alumnos={cuantos(p.id)} recargar={g.recargar} verComoProfesor={verComoProfesor} />)}
        </div>
      )}
      <p style={{ margin: "0 0 8px", fontSize: 10.5, letterSpacing: ".14em", textTransform: "uppercase", color: "#6a6a70" }}>El profesor de cada alumno</p>
      {msg.t && <Aviso mal={msg.mal}>{msg.t}</Aviso>}
      {!alumnos.length ? <Aviso>Todavía no hay alumnos activos.</Aviso> : (
        <div style={{ display: "grid", gap: 8 }}>
          {alumnos.map((a) => (
            <label key={a.id} className="fila-profesor" style={{ ...tarjeta, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <b style={{ fontSize: 14.5 }}>{nombreDe(a)}</b>
              <select aria-label={"Profesor de " + nombreDe(a)} disabled={ocupado} value={a.docente || ""} onChange={(e) => asignar(a, e.target.value)}
                style={{ padding: "8px 10px", borderRadius: 10, border: "1px solid #2a2a2e", background: "#0e0e10", color: "#ececec", fontSize: 14, fontFamily: F, minWidth: 160 }}>
                <option value="">Sin profesor</option>
                {profes.map((p) => <option key={p.id} value={p.id}>{nombreDe(p)}{p.rol === "admin" ? " (administrador)" : ""}</option>)}
              </select>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
