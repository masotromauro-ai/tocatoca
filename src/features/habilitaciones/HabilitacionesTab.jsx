// HabilitacionesTab-1 (6-dic-2026) — Administración → «Habilitaciones»: los pedidos de los profesores que esperan aprobación y,
// aparte, lo vigente de cada alumno por profesor, con su historial. Sólo administrador (las reglas lo exigen: aprobar es escribir lo vigente).
import { useState } from "react";
import { useGente, motivo } from "../../shared/useHabilitaciones.js";
import { F, tarjeta, boton, nombreDe, Titulo, Chip, Aviso, Herramientas } from "./habUi.jsx";

export function HabilitacionesTab() {
  const g = useGente();
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState({ t: "", mal: false });
  const [rechazando, setRechazando] = useState(null), [nota, setNota] = useState("");
  const [historial, setHistorial] = useState({});   // uid → líneas
  const hab = window.__HAB, H = hab && hab.H, api = hab && hab.api;
  if (g.cargando) return <Aviso>Cargando…</Aviso>;
  if (g.error) return <Aviso mal>{g.error}</Aviso>;

  const alumnos = g.personas.filter((p) => p.rol === "alumno" && p.activo === true).sort((a, b) => nombreDe(a).localeCompare(nombreDe(b), "es"));
  const quien = (id) => nombreDe(g.personas.find((x) => x.id === id));
  const pendientes = alumnos.filter((a) => H.pendiente(g.hab[a.id]));
  const correr = async (f, bien) => {
    setOcupado(true); setMsg({ t: "", mal: false });
    try { await f(); setMsg({ t: bien, mal: false }); setRechazando(null); setNota(""); await g.recargar(); } catch (e) { setMsg({ t: motivo(e), mal: true }); } finally { setOcupado(false); }
  };
  const aprobar = (a) => correr(() => api.resolver(a.id, g.hab[a.id], true), "Aprobado: " + nombreDe(a) + " ya ve lo nuevo.");
  const aprobarTodos = () => correr(async () => { for (const a of pendientes) await api.resolver(a.id, g.hab[a.id], true); }, "Aprobados los " + pendientes.length + " pedidos.");
  const rechazar = (a) => correr(() => api.resolver(a.id, g.hab[a.id], false, nota), "Rechazado. El profesor ve tu nota.");
  const verHistorial = async (a) => {
    if (historial[a.id]) { setHistorial(({ [a.id]: _, ...r }) => r); return; }
    try { const l = await api.registro(a.id); setHistorial((h) => ({ ...h, [a.id]: l })); } catch (e) { setMsg({ t: motivo(e), mal: true }); }
  };
  const profesores = [...new Set(alumnos.map((a) => a.docente || ""))].sort((x, y) => (x ? 0 : 1) - (y ? 0 : 1) || quien(x).localeCompare(quien(y), "es"));

  return (
    <div className="stagger" style={{ fontFamily: F }}>
      <Titulo sub="Lo que proponen los profesores no vale hasta que lo aprobás. Mientras tanto el alumno ve lo de antes.">Habilitaciones</Titulo>
      {msg.t && <Aviso mal={msg.mal}>{msg.t}</Aviso>}

      <p style={{ margin: "0 0 8px", fontSize: 10.5, letterSpacing: ".16em", textTransform: "uppercase", color: "#6a6a70" }}>Pedidos pendientes · {pendientes.length}</p>
      {!pendientes.length ? <Aviso>No hay pedidos esperando.</Aviso> : (
        <div style={{ display: "grid", gap: 10 }}>
          {pendientes.length > 1 && <button disabled={ocupado} onClick={aprobarTodos} style={{ ...boton("ok"), justifySelf: "start" }}>Aprobar los {pendientes.length}</button>}
          {pendientes.map((a) => {
            const p = H.pendiente(g.hab[a.id]), dif = H.diferencia(H.vigente(g.hab[a.id]).extras, p.extras);
            return (
              <div key={a.id} className="pedido" style={tarjeta}>
                <b style={{ fontSize: 15 }}>{nombreDe(a)}</b>
                <span style={{ fontSize: 12, color: "#8a8a90" }}> · lo pide {quien(p.por)}</span>
                <p style={{ margin: "6px 0 10px", fontSize: 13.5, color: "#f2d77a" }}>{H.resumen(dif)}</p>
                {rechazando === a.id ? (
                  <div style={{ display: "grid", gap: 8 }}>
                    <input aria-label="Nota para el profesor" value={nota} maxLength={200} onChange={(e) => setNota(e.target.value)} placeholder="Una nota corta para el profesor (opcional)"
                      style={{ padding: "9px 11px", borderRadius: 10, border: "1px solid #2a2a2e", background: "#0e0e10", color: "#ececec", fontSize: 14, fontFamily: F }} />
                    <div style={{ display: "flex", gap: 8 }}><button disabled={ocupado} onClick={() => rechazar(a)} style={boton("mal")}>Confirmar rechazo</button><button onClick={() => setRechazando(null)} style={boton()}>Cancelar</button></div>
                  </div>
                ) : (
                  <div style={{ display: "flex", gap: 8 }}><button className="aprobar" disabled={ocupado} onClick={() => aprobar(a)} style={boton("ok")}>Aprobar</button><button className="rechazar" onClick={() => setRechazando(a.id)} style={boton("mal")}>Rechazar</button></div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p style={{ margin: "24px 0 8px", fontSize: 10.5, letterSpacing: ".16em", textTransform: "uppercase", color: "#6a6a70" }}>Lo vigente, por profesor</p>
      {!alumnos.length ? <Aviso>Todavía no hay alumnos activos.</Aviso> : profesores.map((pid) => (
        <div key={pid || "sin"} style={{ ...tarjeta, marginBottom: 10 }}>
          <b style={{ fontSize: 14 }}>{pid ? quien(pid) : "Sin profesor asignado"}</b>
          {alumnos.filter((a) => (a.docente || "") === pid).map((a) => (
            <div key={a.id} style={{ borderTop: "1px solid #1f1f22", marginTop: 10, paddingTop: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 13.5, fontWeight: 600 }}>{nombreDe(a)}</span>
                <button onClick={() => verHistorial(a)} style={{ ...boton(), padding: "4px 10px", fontSize: 11.5 }}>{historial[a.id] ? "Ocultar historial" : "Historial"}</button>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}><Herramientas ids={H.vigente(g.hab[a.id]).extras} H={H} />{H.pendiente(g.hab[a.id]) && <Chip color="#f2d77a">⏳ Pendiente</Chip>}</div>
              {historial[a.id] && (
                <ul className="historial" style={{ margin: "8px 0 0", padding: 0, listStyle: "none", fontSize: 12, color: "#9a9aa0" }}>
                  {!historial[a.id].length ? <li>Sin movimientos.</li> : historial[a.id].map((l) => (
                    <li key={l.id} style={{ padding: "3px 0" }}>{new Date(l.en).toLocaleDateString("es-UY")} · {H.TIPOS_REGISTRO[l.tipo] || l.tipo} ({quien(l.por)}): {H.resumen(H.diferencia(l.de, l.extras))}{l.nota ? " — «" + l.nota + "»" : ""}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
