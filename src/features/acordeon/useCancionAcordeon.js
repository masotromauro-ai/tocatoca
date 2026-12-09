// useCancionAcordeon.js (acordeon-6, 8-dic-2026) — el reloj de la cascada del acordeón: los mismos tres modos que la pestaña Canciones del bandoneón
// (Escuchar, Espera, Ritmo), sobre una canción ya preparada (`prepAcordeon` / `prepEjercicio` de shared/acordeon/acordeon.js).
// No dibuja nada. Las cuentas son las del bandoneón, sin copiarlas: Espera = `ejercicioDeCancion` + `tocar` (la guiada: un error no avanza),
// Ritmo = `ritmoToque` / `ritmoAvanza` (a tiempo 150 ms, casi 300 ms). El tiempo va en TIEMPOS (negra = 1) con performance.now(), la misma base que
// event.timeStamp: un toque se juzga con la hora en que el dedo tocó el vidrio. En Espera el reloj se queda en la nota que sigue hasta que se toca.
// acomp-1 (8-dic-2026): con `grab` ({ url, meta }: 🎧 la grabación de la canción) el reloj es el AUDIO (shared/audio/acompanamiento.js): las barras
// corren con la música, en Espera la música se para en la nota y sigue al tocarla, y en Escuchar no suena el sintetizador (la melodía está en la grabación).
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { playTone } from "../../shared/audio/audio.js";
import { ingles } from "../../shared/acordeon/acordeon.js";
import { ejercicioDeCancion, ritmoAvanza, ritmoInicial, ritmoResumen, ritmoTerminado, ritmoToque } from "../../shared/bandoneon/cancion.js";
import { estadoInicial, tocar } from "../../shared/bandoneon/guiada.js";
import { crearReproductor } from "../../shared/audio/acompanamiento.js";
import { crearVoces } from "./voces.js";

export const CUENTA = 2;   // tiempos de cuenta previa
export const sonarMidi = (midi, seg) => playTone(ingles(midi % 12), Math.floor(midi / 12) - 1, Math.max(0.2, seg));

