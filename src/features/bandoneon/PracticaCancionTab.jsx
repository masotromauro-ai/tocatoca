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
import { FUELLE_MAXIMO, proximoCambio } from "../../shared/bandoneon/cancion.js";
import { CartelFuelle, EditorFuelle, ESTILO_FUELLE } from "./FuellePiezas.jsx";
import { SeccionEscucha, nombreMidi } from "./PanelAfinacion.jsx";
import { ReferenciaLa } from "./ReferenciaLa.jsx";
import { generalDe } from "../../shared/bandoneon/afinacion.js";
import { MedirMicrofono } from "./MedirMicrofono.jsx";
import { useEscuchaCancion } from "./useEscuchaCancion.js";
import { EditorCancion } from "../../shared/canciones/EditorCancion.jsx";
import { Credito } from "../../shared/canciones/Credito.jsx";
import { ESTILO_TOQUE, useToqueLimpio } from "../../shared/ui/toqueLimpio.js";
import { lugarCartel, Esquinas, Hoja, Seccion, FuelleGrande, PlayGrande, ESTILO_MANDOS } from "./CancionMandos.jsx";
import { QueMano, TecladosDos } from "./DosManos.jsx";
import { puedeGrabarse, SeccionGrabarme, Tomas, useGrabarme } from "./Grabarme.jsx";
import { ElegirCompases, RetomarCompases, nombreTramo } from "./CancionCompases.jsx";
import { eventosDe } from "../../shared/bandoneon/dosmanos.js";
import { validar } from "../../shared/bandoneon/cancion.js";
import { AyudaTablet } from "../../shared/ui/AyudaTablet.jsx";
import { ofrecerCompleta } from "../../shared/ui/aparato.js";

const MAX_ESCALA = 3.2, MARGEN_U = 4, EXTRA_MM = 2, RESTA_MM = 1;
const MODOS = [["ver", "👂 Ver"], ["espera", "⏸ Espera"], ["ritmo", "🎯 Ritmo"]];
const AYUDA = { ver: "Mirá cómo baja cada nota y escuchala.", espera: "Se frena en cada nota hasta que toques el botón iluminado.", ritmo: "Tocá cada botón cuando la barra llegue a él y se encienda." };

