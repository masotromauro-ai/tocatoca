// El motor del «Estudio diario» (estudio-1, 22-dic-2026, Mariano): una mano la escala, la otra los acordes, las dos al mismo tiempo y con metrónomo.
// No dibuja nada. Qué se toca en cada paso está en shared/bandoneon/estudio.js; acá están el reloj, el sonido y las preferencias (CLAVES.estudio).
// El reloj es el del AUDIO: cada 40 ms se programa lo que suena en los próximos 200 ms, así el tempo es exacto y se puede cambiar mientras corre.

import { sufijo } from "../../shared/integrante.js";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { CLAVES } from "../../shared/claves.js";
import { CHROMATIC } from "../../shared/teoria/notas.js";
import { contexto } from "../../shared/bandoneon/guiada.js";
import { getCtx, playBandDur, playClick } from "../../shared/audio/audio.js";
import { ESTUDIOS, FUELLES, ORDENES, TIPOS_ESTUDIO, alAzar, duraciones, encendidos, estudio, raizEn, siguienteRaiz, sostenido } from "../../shared/bandoneon/estudio.js";

export const FIGS = [["4", "Redonda"], ["2", "Blanca"], ["1", "Negra"], ["0.5", "Corchea"], ["0.25", "Semicorchea"]];
export const BPM_MIN = 30, BPM_MAX = 220;
const PREFS0 = { tipo: "mayor", otra: "pentam", root: "C", mano: "R", dir: "ida", sept: false, sin: false, todo: true, orden: "escala", fue: "dos", forma: "nota", fig: "1", bpm: 80, metro: true, suena: "las2", fin: "para", v: 3 };
const otraSemilla = () => 1 + Math.floor(Math.random() * 1e6);
const pedir = (p) => ({ tipo: p.tipo, root: p.root, mano: p.mano, dir: p.dir, sept: p.sept, sin: p.sin, todo: p.todo, orden: p.orden, fue: p.fue, forma: p.forma });
const uno = (v, l, d) => (l.includes(v) ? v : d);
function leerPrefs() {
  try {
    const a = JSON.parse(localStorage.getItem(CLAVES.estudio + sufijo()) || "{}"), tipo = uno(a.tipo, TIPOS_ESTUDIO, "mayor");
    // estudio-4 (Mariano, 25-dic: «recorrer todo el teclado, ida y vuelta, completo abriendo y completo cerrando»): es lo de entrada, también para quien ya tenía algo guardado de antes
    const largo = a.v === 3 ? { dir: uno(a.dir, ["sube", "baja", "ida"], "ida"), todo: a.todo !== false, fue: uno(a.fue, FUELLES.map((f) => f[0]), "dos") } : { dir: "ida", todo: true, fue: "dos" };
    const otra = ESTUDIOS.find(([, , l]) => !l.includes(tipo))[2];   // la última escala del otro estudio: al volver, está donde quedó
    return { tipo, otra: uno(a.otra, otra, otra[0]), root: raizEn(tipo, typeof a.root === "string" ? a.root : "C"), mano: uno(a.mano, ["L", "R"], "R"), ...largo, orden: uno(a.orden, ORDENES.map((o) => o[0]), a.saltos === true ? "saltos" : "escala"), sin: a.sin === true, sept: a.sept === true, forma: uno(a.forma, ["nota", "vuelta"], "nota"),
      fig: uno(a.fig, FIGS.map((f) => f[0]), "1"), bpm: Number.isFinite(a.bpm) ? Math.max(BPM_MIN, Math.min(BPM_MAX, Math.round(a.bpm))) : 80, metro: a.metro !== false, suena: uno(a.suena, ["las2", "escala", "acordes"], "las2"), v: 3,
      // estudio-3 (Mariano: «hago que haga la escala de Do y después salta… no para»): de entrada para al terminar. Lo guardado antes traía «sigue» sin que nadie lo eligiera: pasa a «para»
      fin: a.v >= 2 ? uno(a.fin, ["sigue", "repite", "para"], "para") : a.fin === "repite" ? "repite" : "para" };
  } catch (e) { return { ...PREFS0 }; }
}
const ESTRUCTURA = ["tipo", "root", "mano", "dir", "sept", "sin", "todo", "orden", "fue", "forma", "fig"];   // cambiar esto mientras corre lo para: es otro estudio

