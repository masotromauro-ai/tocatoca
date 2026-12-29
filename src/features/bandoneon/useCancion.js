// El estado de la pestaña Canciones: el reloj de la canción, los tres modos (Ver, Espera, Ritmo), los toques, la velocidad y las preferencias.
// No dibuja nada. Qué botón y qué fuelle usa cada nota, y la cuenta de «a tiempo», están en shared/bandoneon/cancion.js.
//
// Relojes: el tiempo de la canción se mide en TIEMPOS (la negra vale 1) y avanza con performance.now(), la misma base que event.timeStamp de un toque:
// así un toque se juzga con la hora en que el dedo tocó el vidrio, no con la hora en que React se enteró. Empieza antes de la primera nota (cuenta previa).
// acomp-1 (8-dic-2026): con `grab` ({ url, meta }: 🎧 la grabación de la canción) el reloj es el AUDIO (shared/audio/acompanamiento.js): las barras
// corren con la música, en Espera la música se para en la nota y sigue al tocarla, y en Escuchar no suena el bandoneón (la melodía está en la grabación).

import { sufijo } from "../../shared/integrante.js";
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { LAT } from "../../shared/teoria/notas.js";
import { loadBtns } from "../../shared/bandoneon/almacen.js";
import { CLAVES } from "../../shared/claves.js";
import { estadoInicial, luces, tocar } from "../../shared/bandoneon/guiada.js";
import { CANCIONES } from "../../shared/bandoneon/canciones.js";
import { VEL_MAX, VEL_MIN, ejercicioDeCancion, fuelleEn, partesDe, preparar, tramo, ritmoAvanza, ritmoInicial, ritmoResumen, ritmoTerminado, ritmoToque, velocidadSiguiente } from "../../shared/bandoneon/cancion.js";
import { esDeDos, golpes, prepararDos, PRACTICAS, voltearFuelle } from "../../shared/bandoneon/dosmanos.js";
import { useCuestan } from "./useCuestan.js";
import { cuantosCompases, dificiles, LIMPIAS, mapaCompases, parteDeCompases, rangoDe, rangoValido, vueltaLimpia } from "../../shared/bandoneon/compases.js";
import { playClick } from "../../shared/audio/audio.js";
import { octDe } from "./EjecucionPiezas.jsx";
import { useSonidoEjecucion, PRESION_INICIAL } from "./sonidoEjecucion.js";
import { useAfinacion } from "./useAfinacion.js";
import { crearReproductor } from "../../shared/audio/acompanamiento.js";
import { useAcompanamiento } from "../../shared/canciones/useAcompanamiento.js";

export const CUENTA = 2;   // tiempos de cuenta previa
const PREFS0 = { cancion: CANCIONES[0].id, modo: "espera", vel: 0.6, autoVel: true, nombres: false, ajusteMs: 0, silicona: false, parte: null, fuelle: "auto", escucha: false, fuelleFijos: {}, microMs: 0, practica: "R", otraSuena: true, metro: null };   // escucha: el micrófono en vez de la pantalla; fuelleFijos: {id de canción: {índice de nota: "abre"|"cierra"}} (fuelle-2); parte: {c: id de la canción, i: número de la parte} o null = la canción entera; practica/otraSuena: qué mano se practica y si la otra suena (canciones a dos manos); metro: el metrónomo, null = prendido sólo a dos manos
const limita = (v, a, b) => Math.max(a, Math.min(b, v));
// Lo que alguien fijó a mano del fuelle, leído del aparato: sólo {canción: {índice: "abre"|"cierra"}} con índices enteros (nunca se confía en lo guardado)
function fijosLimpios(f) {
  const o = {};
  if (!f || typeof f !== "object") return o;
  for (const [id, m] of Object.entries(f).slice(0, 60)) {
    if (!m || typeof m !== "object") continue;
    const e = {}; for (const [i, v] of Object.entries(m).slice(0, 1000)) if (/^\d{1,4}$/.test(i) && (v === "abre" || v === "cierra")) e[i] = v;
    if (Object.keys(e).length) o[id] = e;
  }
  return o;
}

