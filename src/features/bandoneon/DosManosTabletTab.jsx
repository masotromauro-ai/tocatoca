// inclinado-2 (el mismo día): de entrada, «En V», la posición armada por Mauro; «Encastrados» queda en ⚙.
// inclinado-1 (29-dic-2026, Mauro: «practicar el toque en 2 manos desde una tablet… inclinando los teclados completos… los de la mano izquierda tienen que venir llovidos como desde la
// izquierda, en el ángulo que traen… Será una interfaz experimental visible para los administradores»). PROPUESTA EN PRUEBA: sólo administradores (SOLO_PRUEBA de shared/roles.js).
// Los dos teclados a la vez, girados y encastrados (inclinadoGeometria.js). Las canciones, los modos, el fuelle y el sonido son los de Canciones (useCancion.js), con sus propios ajustes en el
// aparato. Sin canción andando se toca libre. Un dedo vale para la tecla más cercana, y suena mientras esté apoyado aunque se corra un poco.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { sufijo } from "../../shared/integrante.js";
import { CLAVES } from "../../shared/claves.js";
import { LAT } from "../../shared/teoria/notas.js";
import { TONO, UI_FONT } from "../../shared/ui/tema.js";
import { ESTILO_TOQUE, useToqueLimpio } from "../../shared/ui/toqueLimpio.js";
import { useCanciones } from "../../shared/canciones/useCanciones.js";
import { proximoCambio } from "../../shared/bandoneon/cancion.js";
import { conMedidas } from "./ejecucionGeometria.js";
import { ALTAS, encastrar, enV as armarEnV, INC_INICIAL, INC_MAX, INC_MIN, teclaEn } from "./inclinadoGeometria.js";
import { octDe } from "./EjecucionPiezas.jsx";
import { CartelFuelle, ESTILO_FUELLE } from "./FuellePiezas.jsx";
import { ESTILO_MANDOS, Hoja, Seccion } from "./CancionMandos.jsx";
import { FuelleTres, Interruptor, MODOS } from "./CancionPanel.jsx";
import { ResumenCancion } from "./CancionPiezas.jsx";
import { QueMano } from "./DosManos.jsx";
import { LluviaInclinada, Posicion, TeclaChica } from "./InclinadoPiezas.jsx";
import { useCancion } from "./useCancion.js";

const PROPIO = { clave: CLAVES.inclinadoCancion, inicial: { cancion: "estudio-dos-manos", modo: "espera", practica: "dos", nombres: true } };
function leerPosicion() {
  try { const a = JSON.parse(localStorage.getItem(CLAVES.inclinado + sufijo()) || "{}"); return { forma: a.forma === "junta" ? "junta" : "v", grados: Number.isFinite(a.grados) ? Math.max(INC_MIN, Math.min(INC_MAX, a.grados)) : INC_INICIAL, alta: Object.hasOwn(ALTAS, a.alta) ? a.alta : "der" }; }
  catch (e) { return { forma: "v", grados: INC_INICIAL, alta: "der" }; }
}

