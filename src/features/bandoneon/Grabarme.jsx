// Grabarme-1 (28-dic-2026, votado por Mariano: grabarse y escucharse): en Canciones se graba lo que se toca, se escucha al terminar y se compara con la vez anterior.
// La grabación queda SÓLO en este aparato (IndexedDB; si no se puede, en memoria) y nunca se envía. Por canción quedan dos: la última y la anterior. Arranca apagado cada vez: grabar se elige.
import { useCallback, useEffect, useRef, useState } from "react";
import { CLAVES } from "../../shared/claves.js";
import { sufijo } from "../../shared/integrante.js";

const TOPE_MS = 6 * 60 * 1000, BASE = CLAVES.grabaciones, memoria = new Map();
export const puedeGrabarse = () => typeof window !== "undefined" && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && typeof window.MediaRecorder === "function";

const abrirBase = () => new Promise((ok, mal) => { const p = window.indexedDB.open(BASE, 1); p.onupgradeneeded = () => p.result.createObjectStore("g"); p.onsuccess = () => ok(p.result); p.onerror = () => mal(p.error); });
async function conBase(modo, f) {
  const db = await abrirBase();
  try { return await new Promise((ok, mal) => { const t = db.transaction("g", modo), p = f(t.objectStore("g")); t.oncomplete = () => ok(p.result); t.onerror = t.onabort = () => mal(t.error); }); } finally { db.close(); }
}
const leer = (k) => conBase("readonly", (s) => s.get(k)).catch(() => null).then((v) => v || memoria.get(k) || []);
const guardar = (k, v) => { memoria.set(k, v); return conBase("readwrite", (s) => (v.length ? s.put(v, k) : s.delete(k))).catch(() => {}); };

/** Sigue a la canción: arranca con ella, se pausa con ella y al terminar guarda. */
export function useGrabarme(cancionId, fase) {
  const k = cancionId + sufijo();
  const [activo, setActivo] = useState(false), [error, setError] = useState(""), [tomas, setTomas] = useState([]);
  const flujo = useRef(null), rec = useRef(null), antes = useRef(fase);
  const cerrar = useCallback(() => { if (rec.current) { rec.current.tirar = true; if (rec.current.state !== "inactive") rec.current.stop(); rec.current = null; } if (flujo.current) flujo.current.getTracks().forEach((p) => p.stop()); flujo.current = null; }, []);
  useEffect(() => { let vivo = true; setTomas([]); leer(k).then((t) => { if (vivo) setTomas(t); }); return () => { vivo = false; }; }, [k]);
  useEffect(() => cerrar, [cerrar]);

  const alternar = useCallback(async () => {
    setError("");
    if (activo) { cerrar(); setActivo(false); return; }
    try { flujo.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); setActivo(true); }
    catch (e) { setError("Para grabarte hace falta permitir el micrófono."); }
  }, [activo, cerrar]);

  useEffect(() => {
    const venia = antes.current; antes.current = fase;
    if (!activo || !flujo.current) return;
    const r = rec.current;
    if (fase === "va" && venia === "pausa" && r) { if (r.state === "paused") r.resume(); return; }
    if (fase === "pausa") { if (r && r.state === "recording") r.pause(); return; }
    if (r) { r.tirar = fase !== "fin" && fase !== "entre"; clearTimeout(r.tope); if (r.state !== "inactive") r.stop(); rec.current = null; }
    if (fase !== "va") return;
    const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((t) => window.MediaRecorder.isTypeSupported(t));
    let n;
    try { n = new window.MediaRecorder(flujo.current, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 64000 }); } catch (e) { setError("Este aparato no pudo grabar."); return; }
    const trozos = [];
    n.ondataavailable = (e) => { if (e.data && e.data.size) trozos.push(e.data); };
    n.onstop = async () => {
      if (n.tirar || !trozos.length) return;
      const nueva = { en: Date.now(), blob: new Blob(trozos, { type: n.mimeType || mime || "audio/webm" }) }, t = [nueva, ...(await leer(k))].slice(0, 2);
      await guardar(k, t); setTomas(t);
    };
    n.start(1000); n.tope = setTimeout(() => { if (n.state !== "inactive") n.stop(); }, TOPE_MS);
    rec.current = n;
  }, [fase, activo, k]);

  const borrar = useCallback(() => { setTomas([]); guardar(k, []); }, [k]);
  return { activo, alternar, error, tomas, borrar };
}

/** Las tomas para escuchar: la última y la anterior. */
export function Tomas({ gr, boton }) {
  const [suena, setSuena] = useState(-1), audio = useRef(null);
  const parar = useCallback(() => { const a = audio.current; if (a) { a.pause(); URL.revokeObjectURL(a.src); audio.current = null; } setSuena(-1); }, []);
  useEffect(() => parar, [gr.tomas, parar]);
  if (!gr.tomas.length) return null;
  const tocar = (i) => { const era = suena === i; parar(); if (era) return; const a = new Audio(URL.createObjectURL(gr.tomas[i].blob)); audio.current = a; a.onended = parar; setSuena(i); a.play().catch(parar); };
  return (
    <div data-tomas={gr.tomas.length} style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", margin: "0 0 14px" }}>
      {gr.tomas.map((t, i) => <button key={t.en} type="button" data-toma={i} aria-pressed={suena === i} onClick={() => tocar(i)} style={boton}>{suena === i ? "⏹" : "🎧"} <span>{i ? "La vez anterior" : "Escucharme"}</span></button>)}
      <button type="button" data-tomas-borrar="" onClick={() => { parar(); gr.borrar(); }} style={boton}>Borrar</button>
    </div>
  );
}

/** En «⏱ Modo»: prender o apagar, y lo ya grabado de esta canción. */
export function SeccionGrabarme({ gr, boton, claro }) {
  return (
    <div style={{ display: "grid", gap: 8, justifyItems: "start" }}>
      <button type="button" data-grabarme="" aria-pressed={gr.activo} onClick={gr.alternar} style={gr.activo ? { ...claro, borderColor: "#ff6b5e" } : boton}>{gr.activo ? "🔴 Te graba en cada vuelta" : "🎙 Grabarme"}</button>
      <p style={{ margin: 0, fontSize: 12.5, color: "#9a9aa0", lineHeight: 1.45 }}>Al terminar podés escucharte y compararlo con la vez anterior. Queda sólo en este aparato: no se envía a nadie.</p>
      {gr.error && <p role="alert" style={{ margin: 0, fontSize: 13, color: "#e0b14a" }}>{gr.error}</p>}
      <Tomas gr={gr} boton={boton} />
    </div>
  );
}