// `propio` (inclinado-1): {clave, inicial} para otra pantalla que usa este motor con SUS ajustes, sin tocar los de Canciones
function leerPrefs(propio) {
  try {
    const clave = propio ? propio.clave : CLAVES.cancion, a = { ...(propio ? propio.inicial : {}), ...JSON.parse(localStorage.getItem(clave + sufijo()) || localStorage.getItem(clave) || "{}") };
    return { cancion: typeof a.cancion === "string" ? a.cancion : PREFS0.cancion, modo: ["ver", "espera", "ritmo"].includes(a.modo) ? a.modo : PREFS0.modo,
      vel: Number.isFinite(a.vel) ? limita(a.vel, VEL_MIN, VEL_MAX) : PREFS0.vel, autoVel: a.autoVel !== false, nombres: a.nombres === true, silicona: a.silicona === true,
      ajusteMs: Number.isFinite(a.ajusteMs) ? limita(a.ajusteMs, -100, 300) : 0,
      fuelle: ["auto", "abre", "cierra"].includes(a.fuelle) ? a.fuelle : "auto",
      escucha: a.escucha === true, fuelleFijos: fijosLimpios(a.fuelleFijos),
      microMs: Number.isFinite(a.microMs) ? limita(Math.round(a.microMs), 0, 400) : 0,   // latencia-1: la entrada del micrófono de este aparato, medida (MedirMicrofono.jsx)
      practica: PRACTICAS.includes(a.practica) ? a.practica : "R", otraSuena: a.otraSuena !== false, metro: typeof a.metro === "boolean" ? a.metro : null,
      parte: a.parte && typeof a.parte.c === "string" && Number.isInteger(a.parte.i) ? { c: a.parte.c, i: a.parte.i } : null };
  } catch (e) { return { ...PREFS0 }; }
}

