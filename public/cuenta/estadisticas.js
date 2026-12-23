/* ═══════════════════════════════════════════════════════════
   cuenta/estadisticas.js — el avance de cada alumno y del grupo, a partir de lo que ya se guarda por día.
   Sello: estadisticas-3 (8-dic-2026: el Acordeón y Mi clase con su nombre) · estadisticas-2 (8-dic-2026: `perfil` lee progreso/{uid}, para el Acordeón) · estadisticas-1 (7-dic-2026) · etapa 4 de PROPUESTA-ALUMNO-ADMIN.md

   Lógica PURA (sin pantalla ni Firebase; la prueba pruebas/estadisticas.mjs con node a secas) y la lectura de la base
   (`crearLector`, que recibe `fb` = { F, db } y no importa el SDK). No hay colección nueva ni regla nueva: se LEE
   progreso/{uid}/dias/{AAAA-MM-DD} (lo escribe sólo el alumno, medir.js; lo leen él, SU docente —usuarios/{uid}.docente— y los admin).

   Un día: { min: {herramienta: minutos}, ingresos, ej: {ejercicio: {a, f}}, notas: {"0".."11": {a, f}}, en }.
   Lo que se calcula (nada se guarda: los derivados no se escriben): minutos, días con práctica, racha, precisión (aciertos sobre
   aciertos + fallos), minutos por herramienta, precisión por nota, ejercicios con más fallos y minutos por semana.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "estadisticas-3";

/** Cuántos días hacia atrás se leen (8 semanas): alcanza para la evolución y mantiene la lectura chica (≤ 56 documentos por alumno). */
export const VENTANA = 56;
export const SEMANAS = 8;

export const NOTAS = ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
/** Cómo se llama cada herramienta (la clave es el id de su pestaña, o «practica»). */
export const HERRAMIENTAS = {
  codigo: "El Código", teoria: "Teoría", bandoneon: "Bandoneón", ejecucion: "Ejecución", guiada: "Práctica guiada", cancion: "Canciones",
  entrenador: "Entrenador", tareas: "Mis tareas", clases: "Clases y tareas", organizador: "Clases y tareas", chord: "Acorde", prog: "Progresión", biblioteca: "Biblioteca",
  circle: "Quintas", colors: "Colores", modos: "Modos", practica: "Práctica", acordeon: "Acordeón",
};
export const nombreHerramienta = (id) => HERRAMIENTAS[id] || id;

