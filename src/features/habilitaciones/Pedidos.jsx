// Pedidos-1 (26-dic-2026, Mauro: «en ese momento se charla con él… se le asigna al profesor, y todo eso lo realiza un administrador»): arriba de «Personas», quien probó el sitio y pidió
// ser alumno (o profesor). El administrador le escribe, le elige profesor y lo aprueba sin salir de la app. La cuenta: public/cuenta/usuarios.js (`esPendiente`, `aprobacion`).
import { useState } from "react";
import { motivo, niveles } from "../../shared/useHabilitaciones.js";
import { TONO } from "../../shared/ui/tema.js";
import { F, tarjeta, boton, nombreDe, Aviso, Cara, Chip } from "./habUi.jsx";

export const pideEntrar = (p) => p.activo !== true && !!p.pidio && !p.rechazado;

function Pedido({ p, profes, chat, hilo, recargar }) {
  const { api } = window.__HAB, N = niveles(), profesor = p.pidio === "docente";
  const [docente, setDocente] = useState(""), [charla, setCharla] = useState(false), [seguro, setSeguro] = useState(false);
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState("");
  const correr = async (f) => {
    setOcupado(true); setMsg("");
    try { await f(); await recargar(); } catch (e) { setMsg(motivo(e)); setOcupado(false); }
  };
  return (
    <div data-pedido={p.id} style={{ ...tarjeta, borderColor: TONO.aviso + "66" }}>
      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <Cara nombre={nombreDe(p)} rol={p.pidio} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <b data-nombre style={{ fontSize: 15.5 }}>{nombreDe(p)}</b>
          <span style={{ display: "block", fontSize: 13, color: TONO.suave }}><span>{profesor ? "Quiere ser profesor" : "Quiere ser alumno"}</span>{!profesor && N && N.nivelValido(p.nivel) && <> · <span>{N.etiquetaNivel(p.nivel)}</span></>}</span>
          <span data-no-traducir style={{ display: "block", fontSize: 13, color: TONO.tenue, overflowWrap: "anywhere" }}>{p.mail}</span>
        </div>
        {chat && chat.sin && <Chip color={TONO.acento}>Te escribió</Chip>}
      </div>
      {!profesor && (
        <label style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 12, fontSize: 13, color: TONO.suave }}><span>Profesor:</span>
          <select data-pedido-profesor value={docente} disabled={ocupado} onChange={(e) => setDocente(e.target.value)} style={{ padding: "9px 10px", borderRadius: 9, border: `1px solid ${TONO.linea}`, background: "#0e0e10", color: TONO.texto, fontSize: 14, fontFamily: F }}>
            <option value="">Elegir después</option>
            {profes.map((x) => <option key={x.id} value={x.id}>{nombreDe(x)}{x.rol === "admin" ? " (administrador)" : ""}</option>)}
          </select>
        </label>
      )}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button data-aprobar disabled={ocupado} onClick={() => correr(() => api.aprobar(p, { rol: p.pidio, docente }))} style={{ ...boton("ok"), minHeight: 40 }}>{profesor ? "Aprobar como profesor" : "Aprobar como alumno"}</button>
        {hilo && <button data-charlar aria-expanded={charla} onClick={() => setCharla((x) => !x)} style={{ ...boton(), minHeight: 40 }}>{charla ? "Cerrar" : "Escribirle"}</button>}
        {seguro
          ? <><button data-rechazar-si disabled={ocupado} onClick={() => correr(() => api.rechazar(p))} style={{ ...boton("mal"), minHeight: 40 }}>Sí, rechazar</button><button onClick={() => setSeguro(false)} style={{ ...boton(), minHeight: 40 }}>Cancelar</button></>
          : <button data-rechazar onClick={() => setSeguro(true)} style={{ ...boton("mal"), minHeight: 40, marginLeft: "auto" }}>Rechazar</button>}
      </div>
      {charla && <div data-pedido-hilo style={{ height: "min(56dvh,460px)", display: "flex", flexDirection: "column", marginTop: 12, border: `1px solid ${TONO.linea}`, borderRadius: 12, overflow: "hidden" }}>{hilo({ id: p.id, nombre: p.nombre || nombreDe(p), docente: "", pendiente: true })}</div>}
      {msg && <Aviso mal>{msg}</Aviso>}
    </div>
  );
}

export function Pedidos({ personas, profes, chats, hilo, recargar }) {
  const l = personas.filter(pideEntrar).sort((a, b) => (a.creado || 0) - (b.creado || 0));
  if (!l.length) return null;
  return (
    <section data-pedidos style={{ marginBottom: 24 }}>
      <h3 style={{ margin: "0 0 8px", fontSize: 13.5, fontWeight: 650, color: TONO.aviso }}>Piden entrar</h3>
      <div style={{ display: "grid", gap: 8 }}>
        {l.map((p) => <Pedido key={p.id} p={p} profes={profes} chat={(chats || []).find((c) => c.alumno === p.id)} hilo={hilo} recargar={recargar} />)}
      </div>
    </section>
  );
}