/** `prep`: la canción preparada (o null). `modo`: "ver" (escuchar), "espera" o "ritmo". `vel`: 1 = el tempo de la partitura. `onFin(resumen)`: al terminar. */
export function useCancionAcordeon({ prep, modo, vel, onFin, grab = null }) {
  const ej = useMemo(() => (prep ? ejercicioDeCancion({ ...prep, mano: "R", notas: prep.notas.map((n) => ({ ...n, fuelle: "abre" })) }) : null), [prep]);
  const [fase, setFase] = useState("listo");           // listo · va · pausa · fin
  const [lit, setLit] = useState([]);                   // las notas que hay que tocar ahora
  const [flash, setFlash] = useState(null);             // { midi, tipo: "hecha" | "mal" } un instante
  const [vista, setVista] = useState({ hechas: 0, errores: 0 });
  const [resumen, setResumen] = useState(null);
  const [izq, setIzq] = useState({ ahora: null, sigue: null });   // la mano izquierda: el botón de AHORA y el que SIGUE (acordes-1)
  const clk = useRef({ t0: 0, bt0: -CUENTA, bt: -CUENTA, esp: estadoInicial(), rit: null, iVer: 0, visto: 0, litKey: "", tonos: [], iIzq: 0, izqKey: "" });
  const viva = useRef({}); viva.current = { prep, ej, modo, vel, fase, onFin };
  const tmFlash = useRef(null);
  const rep = useRef(null);   // el reproductor de la grabación (o null)
  const voces = useRef(null); if (!voces.current) voces.current = crearVoces();   // las teclas que suenan mientras el dedo las apoya (acordeon-7)
  useEffect(() => () => voces.current.cerrarTodas(), []);
  const gUrl = grab && grab.url, gMeta = grab && grab.meta;
  useEffect(() => {
    rep.current = gUrl && gMeta ? crearReproductor(gUrl, gMeta) : null;
    return () => { if (rep.current) rep.current.parar(); rep.current = null; };
  }, [gUrl, gMeta]);
  useEffect(() => { if (rep.current) rep.current.velocidad(vel); }, [vel]);

  const tmGrab = useRef(null);
  const callar = () => { clk.current.tonos.forEach(clearTimeout); clk.current.tonos = []; clearTimeout(tmGrab.current); if (rep.current) rep.current.parar(); };
  const reiniciar = useCallback(() => {
    const c = clk.current; callar(); c.bt0 = -CUENTA; c.bt = -CUENTA; c.esp = estadoInicial(); c.rit = prep ? ritmoInicial(prep) : null; c.iVer = 0; c.litKey = ""; c.iIzq = 0; c.izqKey = "";
    setLit([]); setIzq({ ahora: null, sigue: null }); setFlash(null); setResumen(null); setVista({ hechas: 0, errores: 0 });
  }, [prep]);
  useEffect(() => { reiniciar(); setFase("listo"); }, [prep, modo, reiniciar, gUrl]);
  useEffect(() => () => { clearTimeout(tmFlash.current); callar(); }, []);

  const empezar = useCallback(() => {
    reiniciar(); clk.current.t0 = performance.now(); setFase("va");
    if (rep.current && prep) rep.current.empezar((prep.desde || 0) - CUENTA, viva.current.vel);
  }, [reiniciar, prep]);
  const pausar = useCallback(() => { if (viva.current.fase !== "va") return; clk.current.bt0 = clk.current.bt; callar(); setFase("pausa"); }, []);
  const seguir = useCallback(() => { if (viva.current.fase !== "pausa") return; if (rep.current) rep.current.seguir(); clk.current.t0 = performance.now(); clk.current.bt0 = clk.current.bt; setFase("va"); }, []);
  const alPrincipio = useCallback(() => { reiniciar(); setFase("listo"); }, [reiniciar]);
  const flashea = useCallback((midi, tipo) => { setFlash({ midi, tipo }); clearTimeout(tmFlash.current); tmFlash.current = setTimeout(() => setFlash(null), tipo === "mal" ? 650 : 320); }, []);

  const terminar = useCallback(() => {
    const v = viva.current, c = clk.current;
    setLit([]); clearTimeout(tmGrab.current); tmGrab.current = setTimeout(() => { if (rep.current) rep.current.parar(); }, 2500);   // la grabación termina su frase
    const r = v.modo === "ritmo" ? { modo: "ritmo", ...ritmoResumen(c.rit) } : v.modo === "espera" ? { modo: "espera", errores: c.esp.errores, total: v.prep.notas.length } : { modo: "ver" };
    setResumen(r); setFase("fin"); if (v.onFin) v.onFin(r);
  }, []);

  // El reloj: corre sólo mientras se practica
  useEffect(() => {
    if (fase !== "va") return;
    let raf = 0;
    const paso = (ahora) => {
      const v = viva.current, c = clk.current, p = v.prep; if (!p) return;
      const rate = p.tempo * v.vel / 60;
      const g = rep.current;
      let b = g ? g.tiempo(ahora) - (p.desde || 0) : c.bt0 + (ahora - c.t0) / 1000 * rate;
      if (g) { c.bt0 = b; c.t0 = ahora; }
      if (v.modo === "espera" && !c.esp.fin) {   // espera el toque (con la grabación, la música también espera)
        const tp = p.notas[c.esp.paso].t;
        if (b > tp) { b = tp; c.bt0 = tp; c.t0 = ahora; if (g) g.esperar(); } else if (g && g.esperando) g.soltar();
      }
      c.bt = b;
      const ev = p.izq || [];
      if (ev.length) {
        let k = -1; while (k + 1 < ev.length && ev[k + 1].t <= b) k++;
        if (v.modo === "ver" && !g) while (c.iIzq <= k) { const e = ev[c.iIzq++]; e.midis.forEach((m) => sonarMidi(m, e.d / rate * 0.95)); }
        const ahora = k >= 0 && b < ev[k].t + ev[k].d + 0.5 ? ev[k] : null, sigue = ev[k + 1] || null, key = (ahora ? ahora.t : "-") + "/" + (sigue ? sigue.t : "-");
        if (key !== c.izqKey) { c.izqKey = key; setIzq({ ahora, sigue }); }
      }
      let encendidas = [];
      if (v.modo === "ver") {
        while (c.iVer < p.notas.length && p.notas[c.iVer].t <= b) { const n = p.notas[c.iVer++]; if (!g) sonarMidi(n.midi, n.d / rate * 0.95); }
        encendidas = p.notas.filter((n) => n.t <= b && n.t + n.d > b);
        if (b > p.fin + 0.5) { terminar(); return; }
      } else if (v.modo === "ritmo") {
        const a = ritmoAvanza(p, c.rit, b, 1000 / rate); if (a.perdidas.length) c.rit = a.st;
        encendidas = p.notas.filter((n, i) => c.rit.res[i] === 0 && b >= n.t - 0.35).slice(0, 2);
        if (ritmoTerminado(c.rit) && b > p.notas[p.notas.length - 1].t + 1) { terminar(); return; }
      } else if (!c.esp.fin) { const n = p.notas[c.esp.paso]; if (b >= n.t - 0.35) encendidas = [n]; }
      const key = encendidas.map((n) => n.midi + "@" + n.t).join();
      if (key !== c.litKey) { c.litKey = key; setLit(encendidas); }
      if (ahora - c.visto > 100) {
        c.visto = ahora;
        setVista({ hechas: v.modo === "ritmo" ? c.rit.res.filter((r) => r === 1 || r === 2).length : v.modo === "espera" ? c.esp.paso : c.iVer, errores: v.modo === "ritmo" ? c.rit.errores : c.esp.errores });
      }
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [fase, terminar]);

  /** Un toque en la tecla `midi` (`ts`: event.timeStamp). Suena siempre; devuelve "tiempo", "casi", "bien", "parcial", "mal", "nada", "fin" o null (sin práctica, o Escuchar). */
  const toque = useCallback((midi, ts) => {
    const v = viva.current, c = clk.current, p = v.prep, id = "R:" + midi;
    const rate = p ? p.tempo * v.vel / 60 : 1;
    voces.current.abrir(midi);   // suena hasta que el dedo sube (`suelta`), no un largo fijo
    if (!p || v.fase !== "va") return null;
    if (v.modo === "ritmo") {
      const ahora = performance.now(), hora = Number.isFinite(ts) && Math.abs(ahora - ts) < 250 ? ts : ahora;   // un sello fuera de época no vale
      const bt = c.bt0 + (hora - c.t0) / 1000 * rate, r = ritmoToque(p, c.rit, id, bt, 1000 / rate); c.rit = r.st;
      if (r.res === "tiempo" || r.res === "casi") flashea(midi, "hecha"); else if (r.res === "mal") flashea(midi, "mal");
      return r.res;
    }
    if (v.modo === "espera") {
      const e = c.esp; if (e.fin || c.bt < p.notas[e.paso].t - 1.5) return null;   // muy temprano: todavía no llegó
      const r = tocar(v.ej, e, id); c.esp = r.st;
      if (r.res === "mal") flashea(midi, "mal"); else { flashea(midi, "hecha"); if (r.res === "fin") setTimeout(terminar, 500); }
      return r.res;
    }
    return null;
  }, [flashea, terminar]);

  /** El dedo subió de la tecla `midi`: se apaga su sonido. */
  const suelta = useCallback((midi) => voces.current.cerrar(midi), []);

  return { fase, lit, izq, flash, vista, resumen, clk, empezar, pausar, seguir, alPrincipio, toque, suelta };
}
