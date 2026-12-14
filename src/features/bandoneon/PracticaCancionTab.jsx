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
import { claveTecla, limpiarRegistro, objetivosDe, objetivosTodos, ajustarContexto, teclasQueSuenan } from "../../shared/bandoneon/afinacion.js";
import { CartelFuelle, EditorFuelle, ESTILO_FUELLE } from "./FuellePiezas.jsx";
import { PanelCalibracion, PanelProbar, PanelRegistrar, SeccionEscucha, nombreMidi } from "./PanelAfinacion.jsx";
import { useProbarTeclado } from "./useProbarTeclado.js";
import { MedirMicrofono } from "./MedirMicrofono.jsx";
import { useEscuchaCancion } from "./useEscuchaCancion.js";
import { useCalibracion } from "./useCalibracion.js";
import { EditorCancion } from "../../shared/canciones/EditorCancion.jsx";
import { ESTILO_TOQUE, useToqueLimpio } from "../../shared/ui/toqueLimpio.js";
import { Esquinas, Hoja, Seccion, FuelleGrande, PlayGrande, ESTILO_MANDOS } from "./CancionMandos.jsx";
import { AyudaTablet } from "../../shared/ui/AyudaTablet.jsx";
import { ofrecerCompleta } from "../../shared/ui/aparato.js";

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
  const [probar, setProbar] = useState(null), [avisoProbar, setAvisoProbar] = useState(null);   // calib-2: {fuelle} mientras se prueba el teclado con el micrófono
  const [regModo, setRegModo] = useState(null);   // registrar-1: {reg} mientras se registra tecla por tecla, tocándola en la pantalla (abriendo y después cerrando)
  const esc = useEscuchaCancion({ activo: prefs.escucha && !calObj && !probar && !regModo, g });                       // escucha-1: el micrófono como entrada
  const cal = useCalibracion({ objetivos: calObj, inicial: regModo ? regModo.reg : g.afin.reg });                       // afinacion-1: la calibración del bandoneón
  const calMarca = calObj && cal.obj ? cal.obj : null, litShow = calMarca ? [{ id: calMarca.id, sub: nombreMidi(calMarca.midi) }] : probar || regModo ? [] : lit, fuelleShow = calMarca ? calMarca.fuelle : probar ? probar.fuelle : fuelle;
  // calib-2 (14-dic-2026, Mauro: «mostrar en la pantalla las teclas para iluminar la tecla que estoy tocando y poder verificar si la tecla ilumina correctamente y corregir»):
  // al calibrar y al probar, la tecla que el micrófono cree que suena se ilumina en celeste (con lo ya registrado: la afinación de ESTE bandoneón)
  const manoCal = cancion.mano === "L" ? "L" : "R";
  const candsProbar = useMemo(() => { const s = new Set(); for (const f of ["abre", "cierra"]) for (const it of contexto(g.datos.left, g.datos.right, f).items[manoCal]) for (let d = -3; d <= 3; d++) { s.add(it.midi + d); } return s; }, [g.datos, manoCal]);
  const prob = useProbarTeclado({ activo: !!probar, cands: candsProbar, inicial: g.afin.reg });
  const oidoAhora = calObj ? cal.oyendo : probar ? prob.oyendo : null, regVivo = calObj ? cal.borrador : prob.borrador;
  const oyeIds = useMemo(() => (oidoAhora && (calObj || probar) ? teclasQueSuenan(ajustarContexto(contexto(g.datos.left, g.datos.right, fuelleShow), regVivo), calMarca ? calMarca.mano : manoCal, oidoAhora.midi) : []),
    [oidoAhora && oidoAhora.midi, fuelleShow, regVivo, calObj, probar, g.datos, manoCal]);   // eslint-disable-line react-hooks/exhaustive-deps
  const iniciarCal = (tipo) => {
    g.pausar(); setHoja(null);
    const teo = preparar(cancion, g.datos.left, g.datos.right, { fijos: g.fijos || undefined }).prep || prep;   // las notas de la partitura, sin ajustar a la afinación guardada
    setCalObj(tipo === "todo" ? objetivosTodos(contexto(g.datos.left, g.datos.right, "abre"), contexto(g.datos.left, g.datos.right, "cierra"), cancion.mano === "L" ? "L" : "R") : objetivosDe(teo));
  };
  useEffect(() => { if (regModo && calObj && cal.fase === "fin") { setRegModo({ reg: { ...cal.borrador } }); setCalObj(null); } }, [regModo, calObj, cal.fase]);   // eslint-disable-line react-hooks/exhaustive-deps
  const idsMano = useMemo(() => contexto(g.datos.left, g.datos.right, "abre").items[manoCal].map((x) => x.b.id), [g.datos, manoCal]);
  const nRegistradas = regModo ? idsMano.filter((id) => regModo.reg[claveTecla(id, "abre")] && regModo.reg[claveTecla(id, "cierra")]).length : 0, totalTeclas = idsMano.length;
  const proximo = fase === "va" && prep && vista.bt > -0.5 ? proximoCambio(prep, vista.bt) : null, aviso = proximo && proximo.t - vista.bt <= 2.5 ? { en: Math.max(1, Math.ceil(proximo.t - vista.bt)), a: proximo.a } : null;
  const [hoja, setHoja] = useState(null);   // mandos-1: «config» (⚙, izquierda) o «tiempo» (⏱, derecha); el resto del tiempo sólo el teclado y las barras
  const [menu, setMenu] = useState(false), [calibrando, setCalibrando] = useState(false), [midiendo, setMidiendo] = useState(false);
  const completaSi = ofrecerCompleta();   // aparato-1: en el iPad no se pide la pantalla completa de Safari (se interrumpe sola): se ofrece abrirla como app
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
  const ejec = useMemo(leerEjecucion, [prefs.silicona, hoja]);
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
  const litMap = useMemo(() => new Map(litShow.map((n) => [n.id, { rot: "", sub: n.sub, ...(n.dedo ? { dedo: n.dedo } : {}) }])), [lit, calMarca, probar]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ocupa = !!(calObj || probar || regModo), oyeSet = new Set(oyeIds);
  // registrar-1: el teclado marca qué teclas ya tienen su afinación (verde: abriendo y cerrando · borde claro: sólo una de las dos)
  const marcaReg = (id) => { if (!regModo || calObj) return ""; const a = !!regModo.reg[claveTecla(id, "abre")], c = !!regModo.reg[claveTecla(id, "cierra")]; return a && c ? "hecha" : a || c ? "previa" : ""; };   // calib-2: calibrando o probando, el teclado muestra lo que pide y lo que se oye
  const estadoDe = (id) => ocupa ? (litMap.has(id) ? (oyeSet.has(id) ? "hecha" : "pide") : oyeSet.has(id) ? "oye" : marcaReg(id))
    : (flash && flash.id === id && flash.tipo === "mal") ? "mal" : litMap.has(id) ? "pide" : (flash && flash.id === id) ? "hecha" : "";
  const notaDe = (id) => litMap.get(id) || (oyeSet.has(id) && oidoAhora ? { rot: "", sub: nombreMidi(oidoAhora.midi) } : null);
  const abajo = useCallback((b, lat, oct, ts) => {
    if (probar) {   // calib-2: tocar una tecla en la pantalla = «es ésta la que estoy tocando»: queda registrado lo que se oyó
      const r = prob.corregir(b.id, probar.fuelle);
      setAvisoProbar(r ? { texto: `✓ Corregida: esa tecla, ${probar.fuelle === "abre" ? "abriendo" : "cerrando"}, suena ${nombreMidi(r.midi)}.` } : { mal: true, texto: "Primero tocá la tecla en tu bandoneón; mientras suena (o enseguida), tocala en la pantalla." });
      return;
    }
    if (regModo) {   // registrar-1: tocar una tecla en la pantalla = «voy a registrar ésta»: primero abriendo, después cerrando
      if (calObj) return;
      const os = ["abre", "cierra"].map((f) => { const it = contexto(g.datos.left, g.datos.right, f).items[manoCal].find((x) => x.b.id === b.id); return it && { id: b.id, fuelle: f, midi: it.midi, mano: manoCal, clave: claveTecla(b.id, f) }; }).filter(Boolean);
      if (os.length) setCalObj(os);
      return;
    }
    if (prefs.escucha || calObj) return; startNote(b.id, LAT[lat] || lat, oct); g.toque(b.id, ts); }, [startNote, g.toque, prefs.escucha, calObj, probar, prob.corregir, regModo, g.datos, manoCal]);   // eslint-disable-line react-hooks/exhaustive-deps
  const arriba = useCallback((id) => { stopNote(id); }, [stopNote]);
  const pintar = (it) => <TeclaGuiada key={it.b.id} it={it} fuelle={fuelleShow} estado={estadoDe(it.b.id)} nota={notaDe(it.b.id)} nombres={prefs.nombres} abajo={abajo} arriba={arriba} extra={extra} />;

  const boton = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 44, padding: "0 14px", borderRadius: 10, cursor: "pointer", background: "#121214", border: "1px solid #2a2a2e", color: "#d6d6da" };
  const claro = { ...boton, background: "#ececec", color: "#101012" };
  const etq = { fontFamily: UI_FONT, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7c7c82", fontWeight: 600 };
  const estilo = { boton, etq };
  const total = prep ? prep.notas.length : 0, hechas = Math.min(vista.hechas, total);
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

  const play = () => (fase === "va" ? g.pausar() : fase === "pausa" ? g.seguir() : g.empezar());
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
        {fase === "va" ? "" : `♫ ${cancion.titulo}${g.iParte >= 0 && g.partes[g.iParte] ? " · " + g.partes[g.iParte].nombre : ""} · `}{hechas} de {total}{vista.errores ? ` · ✖ ${vista.errores}` : ""}{fase === "va" ? "" : ` · ${pct(prefs.vel)}`}</p>
      {!ocupa && <Esquinas tenue={fase === "va" && !hoja} fase={fase} hoja={hoja} onAtras={onSalir} onConfig={() => abrirHoja("config")} onTiempo={() => abrirHoja("tiempo")} onPlay={() => { setHoja(null); play(); }} />}

      <div ref={escenaRef} data-escena style={{ flex: 1, minHeight: 0, minWidth: 0, display: "flex", position: "relative", overflow: "hidden", touchAction: "none", paddingTop: 64, paddingBottom: "calc(18px + env(safe-area-inset-bottom))" }}>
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
        <CartelFuelle fuelle={fuelleShow} aviso={ocupa ? null : aviso} arriba={ocupa || pantalla.w < 640 ? 62 : 8} costado={ocupa || pantalla.w < 640 ? 8 : 118} grande={pantalla.w > 700} />
        {prefs.escucha && !ocupa && <p data-escucha-estado="" style={{ position: "absolute", left: 10, bottom: 24, margin: 0, zIndex: 6, fontSize: 13, color: esc.error ? "#ff8a80" : "#9fe0b0", background: "#000a", borderRadius: 8, padding: "2px 8px", pointerEvents: "none" }}>
          {esc.error || (esc.lista ? `🎤 ${esc.oyendo.length ? esc.oyendo.map((o) => nombreMidi(o.midi)).join(" · ") : "escuchando…"}` : "🎤 abriendo el micrófono…")}</p>}
        {fase === "va" && vista.bt < 0 && <p data-cuenta style={{ position: "absolute", left: 0, right: 0, top: "30%", textAlign: "center", margin: 0, fontSize: 40, fontWeight: 800, color: "#ffd400", pointerEvents: "none" }}>{Math.ceil(-vista.bt)}</p>}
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

      <Cascada viva={g.viva} clk={g.clk} activa={fase !== "fin" && !ocupa} pos={pos} escenaRef={escenaRef} raizRef={raizRef} />
      {!hoja && !ocupa && !menu && !editor && <PlayGrande fase={fase} onPlay={play} modoTexto={`${MODOS.find(([m]) => m === prefs.modo)[1]}: ${AYUDA[prefs.modo]}`} />}

      {hoja === "config" && (
        <Hoja lado="izq" id="config" titulo="Configuración" onCerrar={() => setHoja(null)}>
          <Seccion titulo="Canción">
            <button onClick={() => { setHoja(null); setMenu(true); }} style={{ ...boton, textAlign: "left", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} aria-expanded={menu}>♫ {cancion.titulo}</button>
            {g.partes.length > 0 && (
              <div role="group" aria-label="Parte de la canción" data-desliza="" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {[["Toda", -1], ...g.partes.map((p, i) => [p.nombre, i])].map(([n, i]) => (
                  <button key={i} data-parte={i} onClick={() => { g.pausar(); g.elegirParte(i); }} aria-pressed={g.iParte === i}
                    style={{ ...(g.iParte === i ? claro : boton), minHeight: 38, padding: "0 12px", fontSize: 13, whiteSpace: "nowrap" }}>{n}</button>
                ))}
              </div>
            )}
            {onAcordeon && <button onClick={() => { g.pausar(); stopAllNotes(); onAcordeon({ cancion: String(cancion.id), parte: g.iParte >= 0 && g.partes[g.iParte] ? g.partes[g.iParte].nombre : null }); }} style={boton} aria-label="Tocar esta canción en el acordeón">🪗 Tocarla en el acordeón</button>}
          </Seccion>
          <Seccion titulo="Fuelle">
            <FuelleGrande modo={g.fuelleModo} falta={g.faltaFuelle} onElegir={elegirFuelle} detalle={detalleFuelle} />
          </Seccion>
          <SeccionEscucha g={g} esc={esc} estilo={estilo} onCalibrar={(t) => { setHoja(null); iniciarCal(t); }} onEditarFuelle={() => { g.pausar(); setEditFuelle(true); setHoja(null); }} onMedir={() => { g.pausar(); setMidiendo(true); setHoja(null); }} onProbar={() => { g.pausar(); setHoja(null); setAvisoProbar(null); setProbar({ fuelle: fuelle || "abre" }); }} onRegistrar={() => { g.pausar(); setHoja(null); setRegModo({ reg: { ...g.afin.reg } }); }} />
          <Seccion titulo="Pantalla">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <button onClick={() => setPref("nombres", !prefs.nombres)} aria-pressed={prefs.nombres} style={prefs.nombres ? claro : boton}>Nombres en los botones</button>
              <button onClick={() => setPref("silicona", !prefs.silicona)} aria-pressed={prefs.silicona} style={prefs.silicona ? claro : boton}>Sobre la silicona</button>
              {completaSi && <button onClick={alternarCompleta} style={boton} aria-label="Pantalla completa del navegador">{completa ? "⤢ Salir de pantalla completa" : "⛶ Pantalla completa"}</button>}
            </div>
            {prefs.silicona && !ejec && <p style={{ fontSize: 12.5, color: "#e0b14a", margin: 0 }}>Todavía no hay un teclado alineado: en Ejecución elegí «Ambas», «Tamaño real» y «Alinear», y volvé.</p>}
          </Seccion>
          <AyudaTablet />
          <p style={{ fontSize: 12, color: "#9a9aa0", margin: 0, lineHeight: 1.45 }}>{cancion.credito}{cancion.nota ? ` ${cancion.nota}` : ""} Borrador a corregir por el profesor. <span style={{ color: "#c9a227" }}>Experimental.</span></p>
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
          <Seccion titulo="Velocidad">
            <div role="group" aria-label="Velocidad" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button onClick={() => g.cambiarVel(-0.05)} style={{ ...boton, padding: 0, minWidth: 56, fontSize: 22 }} aria-label="Más despacio">−</button>
              <span style={{ minWidth: 70, textAlign: "center", fontSize: 20, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{pct(prefs.vel)}</span>
              <button onClick={() => g.cambiarVel(0.05)} style={{ ...boton, padding: 0, minWidth: 56, fontSize: 22 }} aria-label="Más rápido">+</button>
            </div>
            <button onClick={() => setPref("autoVel", !prefs.autoVel)} aria-pressed={prefs.autoVel} style={prefs.autoVel ? claro : boton}>Subir la velocidad sola (en Ritmo, si salió bien)</button>
          </Seccion>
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
      {probar && <PanelProbar p={prob} fuelle={probar.fuelle} oyeIds={oyeIds} aviso={avisoProbar} estilo={estilo} onFuelle={(f) => { setProbar({ fuelle: f }); setAvisoProbar(null); }} onCancelar={() => setProbar(null)}
        onGuardar={(reg) => { g.setAfin({ reg: limpiarRegistro(reg), modo: g.afin.modo }, "probar"); setProbar(null); }} />}
      {regModo && !calObj && <PanelRegistrar n={nRegistradas} total={totalTeclas} estilo={estilo} onCancelar={() => setRegModo(null)} onGuardar={() => { g.setAfin({ reg: limpiarRegistro(regModo.reg), modo: g.afin.modo }, "registrar"); setRegModo(null); }} />}
      {calObj && !(regModo && cal.fase === "fin") && <PanelCalibracion c={cal} estilo={estilo} onCancelar={() => setCalObj(null)} onFin={(reg, modo) => { g.setAfin({ reg: limpiarRegistro(reg), modo }, "calibrar"); setCalObj(null); }} />}
      {editFuelle && g.prepElegida && <EditorFuelle prepTodo={g.prepElegida} probar={g.probarFijos} fijar={g.fijar} hay={!!g.fijos} auto={g.fuelleModo === "auto"} onCerrar={() => setEditFuelle(false)} estilo={estilo} />}
    </div>
  );
}