// `lista`: las canciones que se ofrecen (las del sitio + las de la base, ver shared/canciones/useCanciones.js). `pedido`: {cancion, modo?, nonce} si una tarea abre una canción puntual.
// `conGrab`: con 🎧 la grabación de la canción detrás, si la tiene (la trae useAcompanamiento; `ac` vuelve para el botón).
export function useCancion(lista = CANCIONES, pedido = null, conGrab = false, propio = null) {
  const [prefs, setPrefs] = useState(() => leerPrefs(propio)), clave = propio ? propio.clave : CLAVES.cancion;
  const setPref = useCallback((k, v) => setPrefs((p) => ({ ...p, [k]: v })), []);
  useEffect(() => { try { localStorage.setItem(clave + sufijo(), JSON.stringify(prefs)); } catch (e) {} }, [prefs, clave]);

  const { afin, setAfin } = useAfinacion();   // calib-6: compartido con la pantalla «Calibrar mi bandoneón»
  const cancion = lista.find((c) => c.id === prefs.cancion) || lista[0];
  const fijos = prefs.fuelleFijos[cancion.id] || null, afinacion = afin.modo === "ajustar" && Object.keys(afin.reg).length ? afin.reg : null;
  const fijar = useCallback((m) => setPrefs((p) => { const o = { ...p.fuelleFijos }; if (m && Object.keys(m).length) o[cancion.id] = m; else delete o[cancion.id]; return { ...p, fuelleFijos: o }; }), [cancion.id]);
  const pedidoNonce = pedido && pedido.nonce, pedidoId = pedido && pedido.cancion, pedidoModo = pedido && pedido.modo;
  const pedidoFuelle = pedido && ["auto", "abre", "cierra"].includes(pedido.fuelle) ? pedido.fuelle : null;   // mandos-1: el profesor puede pedir «sólo abriendo» o «sólo cerrando»
  useEffect(() => {   // una tarea pidió ESTA canción: se elige apenas esté en la lista (las de la base llegan después)
    if (pedidoId && lista.some((c) => c.id === pedidoId)) setPrefs((p) => ({ ...p, cancion: pedidoId, ...(pedidoModo ? { modo: pedidoModo } : {}), ...(pedidoFuelle ? { fuelle: pedidoFuelle } : {}) }));
  }, [pedidoNonce, pedidoId, pedidoModo, pedidoFuelle, lista]);
  const datos = useMemo(() => loadBtns(), []);
  // «Sólo abriendo» / «Sólo cerrando» (fuelle-1, 9-dic-2026, Mauro): todas las notas con una dirección del fuelle. Si la mano no tiene alguna nota así, esa opción no se ofrece y se toca como siempre.
  const dos = esDeDos(cancion), practica = dos ? prefs.practica : cancion.mano === "L" ? "L" : "R";   // dosmanos-1: qué mano se practica
  const arma = useCallback((op) => (dos ? prepararDos : preparar)(cancion, datos.left, datos.right, { ...op, practica, afinacion: afinacion || undefined }), [cancion, datos, afinacion, dos, practica]);
  const elegida = useMemo(() => { const r = arma({ fijos: fijos || undefined }); return r.falta && fijos ? arma({}) : r; }, [arma, fijos]);   // si lo fijado ya no se puede tocar (la canción cambió), vale lo automático
  const soloFuelles = useMemo(() => ({ abre: arma({ soloFuelle: "abre" }), cierra: arma({ soloFuelle: "cierra" }) }), [arma]);
  const faltaFuelle = { abre: (soloFuelles.abre.falta || []).length, cierra: (soloFuelles.cierra.falta || []).length };   // cuántas notas no se pueden así (0 = se puede)
  const fuelleModo = prefs.fuelle !== "auto" && !faltaFuelle[prefs.fuelle] ? prefs.fuelle : "auto";
  const { prep: prepTodo, falta } = fuelleModo === "auto" ? elegida : soloFuelles[fuelleModo];
  const partes = useMemo(() => partesDe(cancion), [cancion]);
  const iParte = prefs.parte && prefs.parte.c === cancion.id && partes[prefs.parte.i] ? prefs.parte.i : -1;   // -1 = toda la canción
  // compases-1: un tramo elegido a mano, o el que costó en la última vuelta de Ritmo. Se repite solo hasta que sale. Manda sobre la parte. Lo que costó queda en la cuenta (useCuestan.js).
  const totalCompases = useMemo(() => cuantosCompases(cancion), [cancion]);
  const compases = useMemo(() => (prepTodo ? mapaCompases(prepTodo, totalCompases) : []), [prepTodo, totalCompases]);
  const [pedidoRep, setRep] = useState(null), [vueltas, setVueltas] = useState({ n: 0, limpias: 0 }), { cuestan, anotar } = useCuestan();
  const repite = pedidoRep && pedidoRep.c === cancion.id ? rangoValido(pedidoRep, totalCompases) : null, repDesde = repite ? repite.desde : 0, repHasta = repite ? repite.hasta : 0;
  const prep = useMemo(() => { const p = repDesde ? parteDeCompases(cancion.compas, { desde: repDesde, hasta: repHasta }) : iParte >= 0 ? partes[iParte] : null; return prepTodo && p ? tramo(prepTodo, p) || prepTodo : prepTodo; }, [prepTodo, partes, iParte, repDesde, repHasta, cancion]);
  const repetir = useCallback((r) => { setVueltas({ n: 0, limpias: 0 }); setRep(r ? { c: cancion.id, desde: r.desde, hasta: r.hasta } : null); }, [cancion.id]);
  const elegirParte = useCallback((i) => (setRep(null), setPrefs)((p) => ({ ...p, parte: i >= 0 ? { c: cancion.id, i } : null })), [cancion.id]);
  const ej = useMemo(() => (prep ? ejercicioDeCancion(prep) : null), [prep]);
  const bPorId = useMemo(() => new Map([...datos.left, ...datos.right].map((b) => [b.id, b])), [datos]);

  const [fase, setFase] = useState("listo");           // listo · va · pausa · fin
  const [fuelle, setFuelle] = useState(prep ? fuelleEn(prep, -1) : "abre");
  const [lit, setLit] = useState([]);                   // las notas que hay que tocar ahora (los botones se iluminan)
  const [flash, setFlash] = useState(null);             // {id, tipo:"hecha"|"mal"} un instante
  const [vista, setVista] = useState({ bt: -CUENTA, hechas: 0, errores: 0 });   // lo que muestra la barra de avance (unas 10 veces por segundo)
  const [resumen, setResumen] = useState(null);

  const sonido = useSonidoEjecucion({ bellows: fuelle });
  const { girar, startNote, stopNote, stopAllNotes, setPresion } = sonido;
  useEffect(() => { setPresion(PRESION_INICIAL); }, [setPresion]);

  const metro = prefs.metro === null ? dos : prefs.metro;
  const clk = useRef({ t0: 0, bt0: -CUENTA, bt: -CUENTA, esp: estadoInicial(), rit: null, iVer: 0, iOtra: 0, met: null, sonando: [], visto: 0, litKey: "" });
  const viva = useRef({}); viva.current = { prep, ej, modo: prefs.modo, vel: prefs.vel, ajusteMs: prefs.ajusteMs, autoVel: prefs.autoVel, fase, repite: !!repite, vueltas, cancionId: cancion.id, titulo: cancion.titulo, anotar, otraSuena: prefs.otraSuena, metro };
  const tmFlash = useRef(null);
  const ac = useAcompanamiento(cancion && cancion.dbId);
  const gUrl = conGrab && ac.meta ? ac.url : null, gMeta = gUrl ? ac.meta : null;
  const rep = useRef(null), tmGrab = useRef(null);   // el reproductor de la grabación (o null)
  useEffect(() => {
    rep.current = gUrl && gMeta ? crearReproductor(gUrl, gMeta) : null;
    return () => { clearTimeout(tmGrab.current); if (rep.current) rep.current.parar(); rep.current = null; };
  }, [gUrl, gMeta]);
  useEffect(() => { if (rep.current) rep.current.velocidad(prefs.vel); }, [prefs.vel]);

  const reiniciar = useCallback(() => {
    const c = clk.current; clearTimeout(tmGrab.current); if (rep.current) rep.current.parar(); c.bt0 = -CUENTA; c.bt = -CUENTA; c.esp = estadoInicial(); c.rit = prep ? ritmoInicial(prep) : null; c.iVer = 0; c.sonando = []; c.litKey = "";
    stopAllNotes(); setLit([]); setFlash(null); setResumen(null); setVista({ bt: -CUENTA, hechas: 0, errores: 0 }); c.met = null; c.iOtra = 0; if (prep) setFuelle(fuelleEn(prep, -1));
  }, [prep, stopAllNotes]);
  const sigue = useRef(false);   // fuelle-4: la canción se volvió a preparar porque se dio vuelta el fuelle: no se empieza de nuevo
  useEffect(() => { if (sigue.current) { sigue.current = false; return; } reiniciar(); setFase("listo"); }, [prep, prefs.modo, reiniciar, gUrl]);   // otra canción u otro modo: de vuelta al principio

  const empezar = useCallback(() => {
    reiniciar(); clk.current.t0 = performance.now(); setFase("va");
    if (rep.current && prep) rep.current.empezar((prep.desde || 0) - CUENTA, viva.current.vel);
  }, [reiniciar, cancion, prep]);
  const pausar = useCallback(() => { if (viva.current.fase === "entre") { clearTimeout(otra.current); setFase("listo"); return; } if (viva.current.fase !== "va") return; clk.current.bt0 = clk.current.bt; stopAllNotes(); if (rep.current) rep.current.pausar(); setFase("pausa"); }, [stopAllNotes]);
  const seguir = useCallback(() => { if (viva.current.fase !== "pausa") return; if (rep.current) rep.current.seguir(); clk.current.t0 = performance.now(); clk.current.bt0 = clk.current.bt; setFase("va"); }, []);
  const alPrincipio = useCallback(() => { reiniciar(); setFase("listo"); }, [reiniciar]);

  const flashea = useCallback((id, tipo) => {
    setFlash({ id, tipo }); clearTimeout(tmFlash.current); tmFlash.current = setTimeout(() => setFlash(null), tipo === "mal" ? 650 : 320);
  }, []);
  useEffect(() => () => clearTimeout(tmFlash.current), []);

  const otra = useRef(null), empezarRef = useRef(null); empezarRef.current = empezar;
  useEffect(() => () => clearTimeout(otra.current), [prep, prefs.modo]);
  // Termina la canción: en Ritmo se cuenta cómo salió y se decide la velocidad de la próxima vuelta
  const terminar = useCallback(() => {
    const v = viva.current, c = clk.current;
    stopAllNotes(); setLit([]); clearTimeout(tmGrab.current); tmGrab.current = setTimeout(() => { if (rep.current) rep.current.parar(); }, 2500);   // la grabación termina su frase
    const enTramo = v.repite;
    let limpia = false;
    const anota = (tramos, pasaje, pct) => v.anotar(String(v.cancionId), { titulo: v.titulo, tramos, pasaje, pct, vel: v.vel, rango: rangoDe(v.prep) });
    if (v.modo === "ritmo") {
      const r = ritmoResumen(c.rit), dif = dificiles(v.prep, c.rit), nueva = v.autoVel ? velocidadSiguiente(v.vel, r.pct) : v.vel;
      limpia = vueltaLimpia("ritmo", r);
      setResumen({ modo: "ritmo", ...r, velAntes: v.vel, velNueva: nueva, dificil: dif, notas: v.prep.notas }); const p = dif.pasaje, ns = v.prep.notas; if (!enTramo && !dif.lento) anota(dif.tramos, p ? { de: ns[p.de].sub, a: ns[p.a].sub } : null, r.pct); else if (enTramo && limpia && v.vueltas.limpias + 1 >= LIMPIAS) anota([], null, r.pct); if (nueva !== v.vel) setPrefs((p) => ({ ...p, vel: nueva }));
    } else if (v.modo === "espera") { limpia = vueltaLimpia("espera", c.esp); setResumen({ modo: "espera", errores: c.esp.errores, total: v.ej.pasos.length }); }
    else setResumen({ modo: "ver" });
    if (enTramo && v.modo !== "ver") {   // un tramo se repite solo hasta que sale dos veces seguidas
      const x = { n: v.vueltas.n + 1, limpias: limpia ? v.vueltas.limpias + 1 : 0 }; setVueltas(x);
      if (x.limpias < LIMPIAS) { otra.current = setTimeout(() => empezarRef.current(), 900); setFase("entre"); return; }
    }
    setFase("fin");
  }, [stopAllNotes]);

  const sonarNota = useCallback((n) => { const b = bPorId.get(n.id); startNote(n.id, LAT[n.lat] || n.lat, octDe(b, n.fuelle), n.fuelle); }, [bPorId, startNote]);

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
        const tp = v.ej.pasos[c.esp.paso].notas[0].t;
        if (b > tp) { b = tp; c.bt0 = tp; c.t0 = ahora; if (g) g.esperar(); } else if (g && g.esperando) g.soltar();
      }
      c.bt = b;
      // El metrónomo: los golpes se programan un instante antes, en el reloj del audio. En Espera no (la canción se detiene) y con la grabación tampoco (el pulso es el de la música)
      if (v.metro && !g && v.modo !== "espera") {
        const hasta = b + 0.12 * rate;
        for (const x of golpes(p.compas, c.met === null ? b : c.met, hasta, p.desde || 0)) playClick(Math.max(0, (x.t - b) / rate - (performance.now() - ahora) / 1000), x.fuerte);   // se descuenta lo que tardó en correr este cuadro: el pulso no tiembla
        c.met = hasta;
      } else c.met = null;
      // Lo que suena solo: en Ver, todo; en los otros modos, la otra mano de una canción a dos manos.
      // Primero se apagan las que terminaron (y sólo si no queda otra sonando en el mismo botón); después arrancan las nuevas. Al revés, una nota
      // repetida en el mismo botón no arrancaba (el botón ya sonaba) y el apagado de la anterior la cortaba al empezar (Mauro, 8-dic-2026: «en escuchar se está cortando»).
      const quedan = c.sonando.filter((n) => n.t + n.d > b);
      for (const n of c.sonando) if (n.t + n.d <= b && !quedan.some((q) => q.id === n.id)) stopNote(n.id);
      c.sonando = quedan;
      const arranca = (l, k, suena) => {
        while (c[k] < l.length && l[c[k]].t <= b) {
          const n = l[c[k]++]; if (n.t + n.d <= b) continue;
          if (c.sonando.some((q) => q.id === n.id)) { stopNote(n.id); c.sonando = c.sonando.filter((q) => q.id !== n.id); }   // el mismo botón otra vez: se vuelve a pulsar
          if (suena) sonarNota(n); c.sonando.push(n);
        }
      };
      if (v.modo === "ver") arranca(p.notas, "iVer", !g);
      if (p.otras) arranca(p.otras, "iOtra", !g && v.otraSuena);
      let encendidas = [];
      if (v.modo === "ver") {
        encendidas = c.sonando;
        if (b > p.fin + 0.5) { terminar(); return; }
      } else if (v.modo === "ritmo") {
        const a = ritmoAvanza(p, c.rit, b, 1000 / rate); if (a.perdidas.length) c.rit = a.st;
        encendidas = p.notas.filter((n, i) => c.rit.res[i] === 0 && b >= n.t - 0.35).slice(0, p.eventos ? 10 : 2);
        if (ritmoTerminado(c.rit) && b > Math.max(p.notas[p.notas.length - 1].t + 1, p.otras && p.otras.length ? p.fin + 0.2 : 0)) { terminar(); return; }
      } else if (!c.esp.fin) { const pide = luces(v.ej, c.esp).pide; if (b >= pide[0].t - 0.35) encendidas = pide; }
      const key = encendidas.map((n) => n.id).join();
      if (key !== c.litKey) { c.litKey = key; setLit(encendidas); }
      const f = fuelleEn(p, b); setFuelle((x) => (x === f ? x : f));
      if (ahora - c.visto > 100) {
        c.visto = ahora;
        const hechas = v.modo === "ritmo" ? c.rit.res.filter((r) => r === 1 || r === 2).length : v.modo === "espera" ? c.esp.paso : c.iVer;
        setVista({ bt: b, hechas, errores: v.modo === "ritmo" ? c.rit.errores : c.esp.errores });
      }
      raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [fase, sonarNota, stopNote, terminar]);

  // Un toque en el botón «id» (ts: la hora del toque, de event.timeStamp). Devuelve "tiempo", "casi", "bien", "mal", "nada", "fin" o null (si no se practica o es el modo Ver)
  const toque = useCallback((id, ts, extraMs = 0) => {   // extraMs: lo que tardó en llegar (la escucha por micrófono se entera ~0,4 s después: se descuenta)
    const v = viva.current, c = clk.current, p = v.prep;
    if (!p || v.fase !== "va") return null;
    const ahora = performance.now(), hora = Number.isFinite(ts) && Math.abs(ahora - ts) < 250 ? ts : ahora;   // un sello fuera de época (reloj simulado, eventos viejos) no vale
    if (v.modo === "ritmo") {
      const rate = p.tempo * v.vel / 60, bt = c.bt0 + (hora - v.ajusteMs - extraMs - c.t0) / 1000 * rate;
      const r = ritmoToque(p, c.rit, id, bt, 1000 / rate); c.rit = r.st;
      if (r.res === "tiempo" || r.res === "casi") flashea(id, "hecha"); else if (r.res === "mal") flashea(id, "mal");
      return r.res;
    }
    if (v.modo === "espera") {
      const e = c.esp; if (e.fin || c.bt < v.ej.pasos[e.paso].notas[0].t - 1.5) return null;   // muy temprano: todavía no llegó
      const r = tocar(v.ej, e, id); c.esp = r.st;
      if (r.res === "mal") flashea(id, "mal"); else { flashea(id, "hecha"); if (r.res === "fin") setTimeout(terminar, 500); }
      return r.res;
    }
    return null;
  }, [flashea, terminar]);

  const cambiarVel = useCallback((d) => setPrefs((p) => ({ ...p, vel: limita(Math.round((p.vel + d) * 20) / 20, VEL_MIN, VEL_MAX) })), []);
  const probarFijos = useCallback((m) => arma({ fijos: m }), [arma]);   // ¿se puede tocar así? ({prep} o {falta}); lo usa el editor del fuelle
  const paraEditar = useMemo(() => (elegida.prep && elegida.prep.eventos ? { ...elegida.prep, notas: elegida.prep.eventos } : elegida.prep || null), [elegida]);   // a dos manos se fija momento por momento
  // Cambiar el fuelle SIN parar la canción: `a`, la dirección de ahora; `cambio`, lo que hace que se vuelva a preparar. Lo que sonaba solo arranca con sus botones nuevos y las teclas apretadas siguen, con su otra nota.
  const cambiarFuelle = useCallback((a, cambio) => {
    const c = clk.current; sigue.current = true;
    c.sonando.forEach((n) => stopNote(n.id)); c.sonando = []; c.iVer = 0; c.iOtra = 0; c.litKey = "?"; cambio(); setFuelle(a);
    girar(a, (id) => { const x = bPorId.get(id), n = x && (a === "abre" ? x.abre : x.cierra); return x ? { eng: LAT[n] || n, oct: octDe(x, a) } : null; });
    return "";
  }, [stopNote, girar, bPorId]);
  // fuelle-5: «auto», «abre» o «cierra», al instante. Devuelve "" o la dirección que esta mano no puede tocar entera.
  const ponerFuelle = useCallback((v) => {
    if (v === fuelleModo) return "";
    if (v !== "auto" && faltaFuelle[v]) return v;
    return cambiarFuelle(v !== "auto" ? v : fuelleEn(elegida.prep, Math.max(0, clk.current.bt) + (prep.desde || 0)), () => setPrefs((p) => ({ ...p, fuelle: v })));
  }, [fuelleModo, faltaFuelle.abre, faltaFuelle.cierra, elegida, prep, cambiarFuelle]);   // eslint-disable-line react-hooks/exhaustive-deps
  // fuelle-4: tocar el cartel da vuelta el fuelle. A mano, queda así; en automático, desde lo que suena hasta el próximo cambio. Devuelve "" o por qué no se puede.
  const voltear = useCallback(() => {
    if (fuelleModo !== "auto") return ponerFuelle(fuelleModo === "abre" ? "cierra" : "abre");
    const r = voltearFuelle(paraEditar.notas, Math.max(0, clk.current.bt) + (prep.desde || 0), probarFijos); if (r.no !== undefined) return r.a;
    return cambiarFuelle(r.a, () => fijar(r.fijos));
  }, [fuelleModo, ponerFuelle, cambiarFuelle, paraEditar, prep, probarFijos, fijar]);
  return { repite, repetir, vueltas, compases, costaron: (cuestan[cancion.id] && cuestan[cancion.id].tramos) || [], dos, metro, practica, voltear, ponerFuelle, ac, afin, setAfin, fijos, fijar, probarFijos, prepElegida: paraEditar, alPrincipio, faltaFuelle, fuelleModo, cambiarVel, cancion, clk, elegirParte, iParte, partes, datos, ej, empezar, falta, fase, flash, fuelle, lit, pausar, prefs, prep, resumen, seguir, setPref, sonido, toque, viva, vista };
}