export function DosManosTabletTab({ onSalir }) {
  const bd = useCanciones(), g = useCancion(bd.canciones, null, false, PROPIO);
  const { fase, prefs, setPref, prep, cancion, fuelle, lit, flash, vista, resumen } = g, { startNote, stopNote, stopAllNotes } = g.sonido;
  const [pos, setPos] = useState(leerPosicion), [hoja, setHoja] = useState(false), [apretadas, setApretadas] = useState([]), [no, setNo] = useState("");
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight }), raiz = useRef(null), dedos = useRef(new Map());
  useToqueLimpio(raiz);
  const poner = (x) => setPos((p) => { const n = { ...p, ...x }; try { localStorage.setItem(CLAVES.inclinado + sufijo(), JSON.stringify(n)); } catch (e) {} return n; });

  useLayoutEffect(() => {
    const mide = () => raiz.current && setVp({ w: raiz.current.clientWidth, h: raiz.current.clientHeight });
    mide(); const ro = window.ResizeObserver ? new ResizeObserver(mide) : null; if (ro) ro.observe(raiz.current);
    window.addEventListener("resize", mide); return () => { if (ro) ro.disconnect(); window.removeEventListener("resize", mide); };
  }, []);
  const pausar = useRef(null); pausar.current = g.pausar;
  useEffect(() => {
    const previo = document.body.style.overflow; document.body.style.overflow = "hidden";
    const soltar = () => { dedos.current.clear(); setApretadas([]); stopAllNotes(); pausar.current(); };
    window.addEventListener("blur", soltar);
    return () => { document.body.style.overflow = previo; window.removeEventListener("blur", soltar); stopAllNotes(); };
  }, [stopAllNotes]);

  const datos = useMemo(() => [conMedidas(g.datos.left, "izq"), conMedidas(g.datos.right, "der")], [g.datos]);
  const enc = useMemo(() => pos.forma === "v" ? armarEnV(datos[0], datos[1], vp.w, vp.h) : encastrar(datos[0], datos[1], pos.grados, vp.w, vp.h, pos.alta), [datos, pos, vp]);
  const anda = fase === "va" || fase === "entre";
  const mia = (mano) => !anda || g.practica === "dos" || (g.practica === "L") === (mano === "izq");   // con la canción andando, la mano que suena sola no se toca

  // ── Los dedos: cada uno se queda con su tecla hasta que se levanta (correrse no la corta ni toca la de al lado) ──
  const pide = useMemo(() => new Set(lit.map((n) => n.id)), [lit]);
  const abajo = (e) => {
    e.preventDefault();
    const c = raiz.current.getBoundingClientRect(), id = teclaEn(enc, e.clientX - c.left, e.clientY - c.top, prefs.modo === "ver" ? null : pide), t = id && enc.teclas.get(id);
    if (!t || !mia(t.mano)) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (x) {}
    if (![...dedos.current.values()].includes(id)) { const lat = fuelle === "abre" ? t.b.abre : t.b.cierra; startNote(id, LAT[lat] || lat, octDe(t.b, fuelle)); }
    dedos.current.set(e.pointerId, id); setApretadas([...dedos.current.values()]); g.toque(id, e.timeStamp);
  };
  const arriba = (e) => {
    const id = dedos.current.get(e.pointerId); if (!id) return;
    dedos.current.delete(e.pointerId); const quedan = [...dedos.current.values()]; if (!quedan.includes(id)) stopNote(id); setApretadas(quedan);
  };

  const tmNo = useRef(null); useEffect(() => () => clearTimeout(tmNo.current), []);
  const avisa = (d) => { clearTimeout(tmNo.current); setNo(d); if (d) tmNo.current = setTimeout(() => setNo(""), 2600); };
  const prox = fase === "va" && prep && vista.bt > -0.5 ? proximoCambio(prep, vista.bt) : null, aviso = prox && prox.t - vista.bt <= 2.5 ? { en: Math.max(1, Math.ceil(prox.t - vista.bt)), a: prox.a } : null;
  const litMap = useMemo(() => new Map(lit.map((n) => [n.id, n])), [lit]);
  const estadoDe = (id) => (flash && flash.id === id && flash.tipo === "mal" ? "mal" : litMap.has(id) ? "pide" : flash && flash.id === id ? "hecha" : "");

  const boton = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 46, padding: "0 14px", borderRadius: 12, cursor: "pointer", background: "#161618", border: "1px solid #333338", color: "#d6d6da" };
  const claro = { ...boton, background: "#ececec", color: "#101012", borderColor: "#ececec" }, estilo = { boton, etq: { fontFamily: UI_FONT, fontSize: 12, color: TONO.suave, fontWeight: 600 } };
  const total = prep ? (prefs.modo === "espera" ? g.ej.pasos.length : prep.notas.length) : 0;
  const play = () => { setHoja(false); if (anda) g.pausar(); else if (fase === "pausa") g.seguir(); else g.empezar(); };
  const enV = pos.forma === "v", aLaDerecha = enV || pos.alta === "izq";
  const lugar = enV ? { right: 12, bottom: "max(10px, env(safe-area-inset-bottom))", justifyItems: "end" } : pos.alta === "der" ? { left: 12, justifyItems: "start" } : pos.alta === "izq" ? { right: 12, justifyItems: "end" } : { left: "50%", transform: "translateX(-50%)", justifyItems: "center" };   // el hueco que dejan los teclados
  const ordenadas = [...bd.canciones].sort((a, b) => ((b.izq || []).length ? 1 : 0) - ((a.izq || []).length ? 1 : 0));

  const avisos = <>
      {!anda && <p data-titulo-inclinado="" style={{ margin: 0, fontSize: 12.5, color: TONO.suave, maxWidth: 300 }}>♫ <span data-nombre="">{cancion.titulo}</span>{total ? ` · ${Math.min(vista.hechas, total)} de ${total}` : ""}</p>}
      {!prep && <p role="alert" style={{ margin: 0, fontSize: 13, color: TONO.aviso, maxWidth: 300 }}>Esta canción no se puede tocar así: elegí otra.</p>}
      {vp.h > vp.w && !anda && <p style={{ margin: 0, fontSize: 13, color: TONO.aviso, maxWidth: 300 }}>Acostá la tablet: las teclas quedan más grandes.</p>}
      {no && <p role="status" style={{ margin: 0, fontSize: 13, color: TONO.aviso, maxWidth: 300 }}>{no === "abre" ? "Así no se puede tocar abriendo." : "Así no se puede tocar cerrando."}</p>}
  </>;

  return (
    <div ref={raiz} data-toque-limpio data-inclinado={fase} data-sep={Math.round(enc.sep)} style={{ position: "fixed", inset: 0, zIndex: 2147483000, background: "linear-gradient(160deg,#09090a,#111113)", color: TONO.texto, fontFamily: UI_FONT, overflow: "hidden" }}>
      <style>{ESTILO_TOQUE + ESTILO_FUELLE + ESTILO_MANDOS}</style>
      <LluviaInclinada viva={g.viva} clk={g.clk} activa={anda || fase === "pausa"} enc={enc} w={vp.w} h={vp.h} />
      {[...enc.teclas.values()].map((t) => <TeclaChica key={t.b.id} t={t} sep={enc.sep} fuelle={fuelle} estado={estadoDe(t.b.id)} nota={litMap.get(t.b.id)} nombres={prefs.nombres} apretada={apretadas.includes(t.b.id)} mia={mia(t.mano)} />)}
      <div data-escena data-superficie="" onPointerDown={abajo} onPointerUp={arriba} onPointerCancel={arriba} style={{ position: "absolute", inset: 0, zIndex: 4, touchAction: "none" }} />

      <div data-mandos="" style={{ position: "absolute", ...(enV ? {} : { top: "max(10px, env(safe-area-inset-top))" }), zIndex: 6, display: "grid", gap: 8, pointerEvents: "none", ...lugar }}>
        <div style={{ display: "flex", gap: 6, pointerEvents: "auto", opacity: anda ? 0.75 : 1 }}>
          <button type="button" onClick={onSalir} aria-label="Salir" style={boton}>←</button>
          {!anda && <button type="button" data-abre-opciones="" onClick={() => { g.pausar(); setHoja(true); }} style={boton}><span aria-hidden="true">⚙</span> <span>Canción y modo</span></button>}
          <button type="button" data-play="" onClick={play} disabled={!prep} style={{ ...(anda ? boton : claro), fontWeight: 800 }}>{anda ? "⏸ Pausa" : fase === "pausa" ? "▶ Seguir" : "▶ Empezar"}</button>
        </div>
        <div style={{ position: "relative", height: 64, width: "min(450px, 94vw)" }}><CartelFuelle fuelle={fuelle} aviso={aviso} arriba={0} costado={0} grande={false} izquierda={!aLaDerecha} onCambia={() => avisa(g.voltear())} auto={g.fuelleModo === "auto"} onAuto={() => avisa(g.ponerFuelle(g.fuelleModo === "auto" ? fuelle : "auto"))} /></div>
        {!anda && !enV && <div style={{ pointerEvents: "auto" }}><Posicion grados={pos.grados} alta={pos.alta} poner={poner} boton={boton} claro={claro} /></div>}
        {!enV && avisos}
      </div>
      {enV && <div style={{ position: "absolute", top: "max(10px, env(safe-area-inset-top))", left: "50%", transform: "translateX(-50%)", width: "max-content", maxWidth: 300, zIndex: 5, display: "grid", gap: 6, textAlign: "center", pointerEvents: "none" }}>{avisos}</div>}

      {hoja && <Hoja lado={aLaDerecha ? "der" : "izq"} titulo="Canción y modo" id="inclinado" onCerrar={() => setHoja(false)}>
        <Seccion titulo="Canción">
          <select data-elige-cancion="" data-no-traducir="" aria-label="Canción" value={cancion.id} onChange={(e) => setPref("cancion", e.target.value)} style={{ ...boton, width: "100%", boxSizing: "border-box", fontSize: 16 }}>
            {ordenadas.map((c) => <option key={c.id} value={c.id}>{(c.izq || []).length ? "👐 " : ""}{c.titulo}</option>)}
          </select>
          <p style={{ ...estilo.etq, margin: "6px 0 0", fontWeight: 400 }}>Las que tienen 👐 son para las dos manos.</p>
        </Seccion>
        <Seccion titulo="Teclados"><div role="radiogroup" aria-label="Posición de los teclados" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>{[["v", "En V"], ["junta", "Encastrados"]].map(([v, t]) => <button key={v} type="button" role="radio" aria-checked={pos.forma === v} data-forma={v} onClick={() => poner({ forma: v })} style={pos.forma === v ? claro : boton}>{t}</button>)}</div></Seccion>
        <Seccion titulo="Cómo"><div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 }}>{MODOS.map(([v, t]) => <button key={v} type="button" data-modo-cancion={v} aria-pressed={prefs.modo === v} onClick={() => setPref("modo", v)} style={prefs.modo === v ? claro : boton}>{t}</button>)}</div></Seccion>
        {g.dos && <Seccion titulo="Con qué mano"><QueMano g={g} boton={boton} claro={claro} /></Seccion>}
        <Seccion titulo="El fuelle"><FuelleTres g={g} onElegir={(v) => avisa(g.ponerFuelle(v))} /></Seccion>
        <Seccion titulo="Velocidad"><div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button type="button" onClick={() => g.cambiarVel(-0.05)} style={{ ...boton, minWidth: 46, fontSize: 20 }} aria-label="Más despacio">−</button><span style={{ minWidth: 58, textAlign: "center", fontWeight: 700 }}>{`${Math.round(prefs.vel * 100)} %`}</span><button type="button" onClick={() => g.cambiarVel(0.05)} style={{ ...boton, minWidth: 46, fontSize: 20 }} aria-label="Más rápido">+</button></div>
        </Seccion>
        <div>
          {prefs.modo !== "espera" && <Interruptor titulo="Metrónomo" si={g.metro} onClick={() => setPref("metro", !g.metro)} />}
          <Interruptor data-nombres="" titulo="Nombre de las notas" si={prefs.nombres} onClick={() => setPref("nombres", !prefs.nombres)} />
        </div>
        <button type="button" data-hoja-play="" onClick={play} disabled={!prep} style={{ ...claro, minHeight: 54, fontSize: 16, fontWeight: 800 }}>{fase === "pausa" ? "▶ Seguir" : "▶ Empezar"}</button>
      </Hoja>}
      {fase === "fin" && resumen && <ResumenCancion r={resumen} g={g} onRepetir={g.empezar} onCerrar={g.alPrincipio} onVolver={null} estilo={estilo} />}
    </div>
  );
}
