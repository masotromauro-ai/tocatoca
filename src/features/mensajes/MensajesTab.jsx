// MensajesTab-3 (22-dic-2026, interfaz-1): el equipo la ve dentro de la app (con su navegación a la vista) y el administrador distingue alumnos de profesores; el profesor tiene además su
// conversación con la administración (chats/{su uid}: las reglas v20 ya se la daban). chat-1 (22-dic-2026, Mauro: «un espacio de comunicación dentro de la APK… y tener un chat»; reglas v20):
// el ALUMNO ve una sola conversación, la suya con su profesor y los administradores. Texto, fotos (📷, achicadas en el aparato) y notas de voz (🎤, hasta 45 s).
// La cuenta es public/cuenta/mensajes.js; la base, mensajes-datos.js (window.__MSG, de Puerta.jsx). La escucha de la lista es una sola y viene de App.jsx (`chats`, useChats).
import { useEffect, useState } from "react";
import { UI_FONT, TONO, COLOR_ROL } from "../../shared/ui/tema.js";
import { Hilo } from "./Hilo.jsx";
import { Soporte } from "./Soporte.jsx";
import { useMsg } from "./useMensajes.js";

const boton = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 42, padding: "0 14px", borderRadius: 10, cursor: "pointer", background: "transparent", border: `1px solid ${TONO.linea}`, color: TONO.texto };

/** El alumno: a pantalla entera, como cualquier chat. */
function Marco({ titulo, onSalir, children }) {
  return (
    <div data-mensajes-tab style={{ position: "fixed", inset: 0, zIndex: 2147483000, display: "flex", flexDirection: "column", background: TONO.fondo, color: TONO.texto, fontFamily: UI_FONT }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderBottom: `1px solid ${TONO.linea}` }}>
        <button data-mensajes-salir onClick={onSalir} style={{ ...boton, border: 0, padding: "0 8px 0 2px" }}>‹ Inicio</button>
        <b style={{ fontSize: 16, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{titulo}</b>
      </div>
      {children}
    </div>
  );
}

function Fila({ c, rol, titulo, onAbrir, hora }) {
  const color = COLOR_ROL[rol] || COLOR_ROL.alumno;
  return (
    <button data-conversacion={c.alumno} data-rol={rol} onClick={onAbrir} style={{ ...boton, textAlign: "left", height: "auto", padding: "11px 14px", display: "flex", gap: 12, alignItems: "center", background: TONO.carta, borderColor: c.sin ? TONO.acento : TONO.linea }}>
      <span aria-hidden data-no-traducir style={{ width: 38, height: 38, borderRadius: rol === "alumno" ? "50%" : 12, background: color + "22", color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 700, flexShrink: 0 }}>{(titulo || c.nombre || "?").charAt(0).toUpperCase()}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
          <b {...(titulo ? {} : { "data-nombre": "" })} style={{ fontSize: 15 }}>{titulo || c.nombre}</b><span style={{ fontSize: 12, fontWeight: 400, color: TONO.tenue }}>{hora}</span></span>
        <span data-no-traducir style={{ display: "block", fontSize: 13, fontWeight: 400, color: c.sin ? TONO.texto : TONO.suave, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.ultimo}</span>
      </span>
      {c.sin && <span data-sin-leer role="img" aria-label="sin leer" style={{ width: 9, height: 9, borderRadius: "50%", background: TONO.acento, flexShrink: 0 }} />}
    </button>
  );
}

function Lista({ msg, chats, onAbrir, irAProgramacion, previa }) {
  const { M, api } = msg, admin = api.yo.rol === "admin" && !previa;
  const [personas, setPersonas] = useState(null), [nuevo, setNuevo] = useState(false), [error, setError] = useState("");
  const pedir = async () => { try { setPersonas(await api.personas()); } catch (e) { setError("No se pudo leer la lista de alumnos."); } };
  useEffect(() => { if (admin) pedir(); }, [api, admin]);   // eslint-disable-line react-hooks/exhaustive-deps
  const lista = previa ? [] : chats.lista, hoy = Date.now();
  const profesores = M.profesoresDe(api.yo, personas), esProfe = (id) => (personas || []).some((p) => p.id === id && p.rol !== "alumno");
  const grupos = admin ? [["alumno", "Alumnos", (lista || []).filter((c) => !esProfe(c.alumno))], ["docente", "Profesores", (lista || []).filter((c) => esProfe(c.alumno))]] : [["alumno", "Tus alumnos", lista || []]];
  const sinChat = [...M.alumnosDe(api.yo, personas), ...profesores].filter((a) => !(lista || []).some((c) => c.alumno === a.id));
  const propio = api.yo.rol === "docente" && !previa;
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {propio && <Fila c={chats.propio || { alumno: api.yo.id, ultimo: "" }} rol="admin" titulo="Administración" hora={chats.propio ? M.horaDe(chats.propio.ultimoEn, hoy) : ""} onAbrir={() => onAbrir({ id: api.yo.id, nombre: api.yo.nombre || "", docente: api.yo.docente || "", titulo: "Administración" })} />}
      {lista === null && <p style={{ color: TONO.suave }}>Cargando…</p>}
      {lista && lista.length === 0 && <p data-lista-vacia style={{ color: TONO.suave, fontSize: 14, lineHeight: 1.5, margin: "4px 0" }}>Todavía no hay conversaciones.</p>}
      {grupos.map(([rol, rotulo, l]) => l.length > 0 && (
        <section key={rol} data-grupo-chats={rol} style={{ display: "grid", gap: 8, marginTop: 6 }}>
          <h3 style={{ margin: "6px 0 0", fontSize: 13.5, fontWeight: 650, color: COLOR_ROL[rol] }}>{rotulo}</h3>
          {l.map((c) => <Fila key={c.id} c={c} rol={rol} hora={M.horaDe(c.ultimoEn, hoy)} onAbrir={() => onAbrir({ id: c.alumno, nombre: c.nombre, docente: c.docente || "", equipo: rol === "docente" })} />)}
        </section>
      ))}
      {(error || chats.error) && <p role="alert" style={{ color: TONO.mal, fontSize: 13, margin: 0 }}>{error || chats.error}</p>}
      {!nuevo
        ? <button data-escribir-nuevo onClick={() => { setNuevo(true); if (!personas) pedir(); }} style={{ ...boton, background: TONO.texto, color: "#101012", justifySelf: "start", marginTop: 8 }}>＋ Nueva conversación</button>
        : (
          <div data-nuevo style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8, alignItems: "center" }}>
            <b style={{ fontSize: 13.5, color: TONO.suave, width: "100%" }}>{personas === null ? "Cargando…" : sinChat.length ? "¿Con quién?" : "Ya tenés una conversación con cada uno."}</b>
            {sinChat.map((a) => <button key={a.id} data-nuevo-alumno={a.id} onClick={() => onAbrir(a)} style={{ ...boton, color: COLOR_ROL[a.equipo ? "docente" : "alumno"] }}><span data-nombre>{a.nombre || "—"}</span></button>)}
            <button onClick={() => setNuevo(false)} style={{ ...boton, border: 0, color: TONO.suave }}>Cerrar</button>
          </div>)}
      <p data-nota-programacion style={{ margin: "18px 0 0", fontSize: 13, lineHeight: 1.5, color: TONO.tenue }}>
        ¿Algo no anda, o querés pedir un cambio de la app? Dejalo en{" "}
        <button onClick={irAProgramacion} style={{ background: "none", border: 0, padding: 0, color: TONO.acento, font: "inherit", textDecoration: "underline", cursor: "pointer" }}>Programación</button>:
        le llega al chat de programación y se resuelve en el panel.
      </p>
    </div>
  );
}

