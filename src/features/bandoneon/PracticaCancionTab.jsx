// La pestaña Canciones (experimental): una melodía cae sobre el bandoneón como en las aplicaciones de piano. Cada nota es una barra del COLOR del botón que
// hay que tocar; baja por la columna del botón y, cuando llega, el botón se ilumina: ése es el momento de apretar. Tres modos: Ver (la toca sola, para
// escucharla), Espera (se frena en cada nota hasta que la toques) y Ritmo (sigue andando y cuenta a tiempo / casi / perdida; si salió bien, la próxima vuelta
// va más rápido). Qué botón y qué fuelle usa cada nota, y la cuenta: shared/bandoneon/cancion.js · las canciones: canciones.js · el estado: useCancion.js.

import { useState, useEffect, useMemo, useRef, useCallback, useLayoutEffect } from "react";
import { LAT } from "../../shared/teoria/notas.js";
import { UI_FONT } from "../../shared/ui/tema.js";
import { BTN_SIZE } from "../../shared/bandoneon/layouts.js";
import { GAP, U, geometria, conMedidas, colocar } from "./ejecucionGeometria.js";
import { TeclaGuiada, ESTILO_GUIADA } from "./GuiadaPiezas.jsx";
import { Cascada, MenuCanciones, ResumenCancion, Calibrador } from "./CancionPiezas.jsx";
import { leerEjecucion } from "./useGuiada.js";
import { useCancion } from "./useCancion.js";
import { useCanciones } from "../../shared/canciones/useCanciones.js";
import { FUELLE_MAXIMO, preparar, proximoCambio } from "../../shared/bandoneon/cancion.js";
import { contexto } from "../../shared/bandoneon/guiada.js";
import { limpiarRegistro, objetivosDe, objetivosTodos } from "../../shared/bandoneon/afinacion.js";
import { CartelFuelle, EditorFuelle, ESTILO_FUELLE } from "./FuellePiezas.jsx";
import { PanelCalibracion, SeccionEscucha, nombreMidi } from "./PanelAfinacion.jsx";
import { useEscuchaCancion } from "./useEscuchaCancion.js";
import { useCalibracion } from "./useCalibracion.js";
import { EditorCancion } from "../../shared/canciones/EditorCancion.jsx";
import { ESTILO_TOQUE, useToqueLimpio } from "../../shared/ui/toqueLimpio.js";

const MAX_ESCALA = 3.2, MARGEN_U = 4, EXTRA_MM = 2, RESTA_MM = 1;
const MODOS = [["ver", "👂 Ver"], ["espera", "⏸ Espera"], ["ritmo", "🎯 Ritmo"]];
const AYUDA = { ver: "Mirá cómo baja cada nota y escuchala.", espera: "Se frena en cada nota hasta que toques el botón iluminado.", ritmo: "Tocá cada botón cuando la barra llegue a él y se encienda." };

