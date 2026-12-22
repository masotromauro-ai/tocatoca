// calib-6 (14-dic-2026, Mauro: «pasa la calibración del teclado a la pantalla de inicio… recomienda desde el inicio cuando alguien quiera usar el micrófono hacer la calibración del teclado…
// pasemos a usar únicamente la calibración tecla por tecla y una ventana que permita identificar en la pantalla la tecla que se está tocando en tiempo real»):
// la ÚNICA calibración del bandoneón. Se toca EN LA PANTALLA la tecla que se va a calibrar y después se la toca en el bandoneón, primero ABRIENDO y después CERRANDO (con «Siguiente»
// entre una y otra). Mientras no se calibra, el micrófono escucha igual y la «ventana» dice qué nota suena y qué tecla es, iluminándola en celeste. Las cuentas: shared/bandoneon/afinacion.js.
import { useState, useEffect, useMemo, useRef } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { loadBtns } from "../../shared/bandoneon/almacen.js";
import { contexto } from "../../shared/bandoneon/guiada.js";
import { claveTecla, limpiarRegistro, objetivosTodos, resumen, ajustarContexto, teclasQueSuenan, generalDe, UMBRAL_CENTS } from "../../shared/bandoneon/afinacion.js";
import { ReferenciaLa } from "./ReferenciaLa.jsx";
import { geometria, conMedidas } from "./ejecucionGeometria.js";
import { TeclaGuiada, ESTILO_GUIADA } from "./GuiadaPiezas.jsx";
import { PanelCalibracion, ModoAfinacion, VentanaTecla, nombreMidi } from "./PanelAfinacion.jsx";
import { MedidorEscucha } from "./MedidorEscucha.jsx";
import { useAfinacion } from "./useAfinacion.js";
import { useCalibracion } from "./useCalibracion.js";
import { useOyendo } from "./useOyendo.js";
import { ESTILO_TOQUE, useToqueLimpio } from "../../shared/ui/toqueLimpio.js";

