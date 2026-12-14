// MisAlumnosTab-3 (10-dic-2026, niveles-1: «👁 Ver como un alumno» de cada nivel y el nivel de cada uno; el profesor habilita directo dentro de lo suyo) · MisAlumnosTab-2 (8-dic-2026: «Propuestas» —qué proponerle a cada uno, PropuestasAlumnos.jsx— y, para un administrador que también da clase, «Los míos · Todos») · MisAlumnosTab-1 (6-dic-2026) — «Mis alumnos»: quién tiene qué y la ficha de cada uno (etapa 3), y al lado las clases y tareas del Organizador.
// El profesor ve sólo a SUS alumnos (`usuarios/{uid}.docente`); el administrador, a todos. El Organizador llega por `organizador` (App.jsx
// lo arma: un feature no importa de otro). Plan: PROPUESTA-ALUMNO-ADMIN.md.
import { useState } from "react";
import { useGente, niveles } from "../../shared/useHabilitaciones.js";
import { FichaAlumno } from "./FichaAlumno.jsx";
import { PropuestasAlumnos } from "./PropuestasAlumnos.jsx";
import { F, tarjeta, boton, nombreDe, Titulo, Chip, Aviso, Herramientas } from "./habUi.jsx";

export function MisAlumnosTab({ organizador, verComo, verComoNivel, avance, previa = false }) {
  const N = niveles();
  const [sec, setSec] = useState("propuestas");
  const [todos, setTodos] = useState(false);   // el administrador que también da clase ve primero a los suyos
  const [abierto, setAbierto] = useState(null);
  const g = useGente();
  const hab = window.__HAB, H = hab && hab.H, yo = hab && hab.api.yo;
  const activos = !H ? [] : g.personas.filter((p) => p.rol === "alumno" && p.activo === true).sort((a, b) => nombreDe(a).localeCompare(nombreDe(b), "es"));
  const mios = activos.filter((p) => yo && p.docente === yo.id);
  const conMios = !!(yo && yo.rol === "admin" && mios.length && !previa);
  const alumnos = yo && yo.rol === "admin" && !(conMios && !todos) ? activos : mios;
  const profesor = (p) => g.personas.find((x) => x.id === p.docente);
  const sel = alumnos.find((a) => a.id === abierto);
  const segmento = (id, rot) => (
    <button key={id} aria-pressed={sec === id} onClick={() => { setSec(id); setAbierto(null); }}
      style={{ ...boton(), ...(sec === id ? { background: "#17171a", borderColor: "#ececec", color: "#ececec" } : {}) }}>{rot}</button>
  );
  return (
    <div className="stagger" style={{ fontFamily: F }}>
      <Titulo sub={previa ? "Vista previa de lo que ve un profesor (acá aparecen todos los alumnos). Nada se guarda." : yo && yo.rol === "admin" ? (conMios && !todos ? "Los alumnos que dependen de vos. Lo que habilitás vale al instante." : "Todos los alumnos. Lo que habilitás vale al instante.") : "Tus alumnos. Lo que les das dentro de lo que tenés habilitado vale al instante; lo demás, cuando el administrador lo aprueba."}>Mis alumnos</Titulo>
      {conMios && (
        <div style={{ display: "flex", gap: 6, marginBottom: 10, alignItems: "center", fontSize: 12.5, color: "#8a8a90" }}>
          <button className="mios-todos" aria-pressed={!todos} onClick={() => setTodos(false)} style={{ ...boton(), ...(!todos ? { borderColor: "#ececec", color: "#ececec" } : {}) }}>Los míos ({mios.length})</button>
          <button className="mios-todos" aria-pressed={todos} onClick={() => setTodos(true)} style={{ ...boton(), ...(todos ? { borderColor: "#ececec", color: "#ececec" } : {}) }}>Todos ({activos.length})</button>
        </div>
      )}
      {N && verComoNivel && !previa && (
        <div data-ver-niveles style={{ display: "flex", gap: 6, marginBottom: 12, flexWrap: "wrap", alignItems: "center", fontSize: 12.5, color: "#8a8a90" }}>
          <span>👁 Ver el sitio como un alumno:</span>
          {N.NIVELES.map((n) => <button key={n.id} className="ver-como-nivel" data-ver-nivel={n.id} onClick={() => verComoNivel(n.id)} style={boton()}>{n.etiqueta}</button>)}
        </div>
      )}
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>{segmento("propuestas", "Propuestas")}{segmento("habilitaciones", "Herramientas")}{segmento("avance", "Avance")}{segmento("clases", "Clases y tareas")}</div>

      {sec === "clases" && organizador}
      {sec === "propuestas" && (g.cargando ? <Aviso>Cargando…</Aviso> : g.error ? <Aviso mal>{g.error}</Aviso>
        : <PropuestasAlumnos alumnos={alumnos} hab={g.hab} H={H} abrir={(id) => { setSec("habilitaciones"); setAbierto(id); }} verComo={previa ? null : verComo} />)}
      {sec === "avance" && avance}
      {sec === "habilitaciones" && (
        g.cargando ? <Aviso>Cargando…</Aviso>
        : g.error ? <Aviso mal>{g.error}</Aviso>
        : sel ? <FichaAlumno key={sel.id} alumno={sel} doc={g.hab[sel.id]} profesor={profesor(sel)} volver={() => setAbierto(null)} verComo={verComo} recargar={g.recargar} previa={previa} />
        : !alumnos.length ? <Aviso>{yo.rol === "admin" ? "Todavía no hay alumnos activos." : "Todavía no tenés alumnos asignados: el administrador te los asigna (Administración → Profesores)."}</Aviso>
        : (
          <div style={{ display: "grid", gap: 8 }}>
            {alumnos.map((a) => {
              const d = g.hab[a.id], ped = H.pendiente(d), p = profesor(a);
              return (
                <button key={a.id} className="fila-alumno" onClick={() => setAbierto(a.id)}
                  style={{ ...tarjeta, textAlign: "left", cursor: "pointer", display: "block", width: "100%" }}>
                  <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                    <b style={{ fontSize: 15 }}>{nombreDe(a)}</b>
                    <span style={{ display: "flex", gap: 6 }}>{N && <Chip color="#c4b5fd">{N.etiquetaNivel(a.nivel)}</Chip>}{ped ? <Chip color="#f2d77a">⏳ Pendiente</Chip> : null}</span>
                  </span>
                  {yo.rol === "admin" && <span style={{ display: "block", fontSize: 11.5, color: "#8a8a90", margin: "2px 0 6px" }}>{p ? "Profesor: " + nombreDe(p) : "Sin profesor"}</span>}
                  <span style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}><Herramientas ids={H.vigente(d).extras} H={H} /></span>
                </button>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