// ── Fechas: «AAAA-MM-DD» como día de calendario (sin horas ni husos) ──
const aMs = (s) => { const [a, m, d] = String(s).split("-").map(Number); return Date.UTC(a, m - 1, d); };
const aDia = (ms) => new Date(ms).toISOString().slice(0, 10);
const DIA = 86400000;
/** La fecha de hoy en el calendario del aparato (la misma cuenta que medir.js usa para nombrar el día). */
export function hoyLocal(ms = Date.now()) {
  const d = new Date(ms);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
/** El día de hace `n` días (n = 0: hoy). */
export const diasAtras = (hoy, n) => aDia(aMs(hoy) - n * DIA);
/** Cuántos días pasaron entre dos fechas. */
export const diasEntre = (desde, hasta) => Math.round((aMs(hasta) - aMs(desde)) / DIA);
/** El primer día que hay que leer. */
export const desdeLectura = (hoy) => diasAtras(hoy, VENTANA - 1);

const suma = (o) => Object.values(o || {}).reduce((t, v) => t + (Number(v) || 0), 0);
const minDe = (d) => suma(d.min);
const aciertosDe = (g) => Object.values(g || {}).reduce((t, v) => t + (v.a || 0), 0);
const fallosDe = (g) => Object.values(g || {}).reduce((t, v) => t + (v.f || 0), 0);
/** ¿Hubo práctica ese día? (un ingreso solo no cuenta como práctica, pero sí como «entró»). */
export const practico = (d) => minDe(d) >= 0.1 || aciertosDe(d.ej) + fallosDe(d.ej) > 0;
const entro = (d) => practico(d) || (d.ingresos || 0) > 0;
const redondear = (n) => Math.round(n * 10) / 10;
const porc = (a, f) => (a + f > 0 ? a / (a + f) : null);

/** Todo lo que se muestra de UN alumno, a partir de sus días (los documentos leídos) y la fecha de hoy. */
export function resumir(docs, hoy) {
  const dias = (docs || []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d.id) && diasEntre(d.id, hoy) >= 0 && diasEntre(d.id, hoy) < VENTANA);
  const edad = (d) => diasEntre(d.id, hoy);
  const en = (n) => dias.filter((d) => edad(d) < n);
  const d7 = en(7), d30 = en(30);
  const porHerr = {}, ejs = {}, notas = Array.from({ length: 12 }, () => ({ a: 0, f: 0 }));
  for (const d of d30) {
    for (const [k, v] of Object.entries(d.min || {})) porHerr[k] = (porHerr[k] || 0) + (Number(v) || 0);
    for (const [k, v] of Object.entries(d.ej || {})) { const e = ejs[k] || (ejs[k] = { a: 0, f: 0 }); e.a += v.a || 0; e.f += v.f || 0; }
    for (const [k, v] of Object.entries(d.notas || {})) { const n = notas[Number(k)]; if (n) { n.a += v.a || 0; n.f += v.f || 0; } }
  }
  const a30 = aciertosDe(ejs), f30 = fallosDe(ejs);
  const a7 = d7.reduce((t, d) => t + aciertosDe(d.ej), 0), f7 = d7.reduce((t, d) => t + fallosDe(d.ej), 0);
  const conActividad = dias.filter(entro).map((d) => d.id).sort();
  const ult = conActividad.length ? conActividad[conActividad.length - 1] : null;
  // racha: días seguidos con práctica que llegan hasta hoy (o hasta ayer: el día de hoy todavía puede venir)
  const practicados = new Set(dias.filter(practico).map((d) => d.id));
  let racha = 0, k = practicados.has(hoy) ? 0 : 1;
  while (practicados.has(diasAtras(hoy, k))) { racha++; k++; }
  const semanas = Array.from({ length: SEMANAS }, (_, i) => {
    const j = SEMANAS - 1 - i, hasta = j * 7, desde = hasta + 6;      // j = 0: los últimos 7 días
    const ds = dias.filter((d) => edad(d) >= hasta && edad(d) <= desde);
    return { desde: diasAtras(hoy, desde), min: redondear(ds.reduce((t, d) => t + minDe(d), 0)), dias: ds.filter(practico).length };
  });
  return {
    min7: redondear(d7.reduce((t, d) => t + minDe(d), 0)), min30: redondear(d30.reduce((t, d) => t + minDe(d), 0)),
    dias7: d7.filter(practico).length, dias30: d30.filter(practico).length, ingresos30: d30.reduce((t, d) => t + (d.ingresos || 0), 0),
    ult, sinEntrar: ult ? diasEntre(ult, hoy) : null, racha,
    aciertos: a30, fallos: f30, prec: porc(a30, f30), prec7: porc(a7, f7),
    porHerr: Object.entries(porHerr).filter(([, m]) => m >= 0.1).map(([id, min]) => ({ id, min: redondear(min) })).sort((x, y) => y.min - x.min),
    notas: notas.map((n) => ({ ...n, prec: porc(n.a, n.f) })),
    flojas: notas.map((n, i) => ({ nota: i, ...n, prec: porc(n.a, n.f) })).filter((n) => n.a + n.f >= 5 && n.prec < 0.8).sort((x, y) => x.prec - y.prec).slice(0, 3),
    ejercicios: Object.entries(ejs).map(([id, e]) => ({ id, ...e, prec: porc(e.a, e.f) })).filter((e) => e.f > 0).sort((x, y) => y.f - x.f).slice(0, 5),
    semanas,
  };
}