// `pedido` + `onVolverTareas` + `onTerminada`: cuando una tarea de «Mis tareas» abre esta canción (etapa 6): al terminarla (en Espera o Ritmo) se marca hecha y se ofrece volver.
// `onAcordeon` (acordeon-4, 8-dic-2026, Mauro: «falta el botón… la opción de cambiar a acordeón»): si quien practica puede ver la pestaña Acordeón, «🪗 Acordeón» la abre
// con ESTA canción y, si hay una elegida, esta parte.
export function PracticaCancionTab({ onSalir, pedido = null, onVolverTareas = null, onTerminada = null, onAcordeon = null, onCalibrar = null }) {
  const bd = useCanciones();
  const [conGrab, setConGrab] = useState(false);   // acomp-1: 🎧 la grabación de la canción detrás (si la tiene)
  const g = useCancion(bd.canciones, pedido, conGrab);
  const [editFuelle, setEditFuelle] = useState(false);   // el editor del fuelle
  const alternarGrab = () => { if (conGrab) { setConGrab(false); return; } setConGrab(true); if (!g.ac.url) g.ac.cargar(); };
  const [editor, setEditor] = useState(null), [guardando, setGuardando] = useState(false), [fallo, setFallo] = useState("");
  const { fase, prefs, setPref, prep, falta, cancion, vista, flash, lit, fuelle, resumen } = g;
  const esc = useEscuchaCancion({ activo: prefs.escucha, g });   // escucha-1: el micrófono como entrada (la calibración, tecla por tecla, vive en su pantalla: CalibrarTab, calib-6)
  const gr = useGrabarme(String(cancion.id), fase);   // Grabarme-1: queda en el aparato
  const proximo = fase === "va" && prep && vista.bt > -0.5 ? proximoCambio(prep, vista.bt) : null, aviso = proximo && proximo.t - vista.bt <= 2.5 ? { en: Math.max(1, Math.ceil(proximo.t - vista.bt)), a: proximo.a } : null;
  const [hoja, setHoja] = useState(null);   // mandos-1: «config» (⚙, izquierda) o «tiempo» (⏱, derecha); el resto del tiempo sólo el teclado y las barras
  const [noVuelta, setNoVuelta] = useState(""), tmVuelta = useRef(null);   // fuelle-4: por qué no se dio vuelta el fuelle (un instante)
  const darVuelta = () => { const no = g.voltear(); clearTimeout(tmVuelta.current); setNoVuelta(no); if (no) tmVuelta.current = setTimeout(() => setNoVuelta(""), 2200); };
  useEffect(() => () => clearTimeout(tmVuelta.current), []);
  const [menu, setMenu] = useState(false), [calibrando, setCalibrando] = useState(false), [midiendo, setMidiendo] = useState(false);
  const completaSi = ofrecerCompleta();   // aparato-1: en el iPad no se pide la pantalla completa de Safari (se interrumpe sola): se ofrece abrirla como app
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [pantalla, setPantalla] = useState({ w: typeof window === "undefined" ? 1024 : window.innerWidth, h: typeof window === "undefined" ? 768 : window.innerHeight });
  const [completa, setCompleta] = useState(false);
  const raizRef = useRef(null), escenaRef = useRef(null), pos = useRef(new Map());
  useToqueLimpio(raizRef);   // toque-1: un dedo apoyado es sólo un toque (sin seleccionar texto, sin lupa ni menú), en iPad y en Android
  const { startNote, stopNote, stopAllNotes } = g.sonido;
  const tareaFin = fase === "fin" && !!pedido && cancion.id === pedido.cancion && prefs.modo !== "ver" && g.iParte < 0 && !g.repite;   // una tarea se da por hecha con la canción entera, no con una parte
  useEffect(() => { if (tareaFin && onTerminada) onTerminada(pedido.tareaId); }, [tareaFin]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const medir = () => {
      if (escenaRef.current) { const e = escenaRef.current, c = getComputedStyle(e); setArea({ w: e.clientWidth, h: e.clientHeight, relleno: (parseFloat(c.paddingTop) || 0) + (parseFloat(c.paddingBottom) || 0) }); }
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
      if (e.code === "Space") { e.preventDefault(); if (g.fase === "va" || g.fase === "entre") g.pausar(); else if (g.fase === "pausa") g.seguir(); else g.empezar(); }
    };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, [g]);

  // ── El teclado de la mano de la canción, a toda la pantalla (o las dos manos, a tamaño real, sobre la silicona) ──
  const ejec = useMemo(leerEjecucion, [prefs.silicona, hoja]);
  const enReal = prefs.silicona && !!ejec;
  const mano = g.practica === "L" ? "izq" : "der", dosSueltas = g.dos && !enReal;
  const manos = enReal ? ["izq", "der"] : [mano];
  const forma = enReal ? ejec.forma : (pantalla.w >= pantalla.h ? "piano" : "real");   // una sola mano: la forma que mejor llena la pantalla
  const datos = useMemo(() => ({ izq: conMedidas(g.datos.left, "izq"), der: conMedidas(g.datos.right, "der") }), [g.datos]);
  const G = useMemo(() => manos.map((m) => geometria(datos[m], forma, m)), [datos, forma, enReal, mano]);   // eslint-disable-line react-hooks/exhaustive-deps
  const TW = G.reduce((s, x) => s + x.W, 0) + GAP * (G.length - 1), TH = Math.max(...G.map((x) => x.H));
  const kAjuste = Math.min(Math.max(60, area.w - 24) / TW, Math.max(60, area.h - (area.relleno || 0) - 24) / TH, MAX_ESCALA);
  const kReal = enReal ? ejec.pxcm / 10 / U : 1, k = enReal ? kReal : kAjuste;
  const mmU = (enReal ? ejec.pxcm : 38) / 10 / k;
  const extraMax = Math.max(0, Math.min(...G.map((x) => x.sep)) - BTN_SIZE - MARGEN_U);
  const extra = Math.max(0, Math.min(extraMax, EXTRA_MM * mmU) - RESTA_MM * mmU);
  const colocados = useMemo(() => enReal ? colocar(G, manos, forma, kReal, pantalla, ejec.pos, ejec.pxcm, completa ? "fs" : "nf") : [], [enReal, G, forma, kReal, pantalla, ejec, completa]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Dónde quedó cada botón en la pantalla (para que las barras lleguen a su columna): se mide después de cada cambio de tamaño
  useLayoutEffect(() => {
    const raiz = raizRef.current; if (!raiz) return;
    const rr = raiz.getBoundingClientRect(), m = new Map();
    raiz.querySelectorAll("[data-btn]").forEach((el) => { const r = el.getBoundingClientRect(); const t = el.closest("[data-techo]"); m.set(el.getAttribute("data-btn"), { ...(t ? { techo: t.getBoundingClientRect().top - rr.top } : {}), x: r.left - rr.left + r.width / 2, y: r.top - rr.top + r.height / 2, r: Math.min(r.width, r.height) / 2 }); });
    pos.current = m;
  }, [k, area, pantalla, forma, enReal, colocados, extra, prep, fase]);

  // ── Qué se ve en cada botón ──
  const litMap = useMemo(() => new Map(lit.map((n) => [n.id, { rot: "", sub: n.sub, ...(n.dedo ? { dedo: n.dedo } : {}) }])), [lit]);
  const estadoDe = (id) => (flash && flash.id === id && flash.tipo === "mal") ? "mal" : litMap.has(id) ? "pide" : (flash && flash.id === id) ? "hecha" : "";
  const notaDe = (id) => litMap.get(id) || null;
  const mia = (id) => g.practica === "dos" || (id[0] === "L") === (g.practica === "L");   // a dos manos, la que suena sola no se toca
  const abajo = useCallback((b, lat, oct, ts) => { if (prefs.escucha || !mia(b.id)) return; startNote(b.id, LAT[lat] || lat, oct); g.toque(b.id, ts); }, [startNote, g.toque, g.practica, prefs.escucha]);   // eslint-disable-line react-hooks/exhaustive-deps
  const arriba = useCallback((id) => { if (mia(id)) stopNote(id); }, [stopNote, g.practica]);   // eslint-disable-line react-hooks/exhaustive-deps
  const pintar = (it, ex = extra) => <TeclaGuiada key={it.b.id} it={it} fuelle={fuelle} estado={estadoDe(it.b.id)} nota={notaDe(it.b.id)} nombres={prefs.nombres} abajo={abajo} arriba={arriba} extra={ex} />;

  const boton = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 44, padding: "0 14px", borderRadius: 10, cursor: "pointer", background: "#121214", border: "1px solid #2a2a2e", color: "#d6d6da" };
  const claro = { ...boton, background: "#ececec", color: "#101012" };
  const etq = { fontFamily: UI_FONT, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7c7c82", fontWeight: 600 };
  const estilo = { boton, etq };
  const total = prep ? (prefs.modo === "espera" ? g.ej.pasos.length : prep.notas.length) : 0, hechas = Math.min(vista.hechas, total);
  const pct = (v) => `${Math.round(v * 100)} %`;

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
          aviso={"La ven sólo vos y los administradores, que pueden compartirla con personas puntuales o publicarla para todos."} />
        {fallo && <p role="alert" style={{ color: "#e08a84", fontSize: 13, margin: "10px 0 0" }}>{fallo}</p>}
        {editor.previa && <button onClick={borrarCancion} disabled={guardando} style={{ ...boton, marginTop: 14, color: "#e08a84" }}>🗑 Borrar esta canción</button>}
      </div>
    </div>
  );

  if (!prep) return (
    <div style={{ position: "fixed", inset: 0, zIndex: 2147483000, background: "#0b0b0c", color: "#ececec", fontFamily: UI_FONT, padding: 24 }}>
      <button onClick={onSalir} style={boton}>✕ Salir</button>
      {g.dos ? <p style={{ marginTop: 20 }}>Hay momentos de esta canción que no se pueden tocar con las dos manos en la misma dirección del fuelle, o con notas que no están en el teclado (compases {[...new Set((falta || []).map((i) => 1 + Math.floor(eventosDe(cancion)[i].t / (cancion.compas[0] * 4 / cancion.compas[1]) + 1e-6)))].join(", ")}).</p>
        : <p style={{ marginTop: 20 }}>Esta canción tiene notas que la mano {cancion.mano === "L" ? "izquierda" : "derecha"} no puede tocar (notas {(falta || []).map((i) => i + 1).join(", ")}).</p>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {cancion.origen === "base" && (cancion.dueno === bd.yoId || bd.esAdmin) && <button onClick={() => setEditor({ previa: cancion })} style={boton}>✎ Corregirla</button>}
        <button onClick={() => setPref("cancion", bd.canciones[0].id)} style={boton}>♫ Volver a la primera canción</button>
      </div>
      {overlayEditor}
    </div>
  );

  const manoSig = g.dos && prefs.modo !== "ver" ? { R: "L", L: "dos" }[g.practica] || null : null;   // primero una mano, después la otra y después se juntan
  const enAcordeon = !g.dos || !validar({ ...cancion, izq: undefined }).length;   // el acordeón toca la melodía: tiene que ser de a una nota
  const play = () => (fase === "va" || fase === "entre" ? g.pausar() : fase === "pausa" ? g.seguir() : g.empezar());
  const abrirHoja = (h) => { g.pausar(); setMenu(false); setHoja((x) => (x === h ? null : h)); };
  const elegirFuelle = (v) => { g.pausar(); setPref("fuelle", v); };
  const detalleFuelle = g.fuelleModo === "auto" ? `Cambia de dirección donde cuesta menos y sin pasar de ${FUELLE_MAXIMO} s seguidos en una. Esta canción: ${prep.cambios} cambios, la corrida más larga ${prep.corridaMax} s. Se puede corregir nota por nota con «✎ Editar el fuelle».`
    : `Sirve para estudiar una dirección sola, aunque el fuelle real no aguante tantos segundos seguidos.`;

  return (
    <div ref={raizRef} data-toque-limpio data-cancion={fase} data-modo={prefs.modo} style={{ position: "fixed", inset: 0, zIndex: 2147483000, display: "flex", flexDirection: "column", background: "linear-gradient(160deg,#09090a 0%,#0f0f10 55%,#111113 100%)", color: "#ececec", fontFamily: UI_FONT }}>
      <style>{ESTILO_GUIADA + ESTILO_TOQUE + ESTILO_FUELLE + ESTILO_MANDOS}</style>
      {/* mandos-1: sin barras. El avance es una línea fina arriba; los mandos viven en las esquinas de arriba, lejos del teclado. */}
      <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={hechas} aria-label="Avance de la canción" style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, zIndex: 9, background: "#1b1b1e" }}>
        <div style={{ width: total ? `${(hechas / total) * 100}%` : 0, height: "100%", background: "linear-gradient(90deg,#ffd400,#3ddc84)", transition: "width .2s" }} />
      </div>
      <p data-cuenta-notas="" style={{ position: "absolute", bottom: "max(6px, env(safe-area-inset-bottom))", left: 0, right: 0, margin: 0, textAlign: "center", zIndex: 8, pointerEvents: "none", fontSize: 13, color: "#9a9aa0", fontVariantNumeric: "tabular-nums", opacity: fase === "va" ? 0.5 : 1 }}>
        {fase === "va" ? "" : `♫ ${cancion.titulo}${!g.repite && g.iParte >= 0 && g.partes[g.iParte] ? " · " + g.partes[g.iParte].nombre : ""} · `}{g.repite && <span data-repitiendo="">{`${nombreTramo(g.repite)} · vuelta ${g.vueltas.n + 1} · `}</span>}{hechas} de {total}{vista.errores ? ` · ✖ ${vista.errores}` : ""}{fase === "va" ? "" : ` · ${pct(prefs.vel)}`}</p>
      {<Esquinas tenue={fase === "va" && !hoja} fase={fase} hoja={hoja} onAtras={onSalir} onConfig={() => abrirHoja("config")} onTiempo={() => abrirHoja("tiempo")} onPlay={() => { setHoja(null); play(); }} />}

      <div ref={escenaRef} data-escena style={{ flex: 1, minHeight: 0, minWidth: 0, display: "flex", position: "relative", overflow: "hidden", touchAction: "none", paddingTop: pantalla.w < 720 ? 122 : 64, paddingBottom: "calc(18px + env(safe-area-inset-bottom))" }}>
        {dosSueltas && <TecladosDos datos={datos} area={area} practica={g.practica} pintar={pintar} libre={pantalla.w < 720 ? 140 : 82} />}
        {!enReal && !g.dos && (
          <div style={{ margin: "auto", display: "flex", gap: GAP * k, padding: 12, alignItems: "center" }}>
            {G.map((x, i) => (
              <div key={manos[i]} style={{ width: Math.ceil(x.W * k), height: Math.ceil(x.H * k), flexShrink: 0 }}>
                <div style={{ position: "relative", width: x.W, height: x.H, transform: `scale(${k})`, transformOrigin: "top left", background: "linear-gradient(145deg,#1d1d1d,#101010)", borderRadius: 16, boxShadow: "0 14px 22px -10px rgba(0,0,0,.95)", touchAction: "none" }}>
                  {x.items.map((it) => pintar(it))}
                </div>
              </div>
            ))}
          </div>
        )}
        <CartelFuelle fuelle={fuelle} aviso={aviso} {...lugarCartel(pantalla.w, fase === "va" && !hoja)} onCambia={darVuelta} />
        {noVuelta && <p role="alert" data-no-vuelta="" style={{ position: "absolute", left: "50%", top: 124, transform: "translateX(-50%)", margin: 0, zIndex: 9, fontSize: 14, fontWeight: 700, color: "#fff", background: "#3a1512f2", borderRadius: 10, padding: "8px 14px", pointerEvents: "none", maxWidth: "80vw", textAlign: "center" }}>
          {noVuelta === "abre" ? "Esta nota no está abriendo: el fuelle sigue como estaba." : "Esta nota no está cerrando: el fuelle sigue como estaba."}</p>}
        {prefs.escucha && <ReferenciaLa general={generalDe(g.afin.reg)} />}
        {prefs.escucha && <p data-escucha-estado="" style={{ position: "absolute", left: 10, bottom: 24, margin: 0, zIndex: 6, fontSize: 13, color: esc.error ? "#ff8a80" : "#9fe0b0", background: "#000a", borderRadius: 8, padding: "2px 8px", pointerEvents: "none" }}>
          {esc.error || (esc.lista ? `🎤 ${esc.oyendo.length ? esc.oyendo.map((o) => nombreMidi(o.midi)).join(" · ") : "escuchando…"}` : "🎤 abriendo el micrófono…")}</p>}
        {fase === "entre" && <p data-entre="" style={{ position: "absolute", left: 0, right: 0, top: "30%", textAlign: "center", margin: 0, zIndex: 7, fontSize: 24, fontWeight: 800, color: g.vueltas.limpias ? "#3ddc84" : "#ffd400", pointerEvents: "none" }}>{g.vueltas.limpias ? "¡Limpia! Una más." : "Otra vuelta"}</p>}
        {fase === "va" && vista.bt < 0 && <p data-cuenta style={{ position: "absolute", left: 0, right: 0, top: "30%", textAlign: "center", margin: 0, fontSize: 40, fontWeight: 800, color: "#ffd400", pointerEvents: "none" }}>{Math.ceil(-vista.bt)}</p>}
        {fase === "fin" && <ResumenCancion r={resumen} g={g} onSiguiente={!g.repite && g.iParte >= 0 && g.iParte + 1 < g.partes.length ? () => g.elegirParte(g.iParte + 1) : null} siguienteNombre={g.iParte >= 0 && g.partes[g.iParte + 1] ? g.partes[g.iParte + 1].nombre : ""} onMano={manoSig ? () => setPref("practica", manoSig) : null} manoNombre={manoSig === "L" ? "Ahora la izquierda ▶" : "Ahora las dos juntas ▶"} onRepetir={() => { if (g.repite) g.repetir(g.repite); g.empezar(); }} onCerrar={g.alPrincipio} onVolver={tareaFin && onVolverTareas ? onVolverTareas : null} estilo={estilo}>{gr.activo && <Tomas gr={gr} boton={boton} />}</ResumenCancion>}
      </div>

      {enReal && (
        <div style={{ position: "absolute", inset: 0, zIndex: 1, pointerEvents: "none", overflow: "hidden" }}>
          {colocados.map((c) => (
            <div key={c.mano} style={{ position: "absolute", left: c.left, top: c.top, width: c.w, height: c.h, transformOrigin: "50% 50%", pointerEvents: "none", transform: `translate(${c.tx}px, ${c.ty}px) rotate(${c.rot}deg)` }}>
              <div style={{ position: "relative", width: c.g.W, height: c.g.H, transform: `scale(${kReal})`, transformOrigin: "top left", borderRadius: 16, pointerEvents: "none", background: "linear-gradient(145deg,#1d1d1d,#101010)" }}>
                {c.g.items.map((it) => (g.dos || c.mano === mano ? pintar(it) : null))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Cascada viva={g.viva} clk={g.clk} activa={fase !== "fin"} pos={pos} escenaRef={escenaRef} raizRef={raizRef} />
      {!hoja && !menu && !editor && <PlayGrande fase={fase} onPlay={play} modoTexto={`${MODOS.find(([m]) => m === prefs.modo)[1]}: ${AYUDA[prefs.modo]}`} arriba={g.dos ? (pantalla.w < 720 ? 120 : 84) : null}>{g.dos ? <QueMano g={g} boton={boton} claro={claro} corta /> : g.costaron.length && !g.repite && fase === "listo" ? <RetomarCompases g={g} boton={boton} /> : null}</PlayGrande>}

      {hoja === "config" && (
        <Hoja lado="izq" id="config" titulo="Configuración" onCerrar={() => setHoja(null)}>
          <Seccion titulo="Canción">
            <button onClick={() => { setHoja(null); setMenu(true); }} style={{ ...boton, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} aria-expanded={menu}>♫ {cancion.titulo}</button>
            {g.partes.length > 0 && (
              <div role="group" aria-label="Parte de la canción" data-desliza="" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {[["Toda", -1], ...g.partes.map((p, i) => [p.nombre, i])].map(([n, i]) => (
                  <button key={i} data-parte={i} onClick={() => { g.pausar(); g.elegirParte(i); }} aria-pressed={!g.repite && g.iParte === i}
                    style={{ ...(!g.repite && g.iParte === i ? claro : boton), minHeight: 38, padding: "0 12px", fontSize: 13, whiteSpace: "nowrap" }}>{n}</button>
                ))}
              </div>
            )}
            {onAcordeon && enAcordeon && <button onClick={() => { g.pausar(); stopAllNotes(); onAcordeon({ cancion: String(cancion.id), parte: g.iParte >= 0 && g.partes[g.iParte] ? g.partes[g.iParte].nombre : null }); }} style={boton} aria-label="Tocar esta canción en el acordeón">🪗 Tocarla en el acordeón</button>}
          </Seccion>
          <Seccion titulo="Fuelle">
            <FuelleGrande modo={g.fuelleModo} falta={g.faltaFuelle} onElegir={elegirFuelle} detalle={detalleFuelle} />
          </Seccion>
          <SeccionEscucha g={g} esc={esc} estilo={estilo} onCalibrar={onCalibrar ? () => { g.pausar(); setHoja(null); onCalibrar(); } : null} onEditarFuelle={() => { g.pausar(); setEditFuelle(true); setHoja(null); }} onMedir={() => { g.pausar(); setMidiendo(true); setHoja(null); }} />
          <Seccion titulo="Pantalla">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button onClick={() => setPref("nombres", !prefs.nombres)} aria-pressed={prefs.nombres} style={prefs.nombres ? claro : boton}>Nombres en los botones</button>
              <button onClick={() => setPref("silicona", !prefs.silicona)} aria-pressed={prefs.silicona} style={prefs.silicona ? claro : boton}>Sobre la silicona</button>
              {completaSi && <button onClick={alternarCompleta} style={boton} aria-label="Pantalla completa del navegador">{completa ? "⤢ Salir de pantalla completa" : "⛶ Pantalla completa"}</button>}
            </div>
            {prefs.silicona && !ejec && <p style={{ fontSize: 12.5, color: "#e0b14a", margin: 0 }}>Todavía no hay un teclado alineado: en Ejecución elegí «Ambas», «Tamaño real» y «Alinear», y volvé.</p>}
          </Seccion>
          <AyudaTablet />
          <p style={{ fontSize: 12, color: "#9a9aa0", margin: 0, lineHeight: 1.45 }}><Credito c={cancion} /> <span style={{ color: "#c9a227" }}>Experimental.</span></p>
        </Hoja>
      )}
      {hoja === "tiempo" && (
        <Hoja lado="der" id="tiempo" titulo="Tiempo y reproducción" onCerrar={() => setHoja(null)}>
          <Seccion titulo="Modo">
            <div role="group" aria-label="Modo" style={{ display: "grid", gap: 8 }}>
              {MODOS.map(([m, t]) => <button key={m} data-modo-cancion={m} onClick={() => setPref("modo", m)} aria-pressed={prefs.modo === m}
                style={{ ...(prefs.modo === m ? claro : boton), textAlign: "left", minHeight: 56, padding: "8px 14px" }}><b style={{ fontSize: 16 }}>{t}</b><span style={{ display: "block", fontSize: 12, fontWeight: 500, opacity: 0.8 }}>{AYUDA[m]}</span></button>)}
            </div>
          </Seccion>
          <Seccion titulo="Repetir compases"><ElegirCompases g={g} boton={boton} claro={claro} /></Seccion>
          <Seccion titulo={g.dos ? "Qué mano practico" : "Metrónomo"}><QueMano g={g} boton={boton} claro={claro} /></Seccion>
          <Seccion titulo="Velocidad">
            <div role="group" aria-label="Velocidad" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button onClick={() => g.cambiarVel(-0.05)} style={{ ...boton, padding: 0, minWidth: 56, fontSize: 22 }} aria-label="Más despacio">−</button>
              <span style={{ minWidth: 70, textAlign: "center", fontSize: 20, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{pct(prefs.vel)}</span>
              <button onClick={() => g.cambiarVel(0.05)} style={{ ...boton, padding: 0, minWidth: 56, fontSize: 22 }} aria-label="Más rápido">+</button>
            </div>
            <button onClick={() => setPref("autoVel", !prefs.autoVel)} aria-pressed={prefs.autoVel} style={prefs.autoVel ? claro : boton}>Subir la velocidad sola (en Ritmo, si salió bien)</button>
          </Seccion>
          {puedeGrabarse() && <Seccion titulo="Grabarme"><SeccionGrabarme gr={gr} boton={boton} claro={claro} /></Seccion>}
          <Seccion titulo="Reproducción">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button onClick={() => { g.alPrincipio(); setHoja(null); }} disabled={fase === "listo"} style={{ ...boton, opacity: fase === "listo" ? .4 : 1 }} aria-label="Volver al principio">⏮ Al principio</button>
              {g.ac.hay && <button data-grabacion="" onClick={alternarGrab} aria-pressed={conGrab} style={conGrab ? claro : boton} title="La grabación de la canción suena detrás y las barras corren con ella">
                {conGrab && g.ac.estado === "cargando" ? "🎧 Trayendo…" : conGrab && g.ac.estado === "error" ? "🎧 No se pudo traer" : "🎧 Con la grabación"}</button>}
              <button onClick={() => { setCalibrando(true); setHoja(null); }} style={boton}>⏱ Ajustar el retraso ({prefs.ajusteMs} ms)</button>
            </div>
          </Seccion>
        </Hoja>
      )}
      {menu && <MenuCanciones lista={bd.canciones} actual={cancion.id} onElegir={(id) => { setPref("cancion", id); setMenu(false); }} onCerrar={() => setMenu(false)} estilo={estilo}
        yoId={bd.yoId} esAdmin={bd.esAdmin} onNueva={bd.api ? () => { setMenu(false); setHoja(null); setEditor({ previa: null }); } : null} onEditar={bd.api ? (c) => { setMenu(false); setHoja(null); setEditor({ previa: c }); } : null} />}
      {overlayEditor}
      {midiendo && <MedirMicrofono actual={prefs.microMs} onUsar={(v) => { setPref("microMs", v); setMidiendo(false); }} onCerrar={() => setMidiendo(false)} estilo={estilo} />}
      {calibrando && <Calibrador valor={prefs.ajusteMs} onAplicar={(v) => { if (v !== null) setPref("ajusteMs", v); setCalibrando(false); }} onCerrar={() => setCalibrando(false)} estilo={estilo} />}
      {editFuelle && g.prepElegida && <EditorFuelle prepTodo={g.prepElegida} probar={g.probarFijos} fijar={g.fijar} hay={!!g.fijos} auto={g.fuelleModo === "auto"} onCerrar={() => setEditFuelle(false)} estilo={estilo} />}
    </div>
  );
}
