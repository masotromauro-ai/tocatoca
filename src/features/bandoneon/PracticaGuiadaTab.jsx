// La pestaña Práctica guiada (experimental): el bandoneón completo en pantalla, con los botones que hay que tocar iluminados de a uno
// (o de a varios, en un acorde). Cuando la persona toca el botón pedido se ilumina el que sigue; si toca otro, no pasa nada y se anota el error.
// Se puede empezar, pausar, repetir y pasar al ejercicio o a la serie que sigue. Los ejercicios son los del sitio (escalas, grados, arpegios,
// acordes, líneas del teclado y las tareas del profesor). Con «Sobre la silicona» el teclado queda como se alineó en Ejecución.
// Qué se ilumina y cuándo avanza: shared/bandoneon/guiada*.js · el estado: useGuiada.js · la tecla y los menús: GuiadaPiezas.jsx.

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { LAT } from "../../shared/teoria/notas.js";
import { UI_FONT } from "../../shared/ui/tema.js";
import { BTN_SIZE } from "../../shared/bandoneon/layouts.js";
import { nombreMano } from "../../shared/bandoneon/guiada.js";
import { useSonidoEjecucion, PRESION_INICIAL } from "./sonidoEjecucion.js";
import { GAP, U, geometria, conMedidas, colocar } from "./ejecucionGeometria.js";
import { Opciones } from "./EjecucionPiezas.jsx";
import { TeclaGuiada, MenuSeries, Resumen, PanelDedos, ESTILO_GUIADA, reloj } from "./GuiadaPiezas.jsx";
import { dedosDeEjercicio } from "../../shared/canciones/texto.js";
import { useGuiada, leerEjecucion } from "./useGuiada.js";
import { ESTILO_TOQUE, useToqueLimpio } from "../../shared/ui/toqueLimpio.js";

const MAX_ESCALA = 3.2;
const ASOMA_MS = 5000;   // con la pantalla limpia, cuánto se quedan a la vista los mandos que se asomaron tocando una esquina (si no se los usa)
const esquinaDe = (x, y, w, h) => { const r = Math.max(56, Math.min(w, h) * 0.16); return (x < r || x > w - r) && (y < r || y > h - r); };
const MARGEN_U = 4, EXTRA_MM = 2, RESTA_MM = 1;   // los mismos botones que en Ejecución: algo más grandes para el dedo, sin que se toquen