/** `previa`: el administrador mirando «como alumno» o «como profesor»: se ve la pantalla pero no se escucha ni se manda nada. */
export function MensajesTab({ sala0 = "chats", onSalir, previa = false, comoAlumno = false, chats = { lista: [], propio: null }, espera = false }) {
  const msg = useMsg(), [abierta, setAbierta] = useState(null), [sala, setSala] = useState(sala0);
  const no = <p data-mensajes-no style={{ margin: 16, color: TONO.suave, lineHeight: 1.5 }}>Los mensajes no están disponibles ahora. Revisá la conexión y volvé a entrar.</p>;
  const alumno = comoAlumno || (msg && msg.api.yo.rol === "alumno");
  if (alumno) {
    const suyo = msg && msg.api.yo.rol === "alumno";
    return (
      <Marco titulo={espera ? "BandoMaps" : "Tu profesor"} onSalir={onSalir}>
        {!msg ? no : <Hilo msg={msg} alumno={suyo ? msg.alumno : { id: "previa", nombre: "", docente: "" }} previa={previa || !suyo} soloTexto={espera} aviso={espera ? "Lo que escribas lo ven los administradores y, cuando te lo asignen, tu profesor." : "Lo que escribas lo ven tu profesor y los administradores de BandoMaps."} />}
      </Marco>
    );
  }
  return (
    <div data-mensajes-tab style={{ fontFamily: UI_FONT, color: TONO.texto }}>
      {!msg ? no : abierta ? (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <button data-mensajes-salir onClick={() => setAbierta(null)} style={boton}>‹ Conversaciones</button>
            <b {...(abierta.titulo ? {} : { "data-nombre": "" })} style={{ fontSize: 17 }}>{abierta.titulo || abierta.nombre || "Conversación"}</b>
          </div>
          <div style={{ height: "calc(100dvh - 210px)", minHeight: 340, display: "flex", flexDirection: "column", background: TONO.carta, border: `1px solid ${TONO.linea}`, borderRadius: 16, overflow: "hidden" }}>
            <Hilo key={abierta.id} msg={msg} alumno={abierta} previa={previa} aviso={abierta.equipo || abierta.titulo ? "La ven el profesor y los administradores." : "La ven el alumno, su profesor y los administradores."} />
          </div>
        </>
      ) : (
        <>
          <h2 style={{ fontSize: 24, fontWeight: 750, letterSpacing: "-0.02em", margin: "4px 0 14px" }}>Mensajes</h2>
          <div role="tablist" style={{ display: "flex", gap: 4, marginBottom: 14, borderBottom: `1px solid ${TONO.linea}` }}>
            {[["chats", "Conversaciones"], ["soporte", "Programación"]].map(([id, r]) => (
              <button key={id} role="tab" aria-selected={sala === id} data-sala={id} onClick={() => setSala(id)}
                style={{ ...boton, border: 0, borderBottom: `2px solid ${sala === id ? TONO.acento : "transparent"}`, borderRadius: 0, color: sala === id ? TONO.texto : TONO.suave }}>{r}</button>
            ))}
          </div>
          {sala === "soporte" ? <Soporte msg={msg} previa={previa} /> : <Lista msg={msg} chats={chats} previa={previa} onAbrir={setAbierta} irAProgramacion={() => setSala("soporte")} />}
        </>
      )}
    </div>
  );
}
