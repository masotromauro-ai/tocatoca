// ContenidoTab-1 (7-dic-2026) — Administración → Contenido (etapa 5 de PROPUESTA-ALUMNO-ADMIN.md): las canciones que cargaron los alumnos para revisar y publicar,
// las que carga el propio administrador y las digitaciones (qué dedo en cada paso de la Práctica guiada). Las canciones que vienen en el código no se editan acá.
// Se lee y se escribe por `window.__CONT.api` (public/cuenta/contenido-datos.js); el editor es el mismo que usan los alumnos (shared/canciones).
import { useState, useEffect, useCallback } from "react";
import { useCanciones } from "../../shared/canciones/useCanciones.js";
import { EditorCancion } from "../../shared/canciones/EditorCancion.jsx";
import { CANCIONES } from "../../shared/bandoneon/canciones.js";

const F = "'DM Sans',system-ui,sans-serif";
const tarjeta = { background: "#131315", border: "1px solid #2a2a2e", borderRadius: 14, padding: "12px 14px", marginBottom: 8 };
const boton = (claro) => ({ fontFamily: F, fontSize: 13, fontWeight: 600, minHeight: 40, padding: "0 12px", borderRadius: 9, cursor: "pointer", border: "1px solid #2a2a2e", background: claro ? "#ececec" : "#121214", color: claro ? "#101012" : "#d6d6da" });
const Sec = ({ children }) => <p style={{ fontSize: 14, fontWeight: 700, color: "#cfcfd4", margin: "22px 0 8px", fontFamily: F }}>{children}</p>;