const MAX_ESCALA = 3.2;
const boton = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 44, padding: "0 14px", borderRadius: 10, cursor: "pointer", background: "#121214", border: "1px solid #2a2a2e", color: "#d6d6da" };
const claro = { ...boton, background: "#ececec", color: "#101012" };
const etq = { fontFamily: UI_FONT, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7c7c82", fontWeight: 600 };
const estilo = { boton, etq };

export function CalibrarTab({ onSalir }) {
  const { afin, setAfin } = useAfinacion();
  const datos = useMemo(() => loadBtns(), []);
  const [mano, setMano] = useState("R");
  const [reg, setReg] = useState(() => ({ ...afin.reg })), [sinGuardar, setSinGuardar] = useState(false);
  const [obj, setObj] = useState(null), [fuelleVista, setFuelleVista] = useState("abre");   // las dos entradas (abre, cierra) de la tecla que se calibra · los colores que se ven cuando no se calibra
  const cal = useCalibracion({ objetivos: obj, inicial: reg });
  useEffect(() => { if (obj && cal.fase === "fin") { setReg({ ...cal.borrador }); setObj(null); setSinGuardar(true); } }, [obj, cal.fase]);   // eslint-disable-line react-hooks/exhaustive-deps

  const ctx = useMemo(() => ({ abre: contexto(datos.left, datos.right, "abre"), cierra: contexto(datos.left, datos.right, "cierra") }), [datos]);
  const ctxAj = useMemo(() => ({ abre: ajustarContexto(ctx.abre, reg), cierra: ajustarContexto(ctx.cierra, reg) }), [ctx, reg]);
  const cands = useMemo(() => { const s = new Set(); for (const f of ["abre", "cierra"]) for (const it of ctxAj[f].items[mano]) for (let d = -3; d <= 3; d++) s.add(it.midi + d); return s; }, [ctxAj, mano]);
  const vivo = useOyendo({ activo: !obj, cands });
  const oido = obj ? cal.oyendo : vivo.oyendo, error = obj ? cal.error : vivo.error;
  const oyen = useMemo(() => {   // qué teclas suenan esa nota (con lo ya registrado): al calibrar, sólo con el fuelle que se está pidiendo
    if (!oido) return [];
    const fs = obj && cal.obj ? [cal.obj.fuelle] : ["abre", "cierra"];
    return fs.flatMap((f) => teclasQueSuenan(ctxAj[f], mano, oido.midi).map((id) => ({ id, fuelle: f })));
  }, [oido && oido.midi, ctxAj, mano, obj, cal.obj]);   // eslint-disable-line react-hooks/exhaustive-deps
  const oyeSet = new Set(oyen.map((t) => t.id));
  const fuelleShow = obj && cal.obj ? cal.obj.fuelle : oyen.length && !oyen.some((t) => t.fuelle === fuelleVista) ? oyen[0].fuelle : fuelleVista;

  const m = mano === "L" ? "izq" : "der";
  const raizRef = useRef(null), escenaRef = useRef(null);
  useToqueLimpio(raizRef);
  const [area, setArea] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const medir = () => { if (escenaRef.current) setArea({ w: escenaRef.current.clientWidth, h: escenaRef.current.clientHeight }); };
    medir(); let ro = null; if (window.ResizeObserver && escenaRef.current) { ro = new ResizeObserver(medir); ro.observe(escenaRef.current); }
    window.addEventListener("resize", medir);
    return () => { if (ro) ro.disconnect(); window.removeEventListener("resize", medir); };
  }, []);
  useEffect(() => { const p = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = p; }; }, []);
  const forma = area.w >= area.h ? "piano" : "real";
  const Gm = useMemo(() => geometria(conMedidas(mano === "L" ? datos.left : datos.right, m), forma, m), [datos, mano, forma, m]);
  const k = Math.min(Math.max(60, area.w - 24) / Gm.W, Math.max(60, area.h - 24) / Gm.H, MAX_ESCALA);

  const ids = useMemo(() => ctx.abre.items[mano].map((x) => x.b.id), [ctx, mano]);
  const listas = ids.filter((id) => reg[claveTecla(id, "abre")] && reg[claveTecla(id, "cierra")]).length;
  const abajo = (b) => {   // tocar una tecla en la pantalla = «voy a calibrar ésta»: abriendo y después cerrando
    const os = ["abre", "cierra"].map((f) => { const it = ctx[f].items[mano].find((x) => x.b.id === b.id); return it && { id: b.id, fuelle: f, midi: it.midi, mano, clave: claveTecla(b.id, f) }; }).filter(Boolean);
    if (os.length) setObj(os);
  };
  const marca = (id) => { const a = !!reg[claveTecla(id, "abre")], c = !!reg[claveTecla(id, "cierra")]; return a && c ? "hecha" : a || c ? "previa" : ""; };
  const enCal = obj && cal.obj ? cal.obj : null;
  const estadoDe = (id) => enCal && enCal.id === id ? (oyeSet.has(id) ? "hecha" : "pide") : oyeSet.has(id) ? "oye" : obj ? "" : marca(id);
  const notaDe = (id) => enCal && enCal.id === id ? { rot: "", sub: nombreMidi(enCal.midi) } : oyeSet.has(id) && oido ? { rot: "", sub: nombreMidi(oido.midi) } : null;

  const guardar = () => { setAfin({ reg: limpiarRegistro(reg), modo: afin.modo }, "registrar"); setSinGuardar(false); };
  const salir = () => { if (sinGuardar && !window.confirm("Hay teclas calibradas sin guardar. ¿Salir y descartarlas?")) return; onSalir(); };
  const cambiarMano = (h) => { setObj(null); setMano(h); };
  const alAfin = (a, origen) => { setAfin(a, origen); if (origen === "borrar") { setReg({}); setSinGuardar(false); } };
  const res = Object.keys(reg).length ? resumen(reg, objetivosTodos(ctx.abre, ctx.cierra, mano)) : null;

  return (
    <div ref={raizRef} data-toque-limpio data-calibrar-tab="" style={{ position: "fixed", inset: 0, zIndex: 2147483000, display: "flex", flexDirection: "column", background: "linear-gradient(160deg,#09090a 0%,#0f0f10 55%,#111113 100%)", color: "#ececec", fontFamily: UI_FONT }}>
      <style>{ESTILO_GUIADA + ESTILO_TOQUE}</style>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", flexWrap: "wrap" }}>
        <button data-calibrar-salir="" onClick={salir} style={{ ...boton, minHeight: 40 }} aria-label="Salir de la calibración">← Salir</button>
        <b style={{ fontSize: 16, flex: 1, minWidth: 120 }}>🎛 Calibrar mi bandoneón</b>
        {[["R", "Mano derecha"], ["L", "Mano izquierda"]].map(([h, t]) => <button key={h} data-mano-cal={h} onClick={() => cambiarMano(h)} aria-pressed={mano === h} style={{ ...(mano === h ? claro : boton), minHeight: 40 }}>{t}</button>)}
        {!obj && ["abre", "cierra"].map((f) => <button key={f} data-fuelle-vista={f} onClick={() => setFuelleVista(f)} aria-pressed={fuelleShow === f} style={{ ...(fuelleShow === f ? claro : boton), minHeight: 40 }}>{f === "abre" ? "⟵ Abriendo" : "Cerrando ⟶"}</button>)}
      </div>
      <div ref={escenaRef} data-escena style={{ flex: 1, minHeight: 0, display: "flex", overflow: "hidden", touchAction: "none", position: "relative" }}>
        <ReferenciaLa general={generalDe(reg)} />
        <div style={{ margin: "auto", padding: 12 }}>
          <div style={{ width: Math.ceil(Gm.W * k), height: Math.ceil(Gm.H * k), flexShrink: 0 }}>
            <div style={{ position: "relative", width: Gm.W, height: Gm.H, transform: `scale(${k})`, transformOrigin: "top left", background: "linear-gradient(145deg,#1d1d1d,#101010)", borderRadius: 16, boxShadow: "0 14px 22px -10px rgba(0,0,0,.95)", touchAction: "none" }}>
              {Gm.items.map((it) => <TeclaGuiada key={it.b.id} it={it} fuelle={fuelleShow} estado={estadoDe(it.b.id)} nota={notaDe(it.b.id)} nombres={false} abajo={abajo} arriba={() => {}} extra={0} />)}
            </div>
          </div>
        </div>
      </div>
      <div data-cal-abajo="" style={{ flexShrink: 0, maxHeight: "46vh", overflowY: "auto", touchAction: "pan-y", padding: "8px 12px calc(10px + env(safe-area-inset-bottom))", display: "grid", gap: 8, borderTop: "1px solid #1f1f22", background: "rgba(10,10,11,.96)" }}>
        {error && <p role="alert" style={{ margin: 0, color: "#ff8a80", fontSize: 14 }}>{error}</p>}
        <VentanaTecla oido={oido} teclas={oyen} estilo={estilo} />
        {obj ? <PanelCalibracion c={cal} estilo={estilo} onCancelar={() => setObj(null)} />
          : (
            <div data-cal-reposo="" style={{ display: "grid", gap: 8 }}>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>Tocá <b>en la pantalla</b> la tecla que vas a calibrar. Después tocala en tu bandoneón <b>abriendo</b> y, cuando lo pida, <b>cerrando</b>. {afin.reg && !Object.keys(afin.reg).length && !sinGuardar ? <span style={{ color: "#f2d77a" }}>Conviene calibrar antes de usar el micrófono en las canciones.</span> : null}</p>
              <p style={{ margin: 0, fontSize: 12.5, color: "#9a9aa0", lineHeight: 1.5 }}>Verde: ya tiene abriendo y cerrando · borde claro: sólo una de las dos · celeste: la que suena ahora. {listas} de {ids.length} teclas de esta mano listas.</p>
              {res && res.registradas > 0 && <p data-cal-resumen="" style={{ margin: 0, fontSize: 13.5, color: res.afinado ? "#3ddc84" : "#e0b14a" }}>{res.afinado ? `✅ Afinado (${res.registradas} notas registradas).` : `⚠ Desafinado: ${res.otras.length ? res.otras.length + " suenan otra nota" : ""}${res.otras.length && res.flojas.length ? " y " : ""}${res.flojas.length ? res.flojas.length + " se apartan más de " + UMBRAL_CENTS + " ¢" : ""}.`}</p>}
              <MedidorEscucha estilo={estilo} />
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <button data-cal-guardar="" onClick={guardar} disabled={!sinGuardar} style={{ ...claro, opacity: sinGuardar ? 1 : 0.4 }}>Guardar lo calibrado</button>
                {sinGuardar && <button data-cal-descartar="" onClick={() => { setReg({ ...afin.reg }); setSinGuardar(false); }} style={boton}>Descartar</button>}
              </div>
              {!sinGuardar && <ModoAfinacion afin={afin} setAfin={alAfin} estilo={estilo} />}
            </div>)}
      </div>
    </div>
  );
}
