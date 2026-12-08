// EscuelaTab.jsx (escuela-2, 8-dic-2026; escuela-2: una sola sesión de la escuela para los dos, cada uno elige quién es) — 🎓 Mi clase: al terminar de practicar, la clase va a la escuela de los chicos.
//
// Mauro, 8-dic-2026: «un registro de la clase tomada, del tiempo de lo que trabajó, que se guarde como evolución dentro de la escuela para dejar registro
// sellado del proceso… que se suscriba a una propuesta de aprendizaje musical… que vaya junto con una ficha para los padres».
// Lo que se practicó lo junta Puerta.jsx (`window.__CLASE`); la cuenta es shared/clase.js; la escuela se usa SÓLO por su contrato (public/cuenta/escuela.js).
// Se entra una vez por aparato: con la cuenta de la CASA de la escuela (Mauro, 8-dic: «es una sola sesión y cada uno elige quién es»), arriba están
// los chicos y viene elegido el que se llama como la cuenta de BandoMaps; con la cuenta de un chico, es sólo él. En «Ver como» (vista previa) no se guarda nada.
import { useCallback, useEffect, useState } from "react";
import { UI_FONT, uiPlay, uiLabel } from "../../shared/ui/tema.js";
import { MODALIDADES, resumenClase, hoyLocal, chicoPorNombre } from "../../shared/clase.js";

const caja = { background: "#141416", border: "1px solid #26262b", borderRadius: 14, padding: 16 };
const campo = { width: "100%", boxSizing: "border-box", padding: "10px 12px", borderRadius: 10, border: "1px solid #2a2a2e", background: "#0e0e10", color: "#ececec", fontSize: 15, fontFamily: UI_FONT, margin: "4px 0 10px" };
const NOMBRES = { acordeon: "Acordeón", bandoneon: "Bandoneón", ejecucion: "Ejecución", guiada: "Práctica guiada", cancion: "Canciones", entrenador: "Entrenador", codigo: "El Código", teoria: "Teoría", chord: "Acorde", prog: "Progresión", biblioteca: "Biblioteca", circle: "Quintas", colors: "Colores", modos: "Modos" };
const CARAS = [[1, "😕", "Me costó"], [2, "🙂", "Bien"], [3, "😄", "¡Muy bien!"]];
const cargar = (ruta) => import(/* @vite-ignore */ ruta);
const leerClase = () => (window.__CLASE ? window.__CLASE.leer() : { inicio: Date.now(), p: {}, canciones: [] });

