// chat-2 (22-dic-2026): preparar lo que se adjunta en el aparato, antes de mandarlo. Nada sale del teléfono sin que la persona toque «Enviar».
// · La FOTO se achica (lado mayor 1024 px, JPEG) hasta que el base64 entre en MAX_ADJUNTO con holgura (~150.000 caracteres); si no hay manera, se dice.
// · La NOTA DE VOZ se graba con MediaRecorder (mono, 16 kbps) hasta MAX_NOTA_SEG segundos.
// Devuelven { tipo, mime, datos (base64 sin el «data:»), dur? }. Lo que hace falta del navegador (canvas, MediaRecorder) es lo único que hay acá; las cuentas están en cuenta/mensajes.js.
// Los topes (MAX_ADJUNTO, MAX_NOTA_SEG) viven en public/cuenta/mensajes.js y llegan por parámetro (de window.__MSG.M): public/ se carga en tiempo de ejecución, no se importa.

const OBJETIVO = 150000;   // caracteres de base64 a los que se apunta (el tope es MAX_ADJUNTO)
const base64DeBlob = (blob) => new Promise((ok, mal) => {
  const r = new FileReader();
  r.onload = () => { const s = String(r.result || ""), i = s.indexOf(","); ok(i >= 0 ? s.slice(i + 1) : ""); };
  r.onerror = () => mal(new Error("No se pudo leer el archivo."));
  r.readAsDataURL(blob);
});

/** Achica una foto (File) a un JPEG liviano. */
export async function achicarFoto(file, MAX_ADJUNTO) {
  if (!file || !/^image\//.test(file.type || "")) throw new Error("Elegí una imagen.");
  let bmp;
  try { bmp = await window.createImageBitmap(file); } catch (e) { throw new Error("No se pudo abrir esa imagen."); }
  let lado = 1024, calidad = 0.72;
  for (let intento = 0; intento < 6; intento++) {
    const k = Math.min(1, lado / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", calidad));
    if (!blob) throw new Error("No se pudo achicar la imagen.");
    const datos = await base64DeBlob(blob);
    if (datos.length <= OBJETIVO || (intento === 5 && datos.length <= MAX_ADJUNTO)) { if (bmp.close) bmp.close(); return { tipo: "imagen", mime: "image/jpeg", datos }; }
    lado = Math.round(lado * 0.8); calidad = Math.max(0.4, calidad - 0.06);
  }
  if (bmp.close) bmp.close();
  throw new Error("La foto es muy pesada para mandarla.");
}

/** ¿Este navegador puede grabar una nota? */
export const puedeGrabar = () => typeof window !== "undefined" && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && typeof window.MediaRecorder === "function";

/** Empieza a grabar. Devuelve { parar() → Promise<adjunto>, cancelar() }. `alTic(segundos)` cada medio segundo; a los MAX_NOTA_SEG para sola (y avisa por `alTerminar`). */
export async function grabarNota(MAX_NOTA_SEG, alTic, alTerminar) {
  const flujo = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  const tipos = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"], mime = tipos.find((t) => window.MediaRecorder.isTypeSupported && window.MediaRecorder.isTypeSupported(t)) || "";
  const rec = new window.MediaRecorder(flujo, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 16000 });
  const trozos = []; let t0 = Date.now(), fin = null, descartar = false;
  rec.ondataavailable = (e) => { if (e.data && e.data.size) trozos.push(e.data); };
  const hecho = new Promise((ok) => { rec.onstop = () => ok(); });
  const apagar = () => flujo.getTracks().forEach((p) => p.stop());
  rec.start(1000);
  const reloj = setInterval(() => {
    const s = (Date.now() - t0) / 1000;
    if (alTic) alTic(s);
    if (s >= MAX_NOTA_SEG && rec.state === "recording") { rec.stop(); if (alTerminar) alTerminar(); }
  }, 500);
  const cerrar = async () => {
    clearInterval(reloj);
    if (rec.state === "recording") rec.stop();
    await hecho; apagar();
    return Math.min(MAX_NOTA_SEG, (Date.now() - t0) / 1000);
  };
  return {
    async parar() {
      const dur = await cerrar();
      if (descartar) throw new Error("cancelada");
      const tipo = (rec.mimeType || mime || "audio/webm").split(";")[0], blob = new Blob(trozos, { type: tipo });
      if (!blob.size) throw new Error("No se grabó nada.");
      return { tipo: "audio", mime: tipo, datos: await base64DeBlob(blob), dur };
    },
    cancelar() { descartar = true; return cerrar(); },
  };
}