export function useEstudio({ leftBtns, rightBtns, bellows, setBellows, antes }) {
  const [prefs, setPrefs] = useState(leerPrefs);
  useEffect(() => { try { localStorage.setItem(CLAVES.estudio + sufijo(), JSON.stringify(prefs)); } catch (e) {} }, [prefs]);
  const [abierto, setAbierto] = useState(false), [corre, setCorre] = useState(false), [pos, setPos] = useState(0), [cuenta, setCuenta] = useState(0);   // cuenta: 4, 3, 2, 1 antes de arrancar
  const [semilla, setSemilla] = useState(otraSemilla);   // qué melodía toca
  const { tipo, root, mano, dir, sept, sin, todo, orden, fue, forma } = prefs, fijo = fue === "uno" ? bellows : "abre";   // con los dos fuelles, el estudio no depende del que está puesto
  const ctx = useMemo(() => (leftBtns.length ? contexto(leftBtns, rightBtns, fijo) : null), [leftBtns, rightBtns, fijo]);
  const est = useMemo(() => (ctx ? estudio(ctx, { ...pedir({ tipo, root, mano, dir, sept, sin, todo, orden, fue, forma }), semilla }) : null), [ctx, tipo, root, mano, dir, sept, sin, todo, orden, fue, forma, semilla]);
  const viva = useRef({}); viva.current = { prefs, ctx, est, pos, semilla };
  const run = useRef(null);

  const parar = useCallback(() => {
    const r = run.current; run.current = null; setCorre(false); setCuenta(0);
    if (!r) return;
    clearInterval(r.reloj);
    try { r.bus.gain.setTargetAtTime(0, getCtx().currentTime, 0.012); setTimeout(() => { try { r.bus.disconnect(); } catch (e) {} }, 250); } catch (e) {}
  }, []);
  useEffect(() => parar, [parar]);
  useEffect(() => { parar(); setPos(0); }, [ctx, parar]);   // otro teclado, u otro fuelle si el estudio usa el que está puesto: son otros botones
  // El fuelle del teclado acompaña al paso; si la persona lo cambia a mano, para y va a la parte de ese fuelle
  useEffect(() => { const p = abierto && est && est.pasos[pos]; if (p) setBellows(p.fue); }, [abierto, est, pos, setBellows]);
  useEffect(() => {
    const e = viva.current.est, p = e && e.pasos[viva.current.pos];
    if (!p || p.fue === bellows) return;
    parar(); setPos(Math.max(0, e.pasos.findIndex((x) => x.fue === bellows)));
  }, [bellows, parar]);
  useEffect(() => {   // con la pantalla apagada el navegador frena los relojes: mejor parar que sonar a los saltos
    const f = () => { if (document.hidden) parar(); };
    document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f);
  }, [parar]);

  const sonar = useCallback((notas, fuelle, seg, at, bus) => notas.forEach((n) => playBandDur(CHROMATIC[n.midi % 12], Math.floor(n.midi / 12) - 1, Math.min(seg * 0.95, 12), at, bus,
    { mano: n.mano === "L" ? "izq" : "der", fuelle, boton: n.id })), []);

  const empezar = useCallback(() => {
    parar(); const a = getCtx(), v0 = viva.current; if (!a || !v0.est) return;
    if (a.state === "suspended") a.resume();
    if (antes) antes();
    const bus = a.createGain(); bus.gain.value = 0.8; bus.connect(a.destination);
    const r = { bus, t: a.currentTime + 0.15, previo: 4, est: v0.est, semilla: v0.semilla, dur: duraciones(v0.est, Number(v0.prefs.fig)), i: 0, bt: 0, cola: [], cerrada: false };
    const programar = () => {
      const p = viva.current.prefs, seg = 60 / p.bpm, at = (mas = 0) => Math.max(0, r.t + mas - a.currentTime);   // se mira el reloj en cada sonido: así no se corre ni unos milisegundos
      if (r.previo) { playClick(at(), r.previo === 4, bus); const c = r.previo; r.cola.push({ t: r.t, f: () => setCuenta(c) }); r.previo--; r.t += seg; return; }
      if (r.i >= r.est.pasos.length) {
        if (p.fin === "para") { r.cerrada = true; r.cola.push({ t: r.t, f: () => { setPos(0); parar(); } }); return; }
        let raiz = p.fin === "sigue" ? siguienteRaiz(r.est.tipo, r.est.root) : r.est.root;
        if (p.fin === "sigue" && alAzar(p.orden)) r.semilla = otraSemilla();   // en otra tonalidad, otra melodía; «Repetir» repite la misma
        const sem = r.semilla, sig = estudio(viva.current.ctx, { ...pedir(p), root: raiz, semilla: sem });
        if (sig) r.est = sig; else raiz = r.est.root;
        r.dur = duraciones(r.est, Number(p.fig)); r.i = 0; r.bt = 0;
        r.cola.push({ t: r.t, f: () => { setPrefs((q) => ({ ...q, root: raiz })); setSemilla(sem); } });
      }
      const i = r.i, paso = r.est.pasos[i], d = r.dur[i];
      if (p.suena !== "acordes" || !paso.acorde.length) sonar([paso.esc], paso.fue, d * seg, at(), bus);
      if (p.suena !== "escala" && paso.ataca) sonar(paso.acorde, paso.fue, sostenido(r.est, r.dur, i) * seg, at(), bus);
      if (p.metro) for (let j = Math.ceil(r.bt - 1e-6); j < r.bt + d - 1e-6; j++) playClick(at((j - r.bt) * seg), j % 4 === 0, bus);
      r.cola.push({ t: r.t, f: () => { setCuenta(0); setPos(i); setBellows(paso.fue); } });
      r.i++; r.bt += d; r.t += d * seg;
    };
    const tic = () => {
      if (run.current !== r) return;
      while (!r.cerrada && r.t < a.currentTime + 0.2) programar();
      while (r.cola.length && r.cola[0].t <= a.currentTime) r.cola.shift().f();
    };
    setBellows(v0.est.pasos[0].fue); run.current = r; r.reloj = setInterval(tic, 40); setPos(0); setAbierto(true); setCorre(true); tic();
  }, [antes, parar, setBellows, sonar]);

  // Cambiar algo: lo que cambia el estudio lo para; el tempo, el metrónomo, qué suena y qué pasa al terminar se cambian sobre la marcha
  const poner = useCallback((k, v) => {
    if (ESTRUCTURA.includes(k)) { parar(); setPos(0); setAbierto(true); }
    setPrefs((p) => { const q = { ...p, [k]: v }; return k === "tipo" ? { ...q, root: raizEn(v, p.root) } : q; });
  }, [parar]);
  /** Pasar de «Escalas con acordes» a «Pentatónicas» y al revés: misma tonalidad, y cada uno recuerda su escala. */
  const cambiarEstudio = useCallback((id) => {
    if (ESTUDIOS.find((x) => x[0] === id)[2].includes(viva.current.prefs.tipo)) return;
    parar(); setPos(0); setPrefs((p) => ({ ...p, tipo: p.otra, otra: p.tipo, root: raizEn(p.otra, p.root) }));
  }, [parar]);
  /** Otra melodía, en la misma tonalidad. */
  const otraMelodia = useCallback(() => { parar(); setPos(0); setAbierto(true); setSemilla(otraSemilla()); }, [parar]);
  /** Ir a un paso y oírlo (sin tempo): para estudiar de a una posición. */
  const ir = useCallback((i) => {
    parar(); const e = viva.current.est, a = getCtx(); if (!e) return;
    const k = Math.max(0, Math.min(e.pasos.length - 1, i)), q = e.pasos[k], s = !q.acorde.length ? "escala" : viva.current.prefs.suena; setPos(k); setAbierto(true);
    if (!a) return; if (a.state === "suspended") a.resume();
    if (antes) antes();
    const bus = a.createGain(); bus.gain.value = 0.8; bus.connect(a.destination);
    if (s !== "acordes") sonar([q.esc], q.fue, 1.4, 0, bus); if (s !== "escala") sonar(q.acorde, q.fue, 1.4, 0, bus);
    setTimeout(() => { try { bus.disconnect(); } catch (x) {} }, 2500);
  }, [antes, parar, sonar]);
  const cerrar = useCallback(() => { parar(); setPos(0); setAbierto(false); }, [parar]);

  const luz = useMemo(() => (abierto && est ? encendidos(est, pos) : null), [abierto, est, pos]);
  return { abierto, cambiarEstudio, cerrar, corre, cuenta, empezar, est, ir, luz, otraMelodia, parar, poner, pos: est ? Math.min(pos, est.pasos.length - 1) : 0, prefs };
}