// `pedido` + `onVolverTareas` + `onTerminada`: cuando una tarea de «Mis tareas» abre este ejercicio (etapa 6): al terminarlo se marca hecha y se ofrece volver.
export function PracticaGuiadaTab({ onSalir, pedido = null, onVolverTareas = null, onTerminada = null, seriesNivel = null, arrancar = 0, tareasDe = undefined }) {
  const g = useGuiada(pedido, seriesNivel, !!arrancar, tareasDe);
  const { ej, fase, prefs, setPref, luz, st, lista, iEj, previa, malId, seg, series, serie, menu, setMenu, tareas } = g;
  const [opciones, setOpciones] = useState(false), [dedos, setDedos] = useState(false);
  const esAdmin = !!g.apiCont && g.apiCont.yo.rol === "admin";
  const [pulsadas, setPulsadas] = useState([]);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [vista, setVista] = useState({ w: typeof window === "undefined" ? 1024 : window.innerWidth, h: typeof window === "undefined" ? 768 : window.innerHeight });
  const [completa, setCompleta] = useState(false);
  // «Pantalla limpia» (7-dic-2026, Mauro: «al ejercicio sólo le interesa el botón y su iluminación»): con ⛶ el teclado ocupa TODA la pantalla y
  // las barras se esconden; aparecen al tocar una esquina libre (o solas cuando el ejercicio no está andando) y se vuelven a esconder.
  const [limpia, setLimpia] = useState(false), [asoma, setAsoma] = useState(false), [ayudaLimpia, setAyudaLimpia] = useState(false);
  const asomaRef = useRef(null);
  const raizRef = useRef(null), escenaRef = useRef(null);
  useToqueLimpio(raizRef);
  const { startNote, stopNote, stopAllNotes, setPresion } = useSonidoEjecucion({ bellows: prefs.fuelle });
  useEffect(() => { setPresion(PRESION_INICIAL); }, [setPresion]);

  // La tarea que abrió este ejercicio se marca hecha cuando se termina (una sola vez por vuelta)
  const tareaFin = fase === "fin" && pedido && ej && ej.id === pedido.ejId;
  useEffect(() => { if (tareaFin && onTerminada) onTerminada(pedido.tareaId); }, [tareaFin]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Mide la zona del teclado y la pantalla entera
  useEffect(() => {
    const medir = () => {
      if (escenaRef.current) setArea({ w: escenaRef.current.clientWidth, h: escenaRef.current.clientHeight });
      if (raizRef.current) setVista({ w: raizRef.current.clientWidth, h: raizRef.current.clientHeight });
    };
    medir();
    let ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(medir); [escenaRef.current, raizRef.current].forEach((el) => el && ro.observe(el)); }
    window.addEventListener("resize", medir);
    return () => { if (ro) ro.disconnect(); window.removeEventListener("resize", medir); };
  }, []);

  // La pantalla no se mueve mientras se toca; al salir se suelta todo
  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const soltar = () => { stopAllNotes(); setPulsadas([]); };
    const fs = () => { const si = !!(document.fullscreenElement || document.webkitFullscreenElement); setCompleta(si); if (!si) setLimpia(false); };
    window.addEventListener("blur", soltar); document.addEventListener("fullscreenchange", fs); document.addEventListener("webkitfullscreenchange", fs);
    return () => {
      clearTimeout(asomaRef.current);
      document.body.style.overflow = previo;
      window.removeEventListener("blur", soltar); document.removeEventListener("fullscreenchange", fs); document.removeEventListener("webkitfullscreenchange", fs);
      stopAllNotes();
      try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {}
    };
  }, [stopAllNotes]);
  useEffect(() => { stopAllNotes(); setPulsadas([]); }, [prefs.fuelle, prefs.mano, prefs.forma, stopAllNotes]);

  // ⛶ prende la pantalla limpia y, si el navegador deja, también su pantalla completa (en el iPhone no deja: la limpia anda igual)
  const alternarCompleta = () => {
    const prender = !limpia;
    setLimpia(prender); setAsoma(false); clearTimeout(asomaRef.current);
    if (prender) { setAyudaLimpia(true); setTimeout(() => setAyudaLimpia(false), 3500); }
    try {
      const hay = document.fullscreenElement || document.webkitFullscreenElement;
      if (!prender && hay) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else if (prender && !hay) { const el = document.documentElement; const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) { const r = f.call(el); if (r && r.catch) r.catch(() => {}); } }
    } catch (e) {}
  };
  useEffect(() => { if (fase === "va") { clearTimeout(asomaRef.current); setAsoma(false); } }, [fase]);   // al empezar o seguir, el teclado queda solo
  const asomar = () => { setAsoma(true); clearTimeout(asomaRef.current); asomaRef.current = setTimeout(() => setAsoma(false), ASOMA_MS); };
  const esconder = () => { setAsoma(false); clearTimeout(asomaRef.current); };
  // Un toque en una esquina, fuera de los botones, asoma los mandos (o los vuelve a esconder). Los botones del teclado nunca se tapan con una zona.
  const tocaEsquina = (e) => {
    if (!limpia || (e.target.closest && e.target.closest("[data-btn]"))) return;
    if (!esquinaDe(e.clientX, e.clientY, vista.w, vista.h)) return;
    if (asoma) esconder(); else asomar();
  };

  // Teclas del teclado de la computadora: espacio empieza o pausa, flechas cambian de ejercicio
  useEffect(() => {
    const f = (e) => {
      if (e.target && /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName)) return;
      if (e.code === "Space") { e.preventDefault(); if (g.fase === "va") g.pausar(); else if (g.fase === "pausa") g.seguir(); else g.empezar(); }
      else if (e.key === "ArrowRight") g.siguiente(); else if (e.key === "ArrowLeft") g.anterior();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [g]);

  // ── Los dos teclados: ajustados a la pantalla, o a tamaño real y en el lugar donde se alinearon en Ejecución ──
  const ejec = useMemo(leerEjecucion, [prefs.silicona, opciones]);
  const enReal = prefs.silicona && !!ejec;
  // «Una mano»: se dibuja sólo la mano que practica el ejercicio, a toda la pantalla (un ejercicio de dos manos, como los acordes, muestra las dos).
  // Sobre la silicona siempre van las dos: el lugar de cada teclado se alineó con las dos puestas.
  const soloUna = prefs.una && !enReal && !!ej && ej.mano !== "LR";
  // Una sola mano llena la pantalla con la forma que mejor le queda: horizontal («Piano») en pantalla ancha, vertical («Real») en pantalla alta
  const forma = enReal ? ejec.forma : soloUna ? (vista.w >= vista.h ? "piano" : "real") : prefs.forma;
  const manos = soloUna ? [ej.mano === "L" ? "izq" : "der"] : ["izq", "der"];
  const datos = useMemo(() => ({ izq: conMedidas(g.datos.left, "izq"), der: conMedidas(g.datos.right, "der") }), [g.datos]);
  const G = useMemo(() => manos.map((m) => geometria(datos[m], forma, m)), [datos, forma, soloUna, ej && ej.mano]);   // eslint-disable-line react-hooks/exhaustive-deps
  const TW = G.reduce((s, x) => s + x.W, 0) + GAP * (G.length - 1), TH = Math.max(...G.map((x) => x.H));
  const borde = limpia ? 4 : 12;   // con la pantalla limpia el teclado llega casi al borde
  const kAjuste = Math.min(Math.max(60, area.w - 2 * borde) / TW, Math.max(60, area.h - 2 * borde) / TH, MAX_ESCALA);
  const kReal = enReal ? ejec.pxcm / 10 / U : 1;
  const k = enReal ? kReal : kAjuste;
  const mmU = (enReal ? ejec.pxcm : 38) / 10 / k;
  const extraMax = Math.max(0, Math.min(...G.map((x) => x.sep)) - BTN_SIZE - MARGEN_U);
  const extra = Math.max(0, Math.min(extraMax, EXTRA_MM * mmU) - RESTA_MM * mmU);
  const colocados = useMemo(() => enReal ? colocar(G, manos, forma, kReal, vista, ejec.pos, ejec.pxcm, completa ? "fs" : "nf") : [], [enReal, G, forma, kReal, vista, ejec, completa]);   // eslint-disable-line react-hooks/exhaustive-deps

  // ── Qué se ve en cada botón ──
  const pidenMap = new Map(luz.pide.map((n) => [n.id, n])), hechasMap = new Map(luz.hechas.map((n) => [n.id, n]));
  const estadoDe = (id) => malId === id ? "mal" : pidenMap.has(id) ? "pide" : hechasMap.has(id) ? "hecha" : previa.includes(id) && fase === "va" ? "previa" : "";
  const notaDe = (id) => pidenMap.get(id) || hechasMap.get(id) || null;

  const abajo = useCallback((b, lat, oct) => {
    if (asomaRef.current) { clearTimeout(asomaRef.current); asomaRef.current = null; setAsoma(false); }   // se toca el teclado: los mandos se van
    startNote(b.id, LAT[lat] || lat, oct);
    setPulsadas((p) => p.includes(b.id) ? p : [...p, b.id]);
    g.toque(b.id);
  }, [startNote, g.toque]);   // eslint-disable-line react-hooks/exhaustive-deps
  const arriba = useCallback((id) => { stopNote(id); setPulsadas((p) => p.includes(id) ? p.filter((x) => x !== id) : p); }, [stopNote]);
  const pintar = (it) => <TeclaGuiada key={it.b.id} it={it} fuelle={prefs.fuelle} estado={estadoDe(it.b.id)} nota={notaDe(it.b.id)} nombres={prefs.nombres} abajo={abajo} arriba={arriba} extra={extra} />;

  const boton = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 44, padding: "0 14px", borderRadius: 10, cursor: "pointer", background: "#121214", border: "1px solid #2a2a2e", color: "#d6d6da" };
  const claro = { ...boton, background: "#ececec", color: "#101012" };
  const etq = { fontFamily: UI_FONT, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7c7c82", fontWeight: 600 };
  const estilo = { boton, etq };
  const total = ej ? ej.pasos.length : 0, hecho = ej ? Math.min(st.paso, total) : 0;
  const vacio = !ej;
  // Con la pantalla limpia, las barras flotan encima del teclado y sólo se ven si hacen falta: ejercicio sin andar, un menú abierto o una esquina tocada
  const verMandos = !limpia || fase !== "va" || asoma || menu || opciones || dedos;
  const flota = (arriba) => limpia ? { position: "absolute", left: 0, right: 0, [arriba ? "top" : "bottom"]: 0, zIndex: 7, transition: "transform .18s, opacity .18s",
    transform: verMandos ? "none" : `translateY(${arriba ? -100 : 100}%)`, opacity: verMandos ? 1 : 0, pointerEvents: verMandos ? "auto" : "none" } : { position: "relative", zIndex: 3 };

  return (
    <div ref={raizRef} data-guiada={fase} data-toque-limpio="" style={{ position: "fixed", inset: 0, zIndex: 2147483000, display: "flex", flexDirection: "column", background: "linear-gradient(160deg,#09090a 0%,#0f0f10 55%,#111113 100%)", color: "#ececec", fontFamily: UI_FONT }}>
      <style>{ESTILO_GUIADA + ESTILO_TOQUE}</style>

      {/* Barra de arriba: salir, la serie, el ejercicio y el avance (con la pantalla limpia, flotando y escondida mientras se toca) */}
      <div data-mandos="arriba" aria-hidden={!verMandos} style={flota(true)}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "8px 12px", borderBottom: "1px solid #1f1f22", background: "rgba(10,10,11,.94)", flexShrink: 0 }}>
        <button onClick={onSalir} style={boton} aria-label="Salir de la práctica guiada">✕ Salir</button>
        <button onClick={() => { g.pausar(); setMenu((m) => !m); setOpciones(false); }} style={{ ...boton, maxWidth: "46vw", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} aria-expanded={menu}>☰ {serie.titulo}</button>
        <div style={{ flex: 1, minWidth: 140 }}>
          <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.2 }}>{ej ? ej.titulo : "Esta serie no tiene ejercicios para esta mano"}</div>
          {ej && <div style={{ fontSize: 12.5, color: "#9a9aa0", marginTop: 2 }}>{ej.detalle} · ejercicio {iEj + 1} de {lista.length}</div>}
        </div>
        <span style={{ ...etq, color: "#c9a227", border: "1px solid #5a4a10", borderRadius: 8, padding: "3px 8px" }}>experimental</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setPref("una", !prefs.una)} aria-pressed={prefs.una} disabled={enReal} title={enReal ? "Sobre la silicona se ven siempre las dos manos" : undefined}
            style={{ ...(prefs.una && !enReal ? claro : boton), opacity: enReal ? .4 : 1 }}>{prefs.una ? "◧ Una mano" : "◫ Las dos"}</button>
          <button onClick={() => { g.pausar(); setOpciones((o) => !o); setMenu(false); }} style={{ ...boton, background: opciones ? "#ececec" : "#121214", color: opciones ? "#101012" : "#d6d6da" }} aria-expanded={opciones}>⚙ Opciones</button>
          {esAdmin && ej && <button onClick={() => { g.pausar(); setDedos((d) => !d); setOpciones(false); setMenu(false); }} style={{ ...boton, background: dedos ? "#ececec" : "#121214", color: dedos ? "#101012" : "#d6d6da" }} aria-expanded={dedos}>✎ Dedos</button>}
          <button onClick={alternarCompleta} style={limpia ? claro : boton} aria-pressed={limpia} aria-label={limpia ? "Salir de la pantalla limpia" : "Pantalla limpia: el teclado ocupa toda la pantalla"}>{limpia ? "⤢" : "⛶"}</button>
        </div>
      </div>

      {/* Avance del ejercicio */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 14px", flexShrink: 0, background: "#0b0b0c", borderBottom: "1px solid #1a1a1c" }}>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={hecho} aria-label="Avance del ejercicio" style={{ flex: 1, height: 10, borderRadius: 5, background: "#1b1b1e", overflow: "hidden" }}>
          <div style={{ width: total ? `${(hecho / total) * 100}%` : 0, height: "100%", background: "linear-gradient(90deg,#ffd400,#3ddc84)", transition: "width .2s" }} />
        </div>
        <span style={{ fontSize: 13, color: "#c8c8cc", minWidth: 150, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
          {total ? `${hecho} de ${total}` : ""} · ⏱ {reloj(seg)}{st.errores ? ` · ✖ ${st.errores}` : ""}
        </span>
      </div>
      </div>

      {dedos && ej && <PanelDedos key={ej.id} ej={ej} dedosHoy={dedosDeEjercicio(ej)} estilo={estilo} onCerrar={() => setDedos(false)} onGuardar={async (t) => { await g.apiCont.guardarDigitacion(ej.id, t); await g.recargarDig(); }} />}
      {menu && <MenuSeries series={series} actual={serie.id} onElegir={g.elegirSerie} onCerrar={() => setMenu(false)} estilo={estilo} />}

      {opciones && (
        <div style={{ position: "absolute", top: 58, right: 12, zIndex: 8, boxSizing: "border-box", width: 520, maxWidth: "calc(100vw - 24px)", maxHeight: "calc(100% - 140px)", overflowY: "auto", touchAction: "pan-y",
          background: "#101012", border: "1px solid #2a2a2e", borderRadius: 14, padding: 14, boxShadow: "0 18px 40px rgba(0,0,0,.7)", display: "grid", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <p style={{ ...etq, flex: 1, margin: 0 }}>Opciones</p>
            <button onClick={() => setOpciones(false)} style={{ ...boton, minHeight: 36, minWidth: 36, padding: 0 }} aria-label="Cerrar">✕</button>
          </div>
          <div><p style={etq}>Mano que practica</p><Opciones etiqueta="Mano" valor={prefs.mano} onCambia={(v) => setPref("mano", v)} opciones={[["L", "Izquierda"], ["R", "Derecha"]]} /></div>
          <div><p style={etq}>Fuelle</p><Opciones etiqueta="Fuelle" valor={prefs.fuelle} onCambia={(v) => setPref("fuelle", v)} opciones={[["abre", "Abre"], ["cierra", "Cierra"]]} /></div>
          <div><p style={etq}>Las escalas</p><Opciones etiqueta="Sentido de las escalas" valor={prefs.dir} onCambia={(v) => setPref("dir", v)} opciones={[["sube", "Suben"], ["baja", "Bajan"], ["ida", "Suben y bajan"]]} /></div>
          <div><p style={etq}>Forma del teclado</p><Opciones etiqueta="Forma" valor={prefs.forma} onCambia={(v) => setPref("forma", v)} opciones={[["real", "Real"], ["piano", "Piano"]]} /></div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button onClick={() => setPref("nombres", !prefs.nombres)} aria-pressed={prefs.nombres} style={prefs.nombres ? claro : boton}>Nombres en los botones</button>
            <button onClick={() => setPref("auto", !prefs.auto)} aria-pressed={prefs.auto} style={prefs.auto ? claro : boton}>Pasar solo al siguiente</button>
            <button onClick={() => setPref("una", !prefs.una)} aria-pressed={prefs.una} style={prefs.una ? claro : boton}>Una sola mano a pantalla completa</button>
            <button onClick={() => setPref("silicona", !prefs.silicona)} aria-pressed={prefs.silicona} style={prefs.silicona ? claro : boton}>Sobre la silicona</button>
          </div>
          {prefs.una && !prefs.silicona && <p style={{ fontSize: 12.5, color: "#9a9aa0", margin: 0 }}>Con una sola mano, la forma del teclado se elige sola según cómo tengas la pantalla (horizontal: «Piano»; vertical: «Real»), para que los botones queden lo más grandes posible. Los ejercicios de dos manos (acordes) siguen mostrando las dos.</p>}
          {prefs.silicona && !ejec && <p style={{ fontSize: 12.5, color: "#e0b14a", margin: 0 }}>Todavía no hay un teclado alineado: en Ejecución elegí «Ambas», «Tamaño real» y «Alinear», y volvé.</p>}
          {prefs.silicona && ejec && <p style={{ fontSize: 12.5, color: "#9a9aa0", margin: 0 }}>Usa el tamaño y el lugar que dejaste en Ejecución. Si movés algo allá, se ve acá la próxima vez que abras esta lista.</p>}
          {tareas === "sin" && <p style={{ fontSize: 12.5, color: "#9a9aa0", margin: 0 }}>Las tareas del profesor aparecen en el menú de series cuando hay clases cargadas.</p>}
        </div>
      )}

      {/* El instrumento completo: las dos manos */}
      <div ref={escenaRef} data-escena="" onPointerDown={tocaEsquina} style={{ flex: 1, minHeight: 0, minWidth: 0, display: "flex", position: "relative", overflow: "hidden", touchAction: "none" }}>
        {!enReal && (
          <div style={{ margin: "auto", display: "flex", gap: GAP * k, padding: borde, alignItems: "center" }}>
            {G.map((x, i) => (
              <div key={manos[i]} style={{ width: Math.ceil(x.W * k), height: Math.ceil(x.H * k), flexShrink: 0 }}>
                <div style={{ position: "relative", width: x.W, height: x.H, transform: `scale(${k})`, transformOrigin: "top left", opacity: ej && ej.mano !== "LR" && ej.mano !== (manos[i] === "izq" ? "L" : "R") ? .55 : 1,
                  background: "linear-gradient(145deg,#1d1d1d,#101010)", borderRadius: 16, boxShadow: "0 14px 22px -10px rgba(0,0,0,.95)", touchAction: "none" }}>
                  {x.items.map(pintar)}
                </div>
              </div>
            ))}
          </div>
        )}
        {limpia && <EsquinasLimpias ayuda={ayudaLimpia} />}
        {fase === "listo" && !vacio && !limpia && <p style={{ position: "absolute", left: 0, right: 0, bottom: 10, textAlign: "center", margin: 0, fontSize: 15, color: "#b8b8be", pointerEvents: "none" }}>Tocá <b>▶ Empezar</b>: se ilumina el primer botón y esperamos a que lo toques.</p>}
        {fase === "pausa" && <p style={{ position: "absolute", left: 0, right: 0, top: 10, textAlign: "center", margin: 0, fontSize: 16, fontWeight: 700, color: "#ffd400", pointerEvents: "none" }}>⏸ En pausa</p>}
        {fase === "va" && ej && luz.pide.length > 0 && !limpia && <p style={{ position: "absolute", left: 0, right: 0, bottom: 8, textAlign: "center", margin: 0, fontSize: 14, color: "#c8c8cc", pointerEvents: "none" }}>
          {(luz.pide.length > 1 ? "Tocá los botones iluminados, en el orden que quieras" : "Tocá el botón iluminado") + " · mano " + (ej.mano === "LR" ? "izquierda y derecha" : nombreMano[ej.mano])}
        </p>}
        {fase === "fin" && ej && !menu && !opciones && !dedos && <Resumen ej={ej} st={st} seg={seg} hayOtro={iEj < lista.length - 1} onOtro={g.siguiente} onRepetir={g.empezar} onVolver={tareaFin && onVolverTareas ? onVolverTareas : null} estilo={estilo} />}
      </div>

      {/* A tamaño real, sobre la silicona: capa sobre toda la pantalla, solo las teclas reciben toques */}
      {enReal && (
        <div style={{ position: "absolute", inset: 0, zIndex: 1, pointerEvents: "none", overflow: "hidden" }}>
          {colocados.map((c) => (
            <div key={c.mano} style={{ position: "absolute", left: c.left, top: c.top, width: c.w, height: c.h, transformOrigin: "50% 50%", pointerEvents: "none", transform: `translate(${c.tx}px, ${c.ty}px) rotate(${c.rot}deg)` }}>
              <div style={{ position: "relative", width: c.g.W, height: c.g.H, transform: `scale(${kReal})`, transformOrigin: "top left", borderRadius: 16, pointerEvents: "none", background: "linear-gradient(145deg,#1d1d1d,#101010)" }}>
                {c.g.items.map(pintar)}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Los mandos de abajo: anterior, empezar o pausar, repetir, siguiente */}
      <div data-mandos="abajo" aria-hidden={!verMandos} style={{ ...flota(false), display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 10, padding: "8px 12px", borderTop: "1px solid #1f1f22", background: "rgba(10,10,11,.94)", flexShrink: 0 }}>
        <button onClick={g.anterior} disabled={vacio || iEj === 0} style={{ ...boton, opacity: vacio || iEj === 0 ? .4 : 1 }} aria-label="Ejercicio anterior">◀ Anterior</button>
        {fase === "va"
          ? <button onClick={g.pausar} style={{ ...claro, minWidth: 150 }}>⏸ Pausa</button>
          : fase === "pausa"
            ? <button onClick={g.seguir} style={{ ...claro, minWidth: 150 }}>▶ Seguir</button>
            : <button onClick={g.empezar} disabled={vacio} style={{ ...claro, minWidth: 150, opacity: vacio ? .4 : 1 }}>{fase === "fin" ? "↺ Otra vez" : "▶ Empezar"}</button>}
        <button onClick={() => g.irA(iEj, false)} disabled={vacio || fase === "listo"} style={{ ...boton, opacity: vacio || fase === "listo" ? .4 : 1 }} aria-label="Volver al principio del ejercicio">⏮ Al principio</button>
        <button onClick={g.siguiente} disabled={vacio || iEj >= lista.length - 1} style={{ ...boton, opacity: vacio || iEj >= lista.length - 1 ? .4 : 1 }} aria-label="Ejercicio siguiente">Siguiente ▶</button>
      </div>
    </div>
  );
}

// Las cuatro marcas de las esquinas de la pantalla limpia: apenas se ven y no reciben toques (los recibe la escena, fuera de los botones)
function EsquinasLimpias({ ayuda }) {
  const m = { position: "absolute", width: 18, height: 18, borderColor: "rgba(255,255,255,.22)", borderStyle: "solid", borderWidth: 0, pointerEvents: "none" };
  return (
    <>
      <span style={{ ...m, top: 6, left: 6, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 6 }} />
      <span style={{ ...m, top: 6, right: 6, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 6 }} />
      <span style={{ ...m, bottom: 6, left: 6, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 6 }} />
      <span style={{ ...m, bottom: 6, right: 6, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 6 }} />
      {ayuda && <p role="status" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", margin: 0, padding: "10px 16px", borderRadius: 12, background: "rgba(10,10,11,.9)", border: "1px solid #2a2a2e", fontSize: 15, color: "#ececec", textAlign: "center", pointerEvents: "none", zIndex: 12 }}>Tocá una esquina para ver los botones</p>}
    </>
  );
}