// `pedido` + `onVolverTareas` + `onTerminada`: cuando una tarea de «Mis tareas» abre esta canción (etapa 6): al terminarla (en Espera o Ritmo) se marca hecha y se ofrece volver.
// `onAcordeon` (acordeon-4, 8-dic-2026, Mauro: «falta el botón… la opción de cambiar a acordeón»): si quien practica puede ver la pestaña Acordeón, «🪗 Acordeón» la abre
// con ESTA canción y, si hay una elegida, esta parte.
export function PracticaCancionTab({ onSalir, pedido = null, onVolverTareas = null, onTerminada = null, onAcordeon = null }) {
  const bd = useCanciones();
  const [conGrab, setConGrab] = useState(false);   // acomp-1: 🎧 la grabación de la canción detrás (si la tiene)
  const g = useCancion(bd.canciones, pedido, conGrab);
  const [editFuelle, setEditFuelle] = useState(false), [calObj, setCalObj] = useState(null);   // el editor del fuelle · las teclas que se están calibrando (null = no se calibra)
  const alternarGrab = () => { if (conGrab) { setConGrab(false); return; } setConGrab(true); if (!g.ac.url) g.ac.cargar(); };
  const [editor, setEditor] = useState(null), [guardando, setGuardando] = useState(false), [fallo, setFallo] = useState("");
  const { fase, prefs, setPref, prep, falta, cancion, vista, flash, lit, fuelle, resumen } = g;
  const esc = useEscuchaCancion({ activo: prefs.escucha && !calObj, g });                       // escucha-1: el micrófono como entrada
  const cal = useCalibracion({ objetivos: calObj, inicial: g.afin.reg });                       // afinacion-1: la calibración del bandoneón
  const calMarca = calObj && cal.obj ? cal.obj : null, litShow = calMarca ? [{ id: calMarca.id, sub: nombreMidi(calMarca.midi) }] : lit, fuelleShow = calMarca ? calMarca.fuelle : fuelle;
  const iniciarCal = (tipo) => {
    g.pausar(); setOpciones(false); setLimpia(false);
    const teo = preparar(cancion, g.datos.left, g.datos.right, { fijos: g.fijos || undefined }).prep || prep;   // las notas de la partitura, sin ajustar a la afinación guardada
    setCalObj(tipo === "todo" ? objetivosTodos(contexto(g.datos.left, g.datos.right, "abre"), contexto(g.datos.left, g.datos.right, "cierra"), cancion.mano === "L" ? "L" : "R") : objetivosDe(teo));
  };
  const proximo = fase === "va" && prep && vista.bt > -0.5 ? proximoCambio(prep, vista.bt) : null, aviso = proximo && proximo.t - vista.bt <= 2.5 ? { en: Math.max(1, Math.ceil(proximo.t - vista.bt)), a: proximo.a } : null;
  const [limpia, setLimpia] = useState(false);   // acordeon-9: sólo teclado y barras; un toque en el borde trae las opciones
  const [menu, setMenu] = useState(false), [opciones, setOpciones] = useState(false), [calibrando, setCalibrando] = useState(false);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [pantalla, setPantalla] = useState({ w: typeof window === "undefined" ? 1024 : window.innerWidth, h: typeof window === "undefined" ? 768 : window.innerHeight });
  const [completa, setCompleta] = useState(false);
  const raizRef = useRef(null), escenaRef = useRef(null), pos = useRef(new Map());
  useToqueLimpio(raizRef);   // toque-1: un dedo apoyado es sólo un toque (sin seleccionar texto, sin lupa ni menú), en iPad y en Android
  const { startNote, stopNote, stopAllNotes } = g.sonido;
  const tareaFin = fase === "fin" && !!pedido && cancion.id === pedido.cancion && prefs.modo !== "ver" && g.iParte < 0;   // una tarea se da por hecha con la canción entera, no con una parte
  useEffect(() => { if (tareaFin && onTerminada) onTerminada(pedido.tareaId); }, [tareaFin]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const medir = () => {
      if (escenaRef.current) setArea({ w: escenaRef.current.clientWidth, h: escenaRef.current.clientHeight });
      if (raizRef.current) setPantalla({ w: raizRef.current.clientWidth, h: raizRef.current.clientHeight });
    };
    medir();
    let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(medir); [escenaRef.current, raizRef.current].forEach((el) => el && ro.observe(el)); }
    window.addEventListener("resize", medir);
    return () => { if (ro) ro.disconnect(); window.removeEventListener("resize", medir); };
  }, []);

  useEffect(() => {
    const previo = document.body.style.overflow; document.body.style.overflow = "hidden";
    const fs = () => setCompleta(!!(document.fullscreenElement || document.webkitFullscreenElement));
    const soltar = () => { stopAllNotes(); g.pausar(); };
    window.addEventListener("blur", soltar); document.addEventListener("fullscreenchange", fs); document.addEventListener("webkitfullscreenchange", fs);
    return () => {
      document.body.style.overflow = previo; window.removeEventListener("blur", soltar); document.removeEventListener("fullscreenchange", fs); document.removeEventListener("webkitfullscreenchange", fs);
      stopAllNotes(); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    };
  }, [stopAllNotes]);   // eslint-disable-line react-hooks/exhaustive-deps

  const alternarCompleta = () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else { const el = document.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen).call(el); }
    } catch (e) {}
  };

  useEffect(() => {
    const f = (e) => {
      if (e.target && /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName)) return;
      if (e.code === "Space") { e.preventDefault(); if (g.fase === "va") g.pausar(); else if (g.fase === "pausa") g.seguir(); else g.empezar(); }
    };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, [g]);

  // ── El teclado de la mano de la canción, a toda la pantalla (o las dos manos, a tamaño real, sobre la silicona) ──
  const ejec = useMemo(leerEjecucion, [prefs.silicona, opciones]);
  const enReal = prefs.silicona && !!ejec;
  const mano = cancion.mano === "L" ? "izq" : "der";
  const manos = enReal ? ["izq", "der"] : [mano];
  const forma = enReal ? ejec.forma : (pantalla.w >= pantalla.h ? "piano" : "real");   // una sola mano: la forma que mejor llena la pantalla
  const datos = useMemo(() => ({ izq: conMedidas(g.datos.left, "izq"), der: conMedidas(g.datos.right, "der") }), [g.datos]);
  const G = useMemo(() => manos.map((m) => geometria(datos[m], forma, m)), [datos, forma, enReal, mano]);   // eslint-disable-line react-hooks/exhaustive-deps
  const TW = G.reduce((s, x) => s + x.W, 0) + GAP * (G.length - 1), TH = Math.max(...G.map((x) => x.H));
  const kAjuste = Math.min(Math.max(60, area.w - 24) / TW, Math.max(60, area.h - 24) / TH, MAX_ESCALA);
  const kReal = enReal ? ejec.pxcm / 10 / U : 1, k = enReal ? kReal : kAjuste;
  const mmU = (enReal ? ejec.pxcm : 38) / 10 / k;
  const extraMax = Math.max(0, Math.min(...G.map((x) => x.sep)) - BTN_SIZE - MARGEN_U);
  const extra = Math.max(0, Math.min(extraMax, EXTRA_MM * mmU) - RESTA_MM * mmU);
  const colocados = useMemo(() => enReal ? colocar(G, manos, forma, kReal, pantalla, ejec.pos, ejec.pxcm, completa ? "fs" : "nf") : [], [enReal, G, forma, kReal, pantalla, ejec, completa]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Dónde quedó cada botón en la pantalla (para que las barras lleguen a su columna): se mide después de cada cambio de tamaño
  useLayoutEffect(() => {
    const raiz = raizRef.current; if (!raiz) return;
    const rr = raiz.getBoundingClientRect(), m = new Map();
    raiz.querySelectorAll("[data-btn]").forEach((el) => { const r = el.getBoundingClientRect(); m.set(el.getAttribute("data-btn"), { x: r.left - rr.left + r.width / 2, y: r.top - rr.top + r.height / 2, r: Math.min(r.width, r.height) / 2 }); });
    pos.current = m;
  }, [k, area, pantalla, forma, enReal, colocados, extra, prep, fase]);

  // ── Qué se ve en cada botón ──
  const litMap = useMemo(() => new Map(litShow.map((n) => [n.id, { rot: "", sub: n.sub, ...(n.dedo ? { dedo: n.dedo } : {}) }])), [lit, calMarca]);   // eslint-disable-line react-hooks/exhaustive-deps
  const estadoDe = (id) => (flash && flash.id === id && flash.tipo === "mal") ? "mal" : litMap.has(id) ? "pide" : (flash && flash.id === id) ? "hecha" : "";
  const abajo = useCallback((b, lat, oct, ts) => { if (prefs.escucha || calObj) return; startNote(b.id, LAT[lat] || lat, oct); g.toque(b.id, ts); }, [startNote, g.toque, prefs.escucha, calObj]);   // eslint-disable-line react-hooks/exhaustive-deps
  const arriba = useCallback((id) => { stopNote(id); }, [stopNote]);
  const pintar = (it) => <TeclaGuiada key={it.b.id} it={it} fuelle={fuelleShow} estado={estadoDe(it.b.id)} nota={litMap.get(it.b.id) || null} nombres={prefs.nombres} abajo={abajo} arriba={arriba} extra={extra} />;

  const boton = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 44, padding: "0 14px", borderRadius: 10, cursor: "pointer", background: "#121214", border: "1px solid #2a2a2e", color: "#d6d6da" };
  const claro = { ...boton, background: "#ececec", color: "#101012" };
  const etq = { fontFamily: UI_FONT, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7c7c82", fontWeight: 600 };
  const estilo = { boton, etq };
  const total = prep ? prep.notas.length : 0, hechas = Math.min(vista.hechas, total);
  const pct = (v) => `${Math.round(v * 100)} %`;
  const claseFuelle = fuelle === "abre" ? "#4aa3ff" : "#ff8a3d";

  // Cargar o corregir una canción (la propia; el administrador, cualquiera de la base)
  const previaDe = (c) => (c ? { id: c.dbId, dueno: c.dueno, duenoNombre: c.duenoNombre, creada: c.creada, publicada: c.publicada, para: c.para || [] } : null);
  const guardarCancion = async (c) => {
    setGuardando(true); setFallo("");
    try {
      const r = await bd.api.guardar(c, previaDe(editor.previa));
      await bd.recargar(); setPref("cancion", "b-" + r.id); setEditor(null);
    } catch (e) { setFallo(e && e.code === "permission-denied" ? "La base no lo permitió: falta publicar las reglas nuevas (firestore.rules) o tu cuenta no está activa." : "No se pudo guardar. Probá de nuevo."); }
    setGuardando(false);
  };
  const borrarCancion = async () => {
    if (!editor.previa || !window.confirm("¿Borrar esta canción?")) return;
    setGuardando(true); setFallo("");
    try { await bd.api.borrar({ id: editor.previa.dbId, dueno: editor.previa.dueno }); await bd.recargar(); setPref("cancion", bd.canciones[0].id); setEditor(null); }
    catch (e) { setFallo("No se pudo borrar. Probá de nuevo."); }
    setGuardando(false);
  };
  const overlayEditor = editor && (
    <div role="dialog" aria-label="Editor de canciones" style={{ position: "absolute", inset: 0, zIndex: 20, background: "#0b0b0cf5", overflowY: "auto", padding: "16px 14px", touchAction: "pan-y" }}>
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <EditorCancion previa={editor.previa} guardando={guardando} onGuardar={guardarCancion} onCancelar={() => { setEditor(null); setFallo(""); }}
          aviso={"Queda guardada para vos: nadie más la ve. El administrador puede compartirla con personas puntuales o publicarla para todos."} />
        {fallo && <p role="alert" style={{ color: "#e08a84", fontSize: 13, margin: "10px 0 0" }}>{fallo}</p>}
        {editor.previa && <button onClick={borrarCancion} disabled={guardando} style={{ ...boton, marginTop: 14, color: "#e08a84" }}>🗑 Borrar esta canción</button>}
      </div>
    </div>
  );

  if (!prep) return (
    <div style={{ position: "fixed", inset: 0, zIndex: 2147483000, background: "#0b0b0c", color: "#ececec", fontFamily: UI_FONT, padding: 24 }}>
      <button onClick={onSalir} style={boton}>✕ Salir</button>
      <p style={{ marginTop: 20 }}>Esta canción tiene notas que la mano {cancion.mano === "L" ? "izquierda" : "derecha"} no puede tocar (notas {(falta || []).map((i) => i + 1).join(", ")}).</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {cancion.origen === "base" && (cancion.dueno === bd.yoId || bd.esAdmin) && <button onClick={() => setEditor({ previa: cancion })} style={boton}>✎ Corregirla</button>}
        <button onClick={() => setPref("cancion", bd.canciones[0].id)} style={boton}>♫ Volver a la primera canción</button>
      </div>
      {overlayEditor}
    </div>
  );

  return (
    <div ref={raizRef} data-toque-limpio data-cancion={fase} data-modo={prefs.modo} style={{ position: "fixed", inset: 0, zIndex: 2147483000, display: "flex", flexDirection: "column", background: "linear-gradient(160deg,#09090a 0%,#0f0f10 55%,#111113 100%)", color: "#ececec", fontFamily: UI_FONT }}>
      <style>{ESTILO_GUIADA + ESTILO_TOQUE + ESTILO_FUELLE}</style>

      {!limpia && <div style={{ position: "relative", zIndex: 6, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "8px 12px", borderBottom: "1px solid #1f1f22", background: "rgba(10,10,11,.94)", flexShrink: 0 }}>
        <button onClick={onSalir} style={boton} aria-label="Salir de las canciones">✕ Salir</button>
        <button onClick={() => { g.pausar(); setMenu((m) => !m); setOpciones(false); }} style={{ ...boton, maxWidth: "46vw", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} aria-expanded={menu}>♫ {cancion.titulo}</button>
        {onAcordeon && <button onClick={() => { g.pausar(); stopAllNotes(); onAcordeon({ cancion: String(cancion.id), parte: g.iParte >= 0 && g.partes[g.iParte] ? g.partes[g.iParte].nombre : null }); }} style={boton} aria-label="Tocar esta canción en el acordeón">🪗 Acordeón</button>}
        <div style={{ flex: 1, minWidth: 120 }}>
          <div style={{ fontSize: 12.5, color: "#9a9aa0" }}>{AYUDA[prefs.modo]}</div>
        </div>
        <span data-fuelle={fuelle} style={{ ...etq, color: claseFuelle, border: `1px solid ${claseFuelle}`, borderRadius: 8, padding: "3px 8px" }}>fuelle: {fuelle === "abre" ? "abre ⟷" : "cierra ⟷"}</span>
        <span style={{ ...etq, color: "#c9a227", border: "1px solid #5a4a10", borderRadius: 8, padding: "3px 8px" }}>experimental</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => { g.pausar(); setOpciones((o) => !o); setMenu(false); }} style={{ ...boton, background: opciones ? "#ececec" : "#121214", color: opciones ? "#101012" : "#d6d6da" }} aria-expanded={opciones}>⚙ Opciones</button>
          <button data-solo-teclado="" onClick={() => { setMenu(false); setOpciones(false); setLimpia(true); }} style={boton} title="Sólo el teclado y las barras; tocá el borde de arriba o de los costados para volver a ver las opciones">🎹 Sólo teclado</button>
          <button onClick={alternarCompleta} style={boton} aria-label="Pantalla completa del navegador">{completa ? "⤢" : "⛶"}</button>
        </div>
      </div>}

      {!limpia && <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 14px", flexShrink: 0, background: "#0b0b0c", borderBottom: "1px solid #1a1a1c", position: "relative", zIndex: 6 }}>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={hechas} aria-label="Avance de la canción" style={{ flex: 1, height: 10, borderRadius: 5, background: "#1b1b1e", overflow: "hidden" }}>
          <div style={{ width: total ? `${(hechas / total) * 100}%` : 0, height: "100%", background: "linear-gradient(90deg,#ffd400,#3ddc84)", transition: "width .2s" }} />
        </div>
        <span style={{ fontSize: 13, color: "#c8c8cc", minWidth: 170, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{hechas} de {total} · velocidad {pct(prefs.vel)}{vista.errores ? ` · ✖ ${vista.errores}` : ""}</span>
      </div>}

      {!limpia && g.partes.length > 0 && (
        <div role="group" aria-label="Parte de la canción" style={{ position: "relative", zIndex: 6, display: "flex", gap: 6, overflowX: "auto", padding: "6px 12px", flexShrink: 0, background: "#0b0b0c", borderBottom: "1px solid #1a1a1c", touchAction: "pan-x" }}>
          {[["Toda", -1], ...g.partes.map((p, i) => [p.nombre, i])].map(([n, i]) => (
            <button key={i} data-parte={i} onClick={() => { g.pausar(); g.elegirParte(i); }} aria-pressed={g.iParte === i}
              style={{ ...(g.iParte === i ? claro : boton), minHeight: 36, padding: "0 12px", fontSize: 13, whiteSpace: "nowrap", flexShrink: 0 }}>{n}</button>
          ))}
        </div>
      )}
      {menu && <MenuCanciones lista={bd.canciones} actual={cancion.id} onElegir={(id) => { setPref("cancion", id); setMenu(false); }} onCerrar={() => setMenu(false)} estilo={estilo}
        yoId={bd.yoId} esAdmin={bd.esAdmin} onNueva={bd.api ? () => { setMenu(false); setEditor({ previa: null }); } : null} onEditar={bd.api ? (c) => { setMenu(false); setEditor({ previa: c }); } : null} />}
      {overlayEditor}

      {opciones && (
        <div style={{ position: "absolute", top: 58, right: 12, zIndex: 8, boxSizing: "border-box", width: 480, maxWidth: "calc(100vw - 24px)", maxHeight: "calc(100% - 140px)", overflowY: "auto", touchAction: "pan-y",
          background: "#101012", border: "1px solid #2a2a2e", borderRadius: 14, padding: 14, boxShadow: "0 18px 40px rgba(0,0,0,.7)", display: "grid", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <p style={{ ...etq, flex: 1, margin: 0 }}>Opciones</p>
            <button onClick={() => setOpciones(false)} style={{ ...boton, minHeight: 36, minWidth: 36, padding: 0 }} aria-label="Cerrar">✕</button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button onClick={() => setPref("nombres", !prefs.nombres)} aria-pressed={prefs.nombres} style={prefs.nombres ? claro : boton}>Nombres en los botones</button>
            <button onClick={() => setPref("autoVel", !prefs.autoVel)} aria-pressed={prefs.autoVel} style={prefs.autoVel ? claro : boton}>Subir la velocidad sola</button>
            <button onClick={() => setPref("silicona", !prefs.silicona)} aria-pressed={prefs.silicona} style={prefs.silicona ? claro : boton}>Sobre la silicona</button>
            <button onClick={() => { setCalibrando(true); setOpciones(false); }} style={boton}>⏱ Ajustar el retraso ({prefs.ajusteMs} ms)</button>
          </div>
          <div data-fuelle-modo style={{ display: "grid", gap: 6 }}>
            <p style={{ ...etq, margin: 0 }}>Fuelle</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {[["auto", "Como conviene"], ["abre", "Sólo abriendo"], ["cierra", "Sólo cerrando"]].map(([v, t]) => {
                const no = v !== "auto" && g.faltaFuelle[v] > 0;
                return <button key={v} data-fuelle-solo={v} disabled={no} onClick={() => { g.pausar(); setPref("fuelle", v); }} aria-pressed={g.fuelleModo === v}
                  style={{ ...(g.fuelleModo === v ? claro : boton), ...(no ? { opacity: 0.4 } : {}) }} title={no ? `${g.faltaFuelle[v]} notas no se pueden tocar así en esta mano` : undefined}>{t}</button>;
              })}
            </div>
            <p style={{ fontSize: 12, color: "#9a9aa0", margin: 0, lineHeight: 1.45 }}>
              {g.fuelleModo === "auto" ? `Cambia de dirección donde cuesta menos (en una pausa o en el primer tiempo) y sin pasar de ${FUELLE_MAXIMO} s seguidos en una. Hoy: ${prep.cambios} cambios, la corrida más larga ${prep.corridaMax} s.`
                : `Todas las notas ${g.fuelleModo === "abre" ? "abriendo" : "cerrando"}: sirve para estudiar una dirección sola, aunque el fuelle real no aguante tantos segundos seguidos.`}
              {" "}{["abre", "cierra"].filter((v) => g.faltaFuelle[v] > 0).map((v) => `«Sólo ${v === "abre" ? "abriendo" : "cerrando"}» no está: faltan ${g.faltaFuelle[v]} notas.`).join(" ")}
            </p>
          </div>
          <SeccionEscucha g={g} esc={esc} estilo={estilo} onCalibrar={iniciarCal} onEditarFuelle={() => { g.pausar(); setEditFuelle(true); setOpciones(false); }} />
          {prefs.silicona && !ejec && <p style={{ fontSize: 12.5, color: "#e0b14a", margin: 0 }}>Todavía no hay un teclado alineado: en Ejecución elegí «Ambas», «Tamaño real» y «Alinear», y volvé.</p>}
          <p style={{ fontSize: 12, color: "#9a9aa0", margin: 0, lineHeight: 1.45 }}>{cancion.credito}{cancion.nota ? ` ${cancion.nota}` : ""} Borrador a corregir por el profesor.</p>
        </div>
      )}

      <div ref={escenaRef} data-escena style={{ flex: 1, minHeight: 0, minWidth: 0, display: "flex", position: "relative", overflow: "hidden", touchAction: "none" }}>
        {!enReal && (
          <div style={{ margin: "auto", display: "flex", gap: GAP * k, padding: 12, alignItems: "center" }}>
            {G.map((x, i) => (
              <div key={manos[i]} style={{ width: Math.ceil(x.W * k), height: Math.ceil(x.H * k), flexShrink: 0 }}>
                <div style={{ position: "relative", width: x.W, height: x.H, transform: `scale(${k})`, transformOrigin: "top left", background: "linear-gradient(145deg,#1d1d1d,#101010)", borderRadius: 16, boxShadow: "0 14px 22px -10px rgba(0,0,0,.95)", touchAction: "none" }}>
                  {x.items.map(pintar)}
                </div>
              </div>
            ))}
          </div>
        )}
        <CartelFuelle fuelle={fuelleShow} aviso={calMarca ? null : aviso} arriba={limpia ? 34 : 6} grande={limpia || pantalla.w > 700} />
        {prefs.escucha && !calObj && <p data-escucha-estado="" style={{ position: "absolute", left: 10, bottom: 8, margin: 0, zIndex: 6, fontSize: 13, color: esc.error ? "#ff8a80" : "#9fe0b0", background: "#000a", borderRadius: 8, padding: "2px 8px", pointerEvents: "none" }}>
          {esc.error || (esc.lista ? `🎤 ${esc.oyendo.length ? esc.oyendo.map((o) => nombreMidi(o.midi)).join(" · ") : "escuchando…"}` : "🎤 abriendo el micrófono…")}</p>}
        {fase === "listo" && <p style={{ position: "absolute", left: 0, right: 0, bottom: 10, textAlign: "center", margin: 0, fontSize: 15, color: "#b8b8be", pointerEvents: "none" }}>Tocá <b>▶ Empezar</b>: hay una cuenta de dos tiempos y empiezan a bajar las notas.</p>}
        {fase === "pausa" && <p style={{ position: "absolute", left: 0, right: 0, top: 10, textAlign: "center", margin: 0, fontSize: 16, fontWeight: 700, color: "#ffd400", pointerEvents: "none" }}>⏸ En pausa</p>}
        {fase === "va" && vista.bt < 0 && <p data-cuenta style={{ position: "absolute", left: 0, right: 0, top: 10, textAlign: "center", margin: 0, fontSize: 26, fontWeight: 800, color: "#ffd400", pointerEvents: "none" }}>{Math.ceil(-vista.bt)}</p>}
        {fase === "fin" && <ResumenCancion r={resumen} onSiguiente={g.iParte >= 0 && g.iParte + 1 < g.partes.length ? () => g.elegirParte(g.iParte + 1) : null} siguienteNombre={g.iParte >= 0 && g.partes[g.iParte + 1] ? g.partes[g.iParte + 1].nombre : ""} onRepetir={g.empezar} onCerrar={g.alPrincipio} onVolver={tareaFin && onVolverTareas ? onVolverTareas : null} estilo={estilo} />}
      </div>

      {enReal && (
        <div style={{ position: "absolute", inset: 0, zIndex: 1, pointerEvents: "none", overflow: "hidden" }}>
          {colocados.map((c) => (
            <div key={c.mano} style={{ position: "absolute", left: c.left, top: c.top, width: c.w, height: c.h, transformOrigin: "50% 50%", pointerEvents: "none", transform: `translate(${c.tx}px, ${c.ty}px) rotate(${c.rot}deg)` }}>
              <div style={{ position: "relative", width: c.g.W, height: c.g.H, transform: `scale(${kReal})`, transformOrigin: "top left", borderRadius: 16, pointerEvents: "none", background: "linear-gradient(145deg,#1d1d1d,#101010)" }}>
                {c.g.items.map((it) => (c.mano === mano ? pintar(it) : null))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Cascada viva={g.viva} clk={g.clk} activa={fase !== "fin" && !calObj} pos={pos} escenaRef={escenaRef} raizRef={raizRef} />
      {calibrando && <Calibrador valor={prefs.ajusteMs} onAplicar={(v) => { if (v !== null) setPref("ajusteMs", v); setCalibrando(false); }} onCerrar={() => setCalibrando(false)} estilo={estilo} />}

      {limpia && ["top", "left", "right"].map((lado) => (
        <button key={lado} type="button" data-borde={lado} aria-label="Mostrar las opciones" onClick={() => setLimpia(false)}
          style={{ position: "absolute", zIndex: 7, border: 0, padding: 0, cursor: "pointer", background: lado === "top" ? "linear-gradient(#ffffff26,#ffffff00)" : "transparent",
            ...(lado === "top" ? { top: 0, left: 0, right: 0, height: 28 } : { top: 28, bottom: "30%", width: 22, [lado]: 0 }) }}>
          {lado === "top" && <span style={{ display: "block", margin: "6px auto 0", width: 44, height: 5, borderRadius: 3, background: "#ffffff66" }} />}
        </button>))}
      {calObj && <PanelCalibracion c={cal} estilo={estilo} onCancelar={() => setCalObj(null)} onFin={(reg, modo) => { g.setAfin({ reg: limpiarRegistro(reg), modo }); setCalObj(null); }} />}
      {editFuelle && g.prepElegida && <EditorFuelle prepTodo={g.prepElegida} probar={g.probarFijos} fijar={g.fijar} hay={!!g.fijos} auto={g.fuelleModo === "auto"} onCerrar={() => setEditFuelle(false)} estilo={estilo} />}
      {!limpia && !calObj && <div style={{ position: "relative", zIndex: 6, display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 10, padding: "8px 12px", borderTop: "1px solid #1f1f22", background: "rgba(10,10,11,.94)", flexShrink: 0 }}>
        <div role="group" aria-label="Modo" style={{ display: "flex", gap: 6 }}>
          {MODOS.map(([m, t]) => <button key={m} onClick={() => setPref("modo", m)} aria-pressed={prefs.modo === m} style={prefs.modo === m ? claro : boton}>{t}</button>)}
        </div>
        <div role="group" aria-label="Velocidad" style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button onClick={() => g.cambiarVel(-0.05)} style={{ ...boton, padding: 0, minWidth: 44 }} aria-label="Más despacio">−</button>
          <span style={{ minWidth: 52, textAlign: "center", fontSize: 14, fontVariantNumeric: "tabular-nums" }}>{pct(prefs.vel)}</span>
          <button onClick={() => g.cambiarVel(0.05)} style={{ ...boton, padding: 0, minWidth: 44 }} aria-label="Más rápido">+</button>
        </div>
        {fase === "va" ? <button onClick={g.pausar} style={{ ...claro, minWidth: 150 }}>⏸ Pausa</button>
          : fase === "pausa" ? <button onClick={g.seguir} style={{ ...claro, minWidth: 150 }}>▶ Seguir</button>
          : <button onClick={g.empezar} style={{ ...claro, minWidth: 150 }}>{fase === "fin" ? "↺ Otra vez" : "▶ Empezar"}</button>}
        <button onClick={g.alPrincipio} disabled={fase === "listo"} style={{ ...boton, opacity: fase === "listo" ? .4 : 1 }} aria-label="Volver al principio">⏮ Al principio</button>
        {g.ac.hay && <button data-grabacion="" onClick={alternarGrab} aria-pressed={conGrab} style={conGrab ? claro : boton} title="La grabación de la canción suena detrás y las barras corren con ella">
          {conGrab && g.ac.estado === "cargando" ? "🎧 Trayendo…" : conGrab && g.ac.estado === "error" ? "🎧 No se pudo traer" : "🎧 Con la grabación"}</button>}
      </div>}
    </div>
  );
}
