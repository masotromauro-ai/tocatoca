// ProfesoresTab-3 (22-dic-2026, interfaz-1): vive en «Personas» → Profesores: cada profesor con sus alumnos, su conversación con la administración y lo que puede dar. A quién acompaña cada uno se elige en la página del alumno · ProfesoresTab-2 (10-dic-2026, niveles-1, Mauro: «el administrador… tiene la potestad de brindarle más o menos herramientas disponibles al
// profesor») · ProfesoresTab-1 (6-dic-2026) — Administración → «Profesores»: a quién le da clase cada profesor (`usuarios/{uid}.docente`) y
// QUÉ PUEDE DAR cada profesor (su límite: `habilitaciones/{uid del profesor}`, reglas v17; sin documento = sin límite).
// Dentro de su límite el profesor habilita directo a sus alumnos; lo que pide fuera, queda para que el administrador lo apruebe.
import { useState } from "react";
import { motivo, niveles } from "../../shared/useHabilitaciones.js";
import { COLOR_ROL, TONO } from "../../shared/ui/tema.js";
import { tarjeta, boton, nombreDe, Aviso, Chip, Cara, Interruptor, listaHerramientas } from "./habUi.jsx";

function LimiteProfesor({ p, doc, alumnos, filas, chat, hilo, recargar, verComoProfesor, abrirAlumno }) {
  const { api, H } = window.__HAB, N = niveles();
  const limite = N ? N.limiteDe(doc) : null;
  const [editando, setEditando] = useState(false), [marcadas, setMarcadas] = useState(limite || H.IDS);
  const [charla, setCharla] = useState(false);
  const practicaron = alumnos.filter((a) => filas.some((f) => f.alumno.id === a.id && f.r.min7 > 0)).length;
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState({ t: "", mal: false });
  const correr = async (f, bien) => {
    setOcupado(true); setMsg({ t: "", mal: false });
    try { await f(); setMsg({ t: bien, mal: false }); setEditando(false); await recargar(); } catch (e) { setMsg({ t: motivo(e), mal: true }); } finally { setOcupado(false); }
  };
  return (
    <div className="ficha-profesor" data-profesor={p.id} style={tarjeta}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Cara nombre={nombreDe(p)} rol={p.rol} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <b data-nombre style={{ fontSize: 16 }}>{nombreDe(p)}</b>
          <span style={{ display: "block", fontSize: 13, color: COLOR_ROL[p.rol] }}>{p.rol === "admin" ? "Administrador" : "Profesor"}</span>
        </div>
        {chat && chat.sin && <Chip color={TONO.acento}>Te escribió</Chip>}
        {p.rol === "docente" && hilo && <button data-charla-profesor aria-expanded={charla} onClick={() => setCharla((x) => !x)} style={boton()}>{charla ? "Cerrar" : "Escribirle"}</button>}
      </div>
      {charla && <div data-profesor-hilo style={{ height: "min(56dvh,460px)", display: "flex", flexDirection: "column", margin: "12px 0", border: `1px solid ${TONO.linea}`, borderRadius: 12, overflow: "hidden" }}>{hilo({ id: p.id, nombre: p.nombre || nombreDe(p), docente: p.docente || "", equipo: true })}</div>}
      <div data-alumnos-de={p.id} style={{ margin: "12px 0 0", display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", fontSize: 13, color: TONO.suave }}>
        {alumnos.length ? <><span>Sus alumnos ({practicaron} de {alumnos.length} practicaron esta semana):</span>
          {alumnos.map((a) => <button key={a.id} data-nombre onClick={() => abrirAlumno(a.id)} style={{ ...boton(), padding: "6px 11px", fontWeight: 600, color: COLOR_ROL.alumno }}>{nombreDe(a)}</button>)}</>
          : <span>Todavía sin alumnos.</span>}
      </div>
      {p.rol === "admin" ? <p style={{ margin: "10px 0 0", fontSize: 13, color: TONO.suave }}>Un administrador puede todo.</p> : (<>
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

export function ProfesoresTab({ g, filas = [], chats, hilo, verComoProfesor, abrirAlumno }) {
  const profes = window.__HAB.H.posiblesProfesores(g.personas);
  const alumnos = g.personas.filter((p) => p.rol === "alumno" && p.activo === true).sort((a, b) => nombreDe(a).localeCompare(nombreDe(b), "es"));
  if (!profes.length) return <Aviso>Todavía no hay profesores.</Aviso>;
  return (
    <div style={{ display: "grid", gap: 12 }}>
      {profes.map((p) => (
        <LimiteProfesor key={p.id + JSON.stringify(g.hab[p.id] || null)} p={p} doc={g.hab[p.id]} alumnos={alumnos.filter((a) => a.docente === p.id)} filas={filas} chat={(chats || []).find((c) => c.alumno === p.id)}
          hilo={hilo} recargar={g.recargar} verComoProfesor={verComoProfesor} abrirAlumno={abrirAlumno} />
      ))}
    </div>
  );
}