export function ContenidoTab() {
  const bd = useCanciones();
  const [editor, setEditor] = useState(null), [guardando, setGuardando] = useState(false), [fallo, setFallo] = useState("");
  const [dig, setDig] = useState(null), [digFallo, setDigFallo] = useState("");
  const api = bd.api;
  const [comp, setComp] = useState(null);   // la canción que se está compartiendo: { c, gente (null mientras carga), sel (Set de uid), error }
  const cargarDig = useCallback(async () => { if (!api) return; try { setDig(await api.digitaciones()); setDigFallo(""); } catch (e) { setDigFallo("No se pudieron traer las digitaciones."); } }, [api]);
  useEffect(() => { cargarDig(); }, [cargarDig]);
  if (!api) return <p style={{ fontFamily: F, fontSize: 13, color: "#9a9aa0" }}>El contenido no está disponible: la base no se cargó.</p>;

  const raw = (c) => ({ id: c.dbId, dueno: c.dueno, duenoNombre: c.duenoNombre, creada: c.creada, publicada: c.publicada, para: c.para || [] });
  const hacer = async (f) => {
    setGuardando(true); setFallo("");
    try { await f(); await bd.recargar(); } catch (e) { setFallo(e && e.code === "permission-denied" ? "La base no lo permitió: faltan publicar las reglas nuevas (firestore.rules v7)." : "No se pudo. Probá de nuevo."); throw e; } finally { setGuardando(false); }
  };
  const guardar = (c) => hacer(() => api.guardar(c, editor.previa ? raw(editor.previa) : null)).then(() => setEditor(null)).catch(() => {});
  const publicar = (c, v) => (!v || window.confirm("Va a poder verla cualquier persona con cuenta. ¿Está en dominio público o hay permiso para publicarla?")) && hacer(() => api.publicar({ id: c.dbId, ...sinMarcas(c) }, v)).catch(() => {});
  const borrar = (c) => { if (window.confirm(`¿Borrar «${c.titulo}»?`)) hacer(() => api.borrar({ id: c.dbId, dueno: c.dueno })).catch(() => {}); };
  // Quién ve una canción: el administrador elige personas (las que tienen cuenta activa); sin nadie, vuelve a ser privada
  const abrirComp = async (c) => {
    setComp({ c, gente: null, sel: new Set(c.para || []), error: "" });
    try {
      const h = window.__HAB; if (!h) throw new Error("sin base");
      const todos = await h.api.personas();
      const gente = todos.filter((p) => p.activo === true && p.id !== c.dueno).sort((a, b) => nombre(a).localeCompare(nombre(b), "es"));
      setComp((x) => x && x.c.id === c.id ? { ...x, gente } : x);
    } catch (e) { setComp((x) => x && { ...x, gente: [], error: "No se pudo traer la lista de personas." }); }
  };
  const marcar = (uid) => setComp((x) => { const sel = new Set(x.sel); sel.has(uid) ? sel.delete(uid) : sel.add(uid); return { ...x, sel }; });
  const guardarComp = () => hacer(() => api.compartir({ id: comp.c.dbId, ...sinMarcas(comp.c) }, [...comp.sel])).then(() => setComp(null)).catch(() => {});
  const quitarDig = async (id) => { try { await api.guardarDigitacion(id, ""); await cargarDig(); } catch (e) { setDigFallo("No se pudo quitar."); } };

  if (editor) return (
    <div style={{ maxWidth: 560 }}>
      <EditorCancion previa={editor.previa} guardando={guardando} onGuardar={guardar} onCancelar={() => { setEditor(null); setFallo(""); }}
        aviso={editor.previa && editor.previa.dueno !== bd.yoId ? `La subió ${editor.previa.duenoNombre || "un alumno"}. Si la corregís, sigue siendo suya y mantiene su estado (${editor.previa.publicada ? "publicada" : "sin publicar"}).` : "Queda PRIVADA: la ves vos. Después elegís con quién compartirla (🔒 Quién la ve) o la publicás para todos."} />
      {fallo && <p role="alert" style={{ color: "#e08a84", fontSize: 13 }}>{fallo}</p>}
    </div>
  );

  const porRevisar = bd.deBase.filter((c) => !c.publicada), publicadas = bd.deBase.filter((c) => c.publicada);
  const fila = (c, revisar) => (
    <div key={c.id} className="fila-contenido" style={tarjeta}>
      <b style={{ fontSize: 15 }}>{c.titulo}</b>
      <span style={{ display: "block", fontSize: 12, color: "#8a8a90", margin: "3px 0 8px" }}>{[c.autor, `${(c.notas || []).length} notas`, c.dueno === bd.yoId ? "tuya" : `de ${c.duenoNombre || "un alumno"}`, c.publicada ? "pública para todos" : c.para && c.para.length ? `🔒 compartida con ${c.para.length}` : "🔒 privada"].filter(Boolean).join(" · ")}</span>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {(c.publicada || !(c.para && c.para.length)) && <button style={boton(false)} disabled={guardando} onClick={() => publicar(c, !c.publicada)}>{c.publicada ? "Sacar de publicadas (volver a privada)" : "Publicar para TODOS"}</button>}
        {!c.publicada && <button style={boton(revisar)} disabled={guardando} onClick={() => abrirComp(c)} aria-label={"Quién ve " + c.titulo}>🔒 Quién la ve</button>}
        <button style={boton(false)} disabled={guardando} onClick={() => setEditor({ previa: c })}>✎ Corregir</button>
        <button style={{ ...boton(false), color: "#e08a84" }} disabled={guardando} onClick={() => borrar(c)}>Borrar</button>
      </div>
    </div>
  );
  const ids = dig ? Object.keys(dig).sort() : [];
  return (
    <div style={{ fontFamily: F }} className="contenido-admin">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap", margin: "4px 0 6px" }}>
        <div>
          <h2 style={{ fontFamily: "'Inter',system-ui,sans-serif", fontSize: 24, fontWeight: 750, letterSpacing: "-0.02em", color: "#f0f0f2", margin: 0 }}>Contenido</h2>
          <p style={{ fontSize: 12.5, color: "#8a8a90", margin: "4px 0 0", lineHeight: 1.5 }}>Las canciones (privadas por defecto: las ve quien las carga y el administrador, más las personas con quienes las compartas) y los dedos de la Práctica guiada.</p>
        </div>
        <button style={boton(true)} onClick={() => setEditor({ previa: null })}>＋ Nueva canción</button>
      </div>
      {fallo && <p role="alert" style={{ color: "#e08a84", fontSize: 13 }}>{fallo}</p>}
      {bd.error && <p role="alert" style={{ color: "#e08a84", fontSize: 13 }}>{bd.error}</p>}
      {comp && (
        <div role="dialog" aria-label="Quién ve la canción" style={{ ...tarjeta, borderColor: "#5a4a10" }}>
          <b style={{ fontSize: 15 }}>🔒 Quién ve «{comp.c.titulo}»</b>
          <p style={{ fontSize: 12.5, color: "#9a9aa0", lineHeight: 1.5, margin: "4px 0 8px" }}>La ven su dueño, el administrador y las personas que marques. Si no marcás a nadie, queda privada. Nunca sale en el código ni en el sitio público.</p>
          {comp.gente === null ? <p style={{ fontSize: 13, color: "#9a9aa0" }}>Cargando personas…</p> : comp.gente.length ? (
            <div style={{ maxHeight: 260, overflowY: "auto", display: "grid", gap: 4 }}>
              {comp.gente.map((p) => (
                <label key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 40, fontSize: 14, cursor: "pointer" }}>
                  <input type="checkbox" checked={comp.sel.has(p.id)} onChange={() => marcar(p.id)} style={{ width: 20, height: 20 }} />
                  <span>{nombre(p)}<span style={{ color: "#8a8a90", fontSize: 12 }}> · {p.rol === "docente" ? "docente" : p.rol === "admin" ? "administrador" : "alumno"}{p.cuenta ? <> · <span data-nombre>{p.cuentaNombre}</span></> : ""}</span></span>
                </label>
              ))}
            </div>
          ) : <p style={{ fontSize: 13, color: "#9a9aa0" }}>No hay otras personas con cuenta activa.</p>}
          {comp.error && <p role="alert" style={{ color: "#e08a84", fontSize: 13 }}>{comp.error}</p>}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
            <button style={boton(true)} disabled={guardando || comp.gente === null} onClick={guardarComp} data-guardar-comp>{comp.sel.size ? `Compartir con ${comp.sel.size}` : "Dejar privada"}</button>
            <button style={boton(false)} onClick={() => setComp(null)}>Cancelar</button>
          </div>
        </div>
      )}
      <Sec>Privadas y compartidas ({porRevisar.length})</Sec>
      {bd.cargando ? <p style={{ fontSize: 13, color: "#9a9aa0" }}>Cargando…</p> : porRevisar.length ? porRevisar.map((c) => fila(c, true)) : <p style={{ fontSize: 13, color: "#9a9aa0", margin: 0 }}>No hay canciones privadas ni compartidas.</p>}
      <Sec>Publicadas desde la base ({publicadas.length})</Sec>
      {publicadas.length ? publicadas.map((c) => fila(c, false)) : <p style={{ fontSize: 13, color: "#9a9aa0", margin: 0 }}>Todavía no hay ninguna: las que el sitio ya trae (abajo) no están acá.</p>}
      <Sec>Las que trae el sitio ({CANCIONES.length})</Sec>
      {CANCIONES.map((c) => <div key={c.id} style={tarjeta}><b style={{ fontSize: 14 }}>{c.titulo}</b><span style={{ display: "block", fontSize: 12, color: "#8a8a90", marginTop: 3 }}>Vienen en el código del sitio (<code>canciones.js</code>): se cambian con una tanda de desarrollo, no desde acá.</span></div>)}
      <Sec>Digitaciones de la Práctica guiada ({ids.length})</Sec>
      <p style={{ fontSize: 12.5, color: "#8a8a90", margin: "0 0 8px", lineHeight: 1.5 }}>Se cargan desde la Práctica guiada: con el ejercicio a la vista, el botón <b>«✎ Dedos»</b> (lo ves sólo vos). Lo que dejó escrito el profesor en una tarea manda sobre esto.</p>
      {digFallo && <p role="alert" style={{ color: "#e08a84", fontSize: 13 }}>{digFallo}</p>}
      {ids.map((id) => (
        <div key={id} style={{ ...tarjeta, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ flex: "1 1 220px", fontSize: 13 }}><b>{id}</b><br /><span style={{ color: "#9a9aa0", fontFamily: "'Courier New',monospace" }}>{dig[id]}</span></span>
          <button style={boton(false)} onClick={() => quitarDig(id)}>Quitar</button>
        </div>
      ))}
    </div>
  );
}

// Lo que se guarda de una canción de la base (sin las marcas que agrega la pantalla)
const nombre = (p) => (p && (p.nombre || (p.mail || "").split("@")[0])) || "—";
function sinMarcas(c) {
  const { id, dbId, origen, ...resto } = c;
  return resto;
}
