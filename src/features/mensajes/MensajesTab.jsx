// chat-1 (22-dic-2026, Mauro: «un espacio de comunicación dentro de la APK que permite al usuario mandar mensaje… al administrador o profesor y tener un chat»; reglas v20):
// la pestaña «Mensajes». El ALUMNO ve una sola conversación, la suya con su profesor y los administradores. El PROFESOR ve las de SUS alumnos y el ADMINISTRADOR las de todos,
// con lo no leído marcado, y puede empezar una nueva. Texto, fotos (📷, achicadas en el aparato) y notas de voz (🎤, hasta 45 s). La cuenta es public/cuenta/mensajes.js; la base, mensajes-datos.js (window.__MSG, de Puerta.jsx).
import { useEffect, useMemo, useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { Hilo } from "./Hilo.jsx";
import { Soporte } from "./Soporte.jsx";
import { useMsg } from "./useMensajes.js";

const boton = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 42, padding: "0 14px", borderRadius: 10, cursor: "pointer", background: "#121214", border: "1px solid #2a2a2e", color: "#ececec" };

function Marco({ titulo, onSalir, atras, children }) {
  return (
    <div data-mensajes-tab style={{ position: "fixed", inset: 0, zIndex: 2147483000, display: "flex", flexDirection: "column", background: "linear-gradient(160deg,#09090a 0%,#0f0f10 55%,#111113 100%)", color: "#ececec", fontFamily: UI_FONT }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", borderBottom: "1px solid #1f1f22" }}>
        <button data-mensajes-salir onClick={atras || onSalir} style={boton} aria-label="Volver">← {atras ? "Conversaciones" : "Salir"}</button>
        <b style={{ fontSize: 16, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{titulo}</b>
      </div>
      {children}
    </div>
  );
}

function Lista({ msg, onAbrir, irAProgramacion }) {
  const { M, api } = msg, [chats, setChats] = useState(null), [error, setError] = useState(""), [nuevo, setNuevo] = useState(null);
  useEffect(() => api.escucharLista(setChats, () => { setError("No se pudieron leer las conversaciones."); setChats([]); }), [api]);
  const hoy = Date.now();
  const abrirNuevo = async () => {
    setError("");
    try { setNuevo(M.alumnosDe(api.yo, await api.personas())); } catch (e) { setError("No se pudo leer la lista de alumnos."); }
  };
  const sinChat = useMemo(() => (nuevo || []).filter((a) => !(chats || []).some((c) => c.alumno === a.id)), [nuevo, chats]);
  return (
    <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: 12, display: "grid", gap: 8, alignContent: "start" }}>
      <p data-nota-programacion style={{ margin: "0 0 4px", fontSize: 12.5, lineHeight: 1.5, color: "#8a8a90" }}>
        Acá hablás con tus alumnos. ¿Algo no anda, o querés pedir un cambio de la app? Dejalo en{" "}
        <button onClick={irAProgramacion} style={{ background: "none", border: 0, padding: 0, color: "#2dd4bf", font: "inherit", textDecoration: "underline", cursor: "pointer" }}>🛠 Programación</button>:
        le llega al chat de programación y se resuelve en el panel.
      </p>
      {chats === null && <p style={{ color: "#8a8a90" }}>Cargando…</p>}
      {chats && chats.length === 0 && <p data-lista-vacia style={{ color: "#8a8a90", fontSize: 14, lineHeight: 1.5 }}>Todavía no hay conversaciones. Empezá una con «Escribirle a un alumno».</p>}
      {(chats || []).map((c) => {
        const sin = M.sinLeer(c, api.yo.id, false);
        return (
          <button key={c.id} data-conversacion={c.alumno} onClick={() => onAbrir({ id: c.alumno, nombre: c.nombre, docente: c.docente || "" })}
            style={{ ...boton, textAlign: "left", height: "auto", padding: "10px 14px", display: "grid", gap: 2, borderColor: sin ? "#2dd4bf" : "#2a2a2e" }}>
            <span style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><b style={{ fontSize: 15 }}>{sin && <span data-sin-leer aria-label="sin leer" style={{ color: "#2dd4bf" }}>● </span>}{c.nombre}</b><span style={{ fontSize: 11.5, color: "#7c7c82" }}>{M.horaDe(c.ultimoEn, hoy)}</span></span>
            <span style={{ fontSize: 13, fontWeight: 400, color: "#9a9aa0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.ultimo}</span>
          </button>
        );
      })}
      {error && <p role="alert" style={{ color: "#ff8a80", fontSize: 13, margin: 0 }}>{error}</p>}
      {nuevo === null
        ? <button data-escribir-nuevo onClick={abrirNuevo} style={{ ...boton, background: "#ececec", color: "#101012", justifySelf: "start" }}>＋ Escribirle a un alumno</button>
        : (
          <div data-nuevo style={{ display: "grid", gap: 6, marginTop: 6 }}>
            <b style={{ fontSize: 13, color: "#9a9aa0" }}>{sinChat.length ? "Elegí un alumno:" : "No hay alumnos sin conversación."}</b>
            {sinChat.map((a) => <button key={a.id} data-nuevo-alumno={a.id} onClick={() => onAbrir(a)} style={{ ...boton, textAlign: "left" }}>{a.nombre || "(sin nombre)"}</button>)}
            <button onClick={() => setNuevo(null)} style={{ ...boton, justifySelf: "start" }}>Cerrar</button>
          </div>)}
    </div>
  );
}

/** `previa`: el administrador mirando «como alumno»: se ve la pantalla pero no se escucha ni se manda nada. */
export function MensajesTab({ onSalir, previa = false, comoAlumno = false }) {
  const msg = useMsg(), [abierta, setAbierta] = useState(null), [sala, setSala] = useState("chats");
  if (!msg) return <Marco titulo="Mensajes" onSalir={onSalir}><p data-mensajes-no style={{ margin: 16, color: "#8a8a90", lineHeight: 1.5 }}>Los mensajes no están disponibles ahora. Revisá la conexión y volvé a entrar.</p></Marco>;
  const esAlumno = msg.api.yo.rol === "alumno";
  if (esAlumno || comoAlumno) {
    return (
      <Marco titulo="Mensajes con tu profesor" onSalir={onSalir}>
        <Hilo msg={msg} alumno={esAlumno ? msg.alumno : { id: "previa", nombre: "", docente: "" }} previa={previa || !esAlumno}
          aviso="Lo que escribas lo ven tu profesor y los administradores de BandoMaps." />
      </Marco>
    );
  }
  if (abierta) {
    return (
      <Marco titulo={abierta.nombre || "Conversación"} onSalir={onSalir} atras={() => setAbierta(null)}>
        <Hilo key={abierta.id} msg={msg} alumno={abierta} previa={previa} aviso="La ven el alumno, su profesor y los administradores." />
      </Marco>
    );
  }
  // El equipo (profesor y administrador): sus conversaciones con los alumnos y, aparte, lo que le deja al chat de programación (soporte-1, reglas v22).
  return (
    <Marco titulo="Mensajes" onSalir={onSalir}>
      <div role="tablist" style={{ display: "flex", gap: 8, padding: "10px 12px 0" }}>
        {[["chats", "💬 Conversaciones"], ["soporte", "🛠 Programación"]].map(([id, r]) => (
          <button key={id} role="tab" aria-selected={sala === id} data-sala={id} onClick={() => setSala(id)}
            style={{ ...boton, flex: 1, borderColor: sala === id ? "#2dd4bf" : "#2a2a2e", background: sala === id ? "#10262a" : "#121214" }}>{r}</button>
        ))}
      </div>
      {sala === "soporte" ? <Soporte msg={msg} previa={previa} /> : <Lista msg={msg} onAbrir={setAbierta} irAProgramacion={() => setSala("soporte")} />}
    </Marco>
  );
}
