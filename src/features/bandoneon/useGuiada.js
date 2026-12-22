// El estado de la Práctica guiada: qué serie y qué ejercicio, en qué paso va, inicio, pausa, avance, tiempo y las preferencias.
// No dibuja nada. La lógica de los ejercicios (qué botones, qué cuenta como acierto) está en shared/bandoneon/guiada*.js.

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { loadBtns } from "../../shared/bandoneon/almacen.js";
import { CLAVES } from "../../shared/claves.js";
import { contexto, estadoInicial, luces, tocar } from "../../shared/bandoneon/guiada.js";
import { catalogo, seriesDeTareas } from "../../shared/bandoneon/guiada-series.js";
import { conDigitacion } from "../../shared/canciones/texto.js";

const PREFS0 = { mano: "R", fuelle: "abre", dir: "sube", forma: "real", nombres: false, auto: false, serie: "esc-mayor", silicona: false, una: false, ultimoEj: "", ultimoTitulo: "" };
const SIN_LUZ = { pide: [], hechas: [] };

function leerPrefs() {
  try {
    const a = JSON.parse(localStorage.getItem(CLAVES.guiada) || "{}");
    return { mano: a.mano === "L" ? "L" : "R", fuelle: a.fuelle === "cierra" ? "cierra" : "abre", dir: ["sube", "baja", "ida"].includes(a.dir) ? a.dir : "sube",
      forma: a.forma === "piano" ? "piano" : "real", nombres: a.nombres === true, auto: a.auto === true, silicona: a.silicona === true, una: a.una === true,
      serie: typeof a.serie === "string" ? a.serie : PREFS0.serie, ultimoEj: typeof a.ultimoEj === "string" ? a.ultimoEj : "", ultimoTitulo: typeof a.ultimoTitulo === "string" ? a.ultimoTitulo : "" };
  } catch (e) { return { ...PREFS0 }; }
}

// Lo que dejó guardado la pestaña Ejecución (sólo se LEE, nunca se escribe): sirve si el teclado quedó alineado a tamaño real con «Ambas»
export function leerEjecucion() {
  try {
    const a = JSON.parse(localStorage.getItem(CLAVES.ejecucion) || "{}");
    if (a.real !== true || a.mano !== "ambas" || !Number.isFinite(a.pxcm)) return null;
    const pos = {};
    if (a.pos && typeof a.pos === "object") for (const k of Object.keys(a.pos)) {
      const v = a.pos[k];
      if (v && Number.isFinite(v.dx) && Number.isFinite(v.dy) && Number.isFinite(v.rot)) pos[k] = { dx: v.dx, dy: v.dy, rot: v.rot, sx: Number.isFinite(v.sx) ? v.sx : 1, sy: Number.isFinite(v.sy) ? v.sy : 1 };
    }
    return { forma: a.forma === "real" ? "real" : "piano", pxcm: Math.min(80, Math.max(20, a.pxcm)), pos };
  } catch (e) { return null; }
}