/** Un alumno que merece una mirada: no entra hace una semana o más (o nunca). */
export const inactivo = (r) => r.sinEntrar === null || r.sinEntrar >= 7;

/** El tablero del grupo: `filas` = [{ alumno, r }] con r = resumir(...). */
export function resumirGrupo(filas) {
  const act = filas.filter((f) => f.r.dias7 > 0);
  const a = filas.reduce((t, f) => t + f.r.aciertos, 0), x = filas.reduce((t, f) => t + f.r.fallos, 0);
  const herr = {};
  for (const f of filas) for (const h of f.r.porHerr) herr[h.id] = (herr[h.id] || 0) + h.min;
  return {
    total: filas.length, activos: act.length, min7: redondear(filas.reduce((t, f) => t + f.r.min7, 0)),
    prec: porc(a, x), inactivos: filas.filter((f) => inactivo(f.r)),
    herramientas: Object.entries(herr).map(([id, min]) => ({ id, min: redondear(min) })).sort((p, q) => q.min - p.min),
  };
}

/** Cómo se ordena la lista de alumnos. */
export const ORDENES = {
  practica: { etiqueta: "Más práctica", f: (p, q) => q.r.min7 - p.r.min7 || q.r.min30 - p.r.min30 },
  reciente: { etiqueta: "Entró hace más", f: (p, q) => (q.r.sinEntrar === null ? 9999 : q.r.sinEntrar) - (p.r.sinEntrar === null ? 9999 : p.r.sinEntrar) },
  nombre: { etiqueta: "Nombre", f: (p, q) => String(p.alumno.nombre || "").localeCompare(String(q.alumno.nombre || ""), "es") },
};
export const ordenar = (filas, orden) => [...filas].sort((p, q) => (ORDENES[orden] || ORDENES.practica).f(p, q));

/** «hoy», «ayer», «hace 3 días», «nunca». */
export function hace(sinEntrar) {
  if (sinEntrar === null || sinEntrar === undefined) return "todavía no practicó";
  if (sinEntrar <= 0) return "hoy";
  return sinEntrar === 1 ? "ayer" : "hace " + sinEntrar + " días";
}
/** Un porcentaje entero, o «—» si todavía no hay respuestas. */
export const pct = (p) => (p === null || p === undefined ? "—" : Math.round(p * 100) + " %");
/** Cómo está una nota (o un ejercicio): bien, flojo, mal o sin datos. */
export const estado = (p, n = 1) => (p === null || p === undefined || n < 1 ? "sin" : p >= 0.8 ? "bien" : p >= 0.6 ? "regular" : "mal");

/** La lectura de la base: los días de cada alumno desde `desde` (un id de documento «AAAA-MM-DD» sirve de filtro). */
export function crearLector(fb) {
  const { F, db } = fb;
  const lector = {
    async dias(uid, desde) {
      const base = F.collection(db, "progreso", uid, "dias");
      const q = F.documentId && F.where && F.query ? F.query(base, F.where(F.documentId(), ">=", desde)) : base;
      const s = await F.getDocs(q);
      return s.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    /** La ficha de avance de un alumno (progreso/{uid}: p. ej. `acordeon`, la meta y los ejercicios del Acordeón). Una lectura; {} si no hay. */
    async perfil(uid) {
      const d = await F.getDoc(F.doc(db, "progreso", uid));
      return d.exists() ? d.data() : {};
    },
    /** Los días de varios alumnos a la vez. Si uno falla (no es su alumno), ese queda sin datos y se avisa en `fallaron`. */
    async diasDe(alumnos, desde) {
      const fallaron = [];
      const filas = await Promise.all(alumnos.map(async (a) => {
        try { return { alumno: a, docs: await lector.dias(a.id, desde) }; } catch (e) { fallaron.push(a.id); return { alumno: a, docs: [] }; }
      }));
      return { filas, fallaron };
    },
  };
  return lector;
}
