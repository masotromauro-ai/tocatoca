// useCancionAcordeon.js (acordeon-6, 8-dic-2026) — el reloj de la cascada del acordeón: los mismos tres modos que la pestaña Canciones del bandoneón
// (Escuchar, Espera, Ritmo), sobre una canción ya preparada (`prepAcordeon` / `prepEjercicio` de shared/acordeon/acordeon.js).
// No dibuja nada. Las cuentas son las del bandoneón, sin copiarlas: Espera = `ejercicioDeCancion` + `tocar` (la guiada: un error no avanza),
// Ritmo = `ritmoToque` / `ritmoAvanza` (a tiempo 150 ms, casi 300 ms). El tiempo va en TIEMPOS (negra = 1) con performance.now(), la misma base que
// event.timeStamp: un toque se juzga con la hora en que el dedo tocó el vidrio. En Espera el reloj se queda en la nota que sigue hasta que se toca.
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { playTone } from "../../shared/audio/audio.js";
import { ingles } from "../../shared/acordeon/acordeon.js";
import { ejercicioDeCancion, ritmoAvanza, ritmoInicial, ritmoResumen, ritmoTerminado, ritmoToque } from "../../shared/bandoneon/cancion.js";
import { estadoInicial, tocar } from "../../shared/bandoneon/guiada.js";

export const CUENTA = 2;   // tiempos de cuenta previa
export const sonarMidi = (midi, seg) => playTone(ingles(midi % 12), Math.floor(midi / 12) - 1, Math.max(0.2, seg));

/** `prep`: la canción preparada (o null). `modo`: "ver" (escuchar), "espera" o "ritmo". `vel`: 1 = el tempo de la partitura. `onFin(resumen)`: al terminar. */
export function useCancionAcordeon({ prep, modo, vel, onFin }) {
  const ej = useMemo(() => (prep ? ejercicioDeCancion({ ...prep, mano: "R", notas: prep.notas.map((n) => ({ ...n, fuelle: "abre" })) }) : null), [prep]);
  const [fase, setFase] = useState("listo");           // listo · va · pausa · fin
  const [lit, setLit] = useState([]);                   // las notas que hay que tocar ahora
  const [flash, setFlash] = useState(null);             // { midi, tipo: "hecha" | "mal" } un instante
  const [vista, setVista] = useState({ hechas: 0, errores: 0 });
  const [resumen, setResumen] = useState(null);
  const clk = useRef({ t0: 0, bt0: -CUENTA, bt: -CUENTA, esp: estadoInicial(), rit: null, iVer: 0, visto: 0, litKey: "", tonos: [] });
  const viva = useRef({}); viva.current = { prep, ej, modo, vel, fase, onFin };
  const tmFlash = useRef(null);

  const callar = () => { clk.current.tonos.forEach(clearTimeout); clk.current.tonos = []; };
  const reiniciar = useCallback(() => {
    const c = clk.current; callar(); c.bt0 = -CUENTA; c.bt = -CUENTA; c.esp = estadoInicial(); c.rit = prep ? ritmoInicial(prep) : null; c.iVer = 0; c.litKey = "";
    setLit([]); setFlash(null); setResumen(null); setVista({ hechas: 0, errores: 0 });
  }, [prep]);
  useEffect(() => { reiniciar(); setFase("listo"); }, [prep, modo, reiniciar]);
  useEffect(() => () => { clearTimeout(tmFlash.current); callar(); }, []);

  const empezar = useCallback(() => { reiniciar(); clk.current.t0 = performance.now(); setFase("va"); }, [reiniciar]);
  const pausar = useCallback(() => { if (viva.current.fase !== "va") return; clk.current.bt0 = clk.current.bt; callar(); setFase("pausa"); }, []);
  const seguir = useCallback(() => { if (viva.current.fase !== "pausa") return; clk.current.t0 = performance.now(); clk.current.bt0 = clk.current.bt; setFase("va"); }, []);
  const alPrincipio = useCallback(() => { reiniciar(); setFase("listo"); }, [reiniciar]);
  const flashea = useCallback((midi, tipo) => { setFlash({ midi, tipo }); clearTimeout(tmFlash.current); tmFlash.current = setTimeout(() => setFlash(null), tipo === "mal" ? 650 : 320); }, []);

  const terminar = useCallback(() => {
    const v = viva.current, c = clk.current;
    setLit([]);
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
      let b = c.bt0 + (ahora - c.t0) / 1000 * rate;
      if (v.modo === "espera" && !c.esp.fin) { const tp = p.notas[c.esp.paso].t; if (b > tp) { b = tp; c.bt0 = tp; c.t0 = ahora; } }   // espera el toque
      c.bt = b;
      let encendidas = [];
      if (v.modo === "ver") {
        while (c.iVer < p.notas.length && p.notas[c.iVer].t <= b) { const n = p.notas[c.iVer++]; sonarMidi(n.midi, n.d / rate * 0.95); }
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
    const rate = p ? p.tempo * v.vel / 60 : 1, n = p && v.modo === "espera" && !c.esp.fin ? p.notas[c.esp.paso] : null;
    sonarMidi(midi, n && n.midi === midi ? Math.min(2, n.d / rate) : 0.5);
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

  return { fase, lit, flash, vista, resumen, clk, empezar, pausar, seguir, alPrincipio, toque };
}