// `pedido`: {serie, ejId, fuelle?, nonce, tareaId?} cuando una tarea de «Mis tareas» abre ESE ejercicio (etapa 6 de PROPUESTA-ALUMNO-ADMIN.md).
// `seriesNivel` (niveles-1, 10-dic-2026): las series que el nivel del alumno ofrece (null = todas); las de las tareas del profesor pasan siempre.
// `arrancar` (interfaz-1, 22-dic-2026): «Practicar» del inicio la abre ya andando, en el ejercicio donde se había dejado (`prefs.ultimoEj`). Mientras la persona no toque nada,
// sigue valiendo aunque la lista se rearme (las tareas y las digitaciones llegan después).
export function useGuiada(pedido = null, seriesNivel = null, arrancar = false) {
  const [prefs, setPrefs] = useState(leerPrefs);
  const setPref = useCallback((k, v) => setPrefs((p) => ({ ...p, [k]: v })), []);
  const datos = useMemo(() => loadBtns(), []);
  const ctx = useMemo(() => contexto(datos.left, datos.right, prefs.fuelle), [datos, prefs.fuelle]);

  // Las tareas del profesor vienen de clases.json (las mismas que ve «Mis tareas»); si no hay, esa serie no aparece
  const [json, setJson] = useState(undefined);
  useEffect(() => {
    let vivo = true;
    fetch("clases.json", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (vivo) setJson(j && Array.isArray(j.clases) ? j : null); }).catch(() => { if (vivo) setJson(null); });
    return () => { vivo = false; };
  }, []);
  const series = useMemo(() => {
    const todas = catalogo(seriesDeTareas(json, window.__USUARIO || "", !!window.__ALUMNO)), N = window.__HAB && window.__HAB.N;
    const s = seriesNivel && N ? todas.filter((x) => x.grupo === "profesor" || N.serieVale(seriesNivel, x)) : todas;
    return s.length ? s : todas;
  }, [json, seriesNivel && seriesNivel.join()]);   // eslint-disable-line react-hooks/exhaustive-deps
  const serie = series.find((s) => s.id === prefs.serie) || series[0];
  const listaBase = useMemo(() => serie.armar(ctx, { mano: prefs.mano, dir: prefs.dir }), [serie, ctx, prefs.mano, prefs.dir]);
  // Las digitaciones que cargó el administrador (contenido/digitaciones, etapa 5): un dedo por paso, por id de ejercicio. Una sola lectura al abrir.
  const apiCont = typeof window !== "undefined" && window.__CONT ? window.__CONT.api : null;
  const [dig, setDig] = useState({});
  const recargarDig = useCallback(async () => { if (apiCont) { try { setDig(await apiCont.digitaciones()); } catch (e) {} } }, [apiCont]);
  useEffect(() => { recargarDig(); }, [recargarDig]);
  const lista = useMemo(() => listaBase.map((e) => conDigitacion(e, dig)), [listaBase, dig]);   // poner dedos no «reinicia»: la lista base es la que manda

  const [iEj, setIEj] = useState(0);
  const [st, setSt] = useState(estadoInicial);
  const [fase, setFase] = useState("listo");   // listo (todavía no empezó) · va · pausa · fin
  const [seg, setSeg] = useState(0);
  const [previa, setPrevia] = useState([]);    // botones del paso anterior, para que se vea por dónde viene
  const [malId, setMalId] = useState(null);
  const [menu, setMenu] = useState(false);
  const ej = lista[Math.min(iEj, Math.max(0, lista.length - 1))] || null;
  const viva = useRef({}); viva.current = { ej, st, fase, iEj, n: lista.length };   // lo último, para los toques seguidos antes de que se redibuje
  const tm = useRef(null);

  // Con cada cambio queda guardado también en qué ejercicio va: el inicio dice «Seguís con…» y «Practicar» vuelve ahí. Lo de una tarea no cuenta.
  const enTarea = !!pedido || serie.grupo === "profesor";
  useEffect(() => {
    const u = ej && !enTarea ? { ultimoEj: ej.id, ultimoTitulo: ej.titulo } : { ultimoEj: prefs.ultimoEj, ultimoTitulo: prefs.ultimoTitulo };
    try { localStorage.setItem(CLAVES.guiada, JSON.stringify({ ...prefs, ...u })); } catch (e) {}
  }, [prefs, ej && ej.id, enTarea]);   // eslint-disable-line react-hooks/exhaustive-deps
  const reiniciar = useCallback((arranca) => { const s = estadoInicial(); viva.current.st = s; viva.current.fase = arranca ? "va" : "listo"; setSt(s); setFase(arranca ? "va" : "listo"); setSeg(0); setPrevia([]); setMalId(null); }, []);
  const solo = useRef({ ej: pedido ? "" : prefs.ultimoEj || "", va: !!arrancar && !pedido });
  useEffect(() => {
    const k = solo.current.ej ? listaBase.findIndex((e) => e.id === solo.current.ej) : -1;
    setIEj(Math.max(0, k)); reiniciar(solo.current.va && listaBase.length > 0);
  }, [listaBase, reiniciar]);   // otra serie, otra mano u otro fuelle: se vuelve al primero

  // Una tarea pidió ESTE ejercicio: se elige su serie (y su fuelle) y, cuando la lista ya es la de esa serie, se va a ese ejercicio
  const pendiente = useRef(null);
  const nonce = pedido && pedido.nonce;
  useEffect(() => {
    if (!pedido) return;
    pendiente.current = pedido;
    setPrefs((p) => ({ ...p, serie: pedido.serie, ...(pedido.fuelle ? { fuelle: pedido.fuelle } : {}) }));
  }, [nonce]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const p = pendiente.current; if (!p || serie.id !== p.serie || (p.fuelle && prefs.fuelle !== p.fuelle)) return;
    const k = lista.findIndex((e) => e.id === p.ejId);
    if (k >= 0) { setIEj(k); pendiente.current = null; }
  }, [listaBase, lista, serie, prefs.fuelle, nonce]);
  useEffect(() => { if (fase !== "va") return; const t = setInterval(() => setSeg((s) => s + 1), 1000); return () => clearInterval(t); }, [fase]);
  useEffect(() => () => clearTimeout(tm.current), []);

  const empezar = useCallback(() => reiniciar(true), [reiniciar]);
  const pausar = useCallback(() => { solo.current.va = false; if (viva.current.fase === "va") { viva.current.fase = "pausa"; setFase("pausa"); } }, []);
  const seguir = useCallback(() => { if (viva.current.fase === "pausa") { viva.current.fase = "va"; setFase("va"); } }, []);
  const irA = useCallback((k, arranca) => { solo.current = { ej: "", va: false }; const n = viva.current.n; if (k < 0 || k >= n) return; setIEj(k); reiniciar(!!arranca); }, [reiniciar]);
  const siguiente = useCallback(() => irA(viva.current.iEj + 1, viva.current.fase === "va" || viva.current.fase === "fin"), [irA]);
  const anterior = useCallback(() => irA(viva.current.iEj - 1, viva.current.fase === "va" || viva.current.fase === "fin"), [irA]);
  const elegirSerie = useCallback((id) => { solo.current = { ej: "", va: false }; setPref("serie", id); setMenu(false); }, [setPref]);

  // Si la persona se va de la pantalla o la app pierde el foco, queda en pausa
  useEffect(() => {
    const f = () => pausar();
    window.addEventListener("blur", f); document.addEventListener("visibilitychange", f);
    return () => { window.removeEventListener("blur", f); document.removeEventListener("visibilitychange", f); };
  }, [pausar]);

  // «Pasar solo al siguiente»: a los dos segundos de terminar
  useEffect(() => {
    if (fase !== "fin" || !prefs.auto || iEj >= lista.length - 1) return;
    const t = setTimeout(() => irA(iEj + 1, true), 2200);
    return () => clearTimeout(t);
  }, [fase, prefs.auto, iEj, lista.length, irA]);

  // Un toque en el botón «id»: devuelve "bien", "parcial", "mal", "fin" o null si no se está practicando
  const toque = useCallback((id) => {
    const { ej: e, st: s, fase: f } = viva.current;
    if (f !== "va" || !e) return null;
    solo.current.va = false;
    const paso = e.pasos[s.paso], r = tocar(e, s, id);
    viva.current.st = r.st; setSt(r.st);
    if (r.res === "mal") { setMalId(id); clearTimeout(tm.current); tm.current = setTimeout(() => setMalId(null), 650); }
    if (r.res === "bien" || r.res === "fin") setPrevia(paso.notas.map((n) => n.id));
    if (r.res === "fin") { viva.current.fase = "fin"; setFase("fin"); }
    return r.res;
  }, []);

  const luz = fase === "va" && ej ? luces(ej, st) : SIN_LUZ;
  const tareas = json === undefined ? "cargando" : series.some((s) => s.grupo === "profesor") ? "ok" : "sin";
  return { anterior, ctx, datos, dig, recargarDig, apiCont, ej, elegirSerie, empezar, fase, iEj, irA, lista, luz, malId, menu, pausar, prefs, previa, seguir, seg, serie, series, setMenu, setPref, siguiente, st, tareas, toque };
}