export function EscuelaTab({ previa = false }) {
  const [api, setApi] = useState(null), [sesion, setSesion] = useState(undefined), [chico, setChico] = useState(null), [deHoy, setDeHoy] = useState(null);
  const [error, setError] = useState(""), [mail, setMail] = useState(""), [clave, setClave] = useState(""), [ocupado, setOcupado] = useState(false);
  const [clase, setClase] = useState(leerClase), [modalidad, setModalidad] = useState(""), [autoeval, setAutoeval] = useState(0), [comentario, setComentario] = useState("");
  const [hecho, setHecho] = useState(""), [elegido, setElegido] = useState(null);

  // La clase en curso se relee cada 10 s (mientras se mira esta pestaña).
  useEffect(() => { const t = setInterval(() => setClase(leerClase()), 10000); return () => clearInterval(t); }, []);

  // El contrato de la escuela y su sesión
  useEffect(() => {
    let vivo = true, des = () => {};
    cargar("/cuenta/escuela.js").then((m) => m.abrir()).then((a) => { if (!vivo) return; setApi(a); des = a.estado((s) => vivo && setSesion(s)); })
      .catch((e) => vivo && setError("No se pudo abrir la escuela: " + ((e && e.message) || "sin conexión") + "."));
    return () => { vivo = false; try { des(); } catch (e) { /* ya estaba cerrado */ } };
  }, []);
  useEffect(() => {
    if (!api || !sesion) { setChico(null); setDeHoy(null); setElegido(null); return; }
    let vivo = true;
    api.miChico().then((c) => {
      if (!vivo) return; setChico(c); setError("");
      setElegido(c.compartida ? chicoPorNombre(c.chicos, window.__USUARIO) : c.kidId);
    }).catch((e) => vivo && setError((e && e.message) || "No se pudo leer la cuenta de la escuela."));
    return () => { vivo = false; };
  }, [api, sesion]);
  // Lo que la escuela propone hoy, para el chico elegido
  useEffect(() => {
    setDeHoy(null); if (!api || !elegido) return;
    let vivo = true;
    api.musicaDeHoy(hoyLocal(), elegido).then((h) => vivo && setDeHoy(h)).catch(() => {});
    return () => { vivo = false; };
  }, [api, elegido]);
  const chicos = (chico && chico.compartida && chico.chicos) || [];
  const quien = chico ? (chico.compartida ? chicos.find((c) => c.kidId === elegido) : chico) : null;

  const r = resumenClase({ ...clase, fin: Date.now() }, modalidad || (deHoy && deHoy.modalidad) || "");
  const entrar = useCallback(async (e) => {
    e.preventDefault(); if (!api) return; setOcupado(true); setError("");
    try { await api.entrar(mail.trim(), clave); setClave(""); } catch (x) { setError("No se pudo entrar: revisá el mail y la contraseña de la escuela."); }
    setOcupado(false);
  }, [api, mail, clave]);
  const guardar = useCallback(async () => {
    if (!api || !chico || !elegido || previa) return;
    const c = leerClase(), rr = resumenClase({ ...c, fin: Date.now() }, r.musica.modalidad);
    setOcupado(true); setError("");
    try {
      await api.registrarClase({ fecha: hoyLocal(), minutos: rr.minutos, comentario: comentario.trim(), autoeval: autoeval || undefined, musica: rr.musica, kidId: elegido });
      if (window.__CLASE) window.__CLASE.reiniciar();
      setClase(leerClase()); setComentario(""); setAutoeval(0); setModalidad("");
      setHecho("✓ Guardada en la escuela: " + rr.minutos + " min de " + (MODALIDADES.find((m) => m.id === rr.musica.modalidad) || {}).nombre + ". Esta noche queda sellada.");
    } catch (x) {
      const c2 = (x && x.code) || "";
      setError(c2 === "permission-denied" ? "La escuela no lo permitió: esta cuenta de la escuela no puede guardar la clase de ese chico." : "No se pudo guardar: " + ((x && x.message) || "sin conexión") + ". Probá de nuevo; la clase sigue acá.");
    }
    setOcupado(false);
  }, [api, chico, elegido, previa, comentario, autoeval, r.musica.modalidad]);

  const herr = Object.entries(r.musica.herramientas).sort((a, b) => b[1] - a[1]);
  const bien = r.musica.ejercicios.reduce((s, e) => s + e.a, 0), mal = r.musica.ejercicios.reduce((s, e) => s + e.f, 0);

  return (
    <div style={{ fontFamily: UI_FONT, color: "#ececec", display: "flex", flexDirection: "column", gap: 14, maxWidth: 640 }}>
      <div style={caja}>
        <div style={{ ...uiLabel, marginBottom: 6 }}>🎓 Mi clase</div>
        <p style={{ margin: "0 0 4px", fontSize: 26, fontWeight: 800 }}>{r.minutos} min</p>
        <p style={{ margin: 0, fontSize: 13, color: "#9a9aa0" }}>Desde las {new Date(r.musica.inicio).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}{r.musica.instrumento ? " · " + r.musica.instrumento : ""}</p>
        {herr.length > 0 && <ul style={{ margin: "10px 0 0", paddingLeft: 18, fontSize: 14, lineHeight: 1.6 }}>{herr.map(([k, v]) => <li key={k}>{NOMBRES[k] || k}: {Math.max(1, Math.round(v))} min</li>)}</ul>}
        {r.musica.ejercicios.length > 0 && <p style={{ margin: "8px 0 0", fontSize: 14 }}>Ejercicios: {bien} bien · {mal} para mejorar</p>}
        {r.musica.canciones.length > 0 && <p style={{ margin: "6px 0 0", fontSize: 14 }}>Canciones: {r.musica.canciones.join(", ")}</p>}
        {!r.hayAlgo && <p style={{ margin: "10px 0 0", fontSize: 13, color: "#9a9aa0" }}>Todavía no hay práctica en esta clase. Tocá un rato y volvé acá al terminar.</p>}
      </div>

      {sesion === null && (
        <form onSubmit={entrar} style={caja}>
          <div style={{ ...uiLabel, marginBottom: 6 }}>Entrar a la escuela (una sola vez en este aparato)</div>
          <p style={{ margin: "0 0 8px", fontSize: 13, color: "#9a9aa0" }}>Con la cuenta de la casa de la escuela (la que comparten los chicos), no la de BandoMaps.</p>
          <input type="email" autoComplete="username" placeholder="Mail de la escuela" value={mail} onChange={(e) => setMail(e.target.value)} style={campo} />
          <input type="password" autoComplete="current-password" placeholder="Contraseña de la escuela" value={clave} onChange={(e) => setClave(e.target.value)} style={campo} />
          <button type="submit" disabled={ocupado || !mail || !clave} style={uiPlay(true)}>{ocupado ? "Entrando…" : "Entrar"}</button>
        </form>
      )}

      {sesion && chico && (
        <div style={caja}>
          {chico.compartida && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ ...uiLabel, marginBottom: 8 }}>¿Quién tomó la clase?</div>
              <div role="group" aria-label="Quién tomó la clase" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {chicos.map((c) => (
                  <button key={c.kidId} type="button" onClick={() => setElegido(c.kidId)} aria-pressed={elegido === c.kidId} className="chico-clase"
                    style={{ ...uiPlay(elegido === c.kidId), padding: "10px 18px", fontSize: 15 }}>{c.alias}</button>
                ))}
              </div>
            </div>
          )}
          {deHoy && <p style={{ margin: "0 0 10px", fontSize: 14 }}>📘 Hoy la escuela propone: <b>{deHoy.titulo}</b></p>}
          <div style={{ ...uiLabel, marginBottom: 8 }}>¿Qué fue esta clase?</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {MODALIDADES.map((m) => (
              <button key={m.id} type="button" onClick={() => setModalidad(m.id)} aria-pressed={r.musica.modalidad === m.id} title={m.texto}
                style={{ ...uiPlay(r.musica.modalidad === m.id), padding: "9px 14px", fontSize: 13.5 }}>{m.nombre}{r.sugerida === m.id && !modalidad ? " ✦" : ""}</button>
            ))}
          </div>
          <div style={{ ...uiLabel, margin: "14px 0 8px" }}>¿Cómo te fue?</div>
          <div style={{ display: "flex", gap: 8 }}>
            {CARAS.map(([v, cara, t]) => (
              <button key={v} type="button" onClick={() => setAutoeval(v)} aria-pressed={autoeval === v} aria-label={t}
                style={{ ...uiPlay(autoeval === v), fontSize: 22, padding: "6px 14px" }}>{cara}</button>
            ))}
          </div>
          <div style={{ ...uiLabel, margin: "14px 0 4px" }}>Algo que quieras contar (si querés)</div>
          <textarea value={comentario} onChange={(e) => setComentario(e.target.value.slice(0, 600))} rows={3} style={{ ...campo, resize: "vertical" }} placeholder="Qué aprendí, qué me costó, qué inventé…" />
          <button type="button" onClick={guardar} disabled={ocupado || previa || !r.hayAlgo || !elegido} style={{ ...uiPlay(true), padding: "12px 20px", fontSize: 15 }}>
            {ocupado ? "Guardando…" : !elegido ? "Elegí quién sos" : "🎓 Terminé la clase de " + ((quien && quien.alias) || "")}
          </button>
          {previa && <p style={{ margin: "8px 0 0", fontSize: 12.5, color: "#9a9aa0" }}>Vista previa: no se guarda nada.</p>}
          <p style={{ margin: "12px 0 0", fontSize: 12, color: "#7c7c82" }}>Cuenta de la escuela: {chico.compartida ? "la de la casa" : chico.alias || sesion.mail} · <button type="button" onClick={() => api.salir()} style={{ background: "none", border: "none", color: "#9a9aa0", textDecoration: "underline", cursor: "pointer", padding: 0, fontSize: 12 }}>salir</button></p>
        </div>
      )}

      {hecho && <p role="status" style={{ margin: 0, fontSize: 14, color: "#3ddc84" }}>{hecho}</p>}
      {error && <p role="alert" style={{ margin: 0, fontSize: 14, color: "#e08a84" }}>{error}{sesion && !chico ? " " : ""}{sesion && !chico && api && <button type="button" onClick={() => api.salir()} style={{ marginLeft: 6, background: "none", border: "none", color: "#e08a84", textDecoration: "underline", cursor: "pointer", padding: 0 }}>Salir de esa cuenta</button>}</p>}
      {sesion === undefined && !error && <p style={{ margin: 0, fontSize: 13, color: "#9a9aa0" }}>Abriendo la escuela…</p>}
    </div>
  );
}
